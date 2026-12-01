/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */
// “the philosophy of firing the experts and YOLOing AI into everything while hoping shit doesn’t break is now the explicit strategy of our entire economy and our entire government.”
/* LainJS 0.1: a small interpreter for the JavaScript subset used by Wired.
 * Supported: const/let/var, function declarations and expressions, arrow functions,
 * if/else, for, while, do..while, break, continue, return, throw, try/catch/finally,
 * ternary, && || ??, == != === !== < > <= >=, + - * / %, ! - + typeof,
 * assignment (= += -= *= /= %=), ++ and --, member access (. and []), calls, new,
 * array and object literals, spread (... in arrays and calls), regex literals, strings,
 * numbers, true/false/null/undefined, line and block comments.
 * Not supported: classes, destructuring, template literals, async/await, for..of,
 * for..in, switch, this, labels, getters/setters, optional chaining.
 * Values are plain JavaScript values, so the host's objects and functions can be used directly.
 * Property names constructor, prototype and __proto__ are blocked.
 * Each run has a step budget, so a loop without an end stops with an error.
 */
(function () {
  "use strict";

  const LAIN_VERSION = "0.1";
  const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype", "__defineGetter__", "__defineSetter__", "__lookupGetter__", "__lookupSetter__"]);
  const RESERVED = new Set(["var", "let", "const", "function", "return", "if", "else", "for", "while", "do", "break", "continue", "throw", "try", "catch", "finally", "new", "typeof", "true", "false", "null", "this", "class", "switch", "case", "default", "in", "of", "instanceof", "void", "delete", "async", "await", "yield", "import", "export", "extends", "super", "with", "debugger", "enum"]);
  const KEYWORDS_BEFORE_REGEX = new Set(["return", "typeof", "case", "do", "else", "in", "of", "new", "throw", "void", "delete", "instanceof"]);
  const PUNCT = ["===", "!==", "...", "&&=", "||=", "??=", "==", "!=", "<=", ">=", "&&", "||", "??", "++", "--", "+=", "-=", "*=", "/=", "%=", "=>", "{", "}", "(", ")", "[", "]", ";", ",", ".", "<", ">", "+", "-", "*", "/", "%", "!", "=", "?", ":"];
  const BIN = { "??": [1, "Logic"], "||": [2, "Logic"], "&&": [3, "Logic"], "===": [7, "Bin"], "!==": [7, "Bin"], "==": [7, "Bin"], "!=": [7, "Bin"], "<": [8, "Bin"], ">": [8, "Bin"], "<=": [8, "Bin"], ">=": [8, "Bin"], "+": [9, "Bin"], "-": [9, "Bin"], "*": [10, "Bin"], "/": [10, "Bin"], "%": [10, "Bin"] };
  const ASSIGN_OPS = new Set(["=", "+=", "-=", "*=", "/=", "%="]);
  const DEFAULT_GLOBALS = { Math: Math, JSON: JSON, Map: Map, Set: Set, Number: Number, String: String, Boolean: Boolean, Array: Array, Error: Error, RegExp: RegExp, Date: Date, parseInt: parseInt, parseFloat: parseFloat, isNaN: isNaN, NaN: NaN, Infinity: Infinity };

  let steps = 0;
  let maxSteps = 1000000;
  function tick() {
    if (++steps > maxSteps) throw new RangeError("LainJS: too many steps, the program was stopped.");
  }

  // ---------- tokenizer ----------
  function tokenize(src) {
    const toks = [];
    let i = 0;
    let nl = false;
    const n = src.length;
    const fail = (msg) => { throw new SyntaxError("LainJS: " + msg + " at position " + i); };
    const regexAllowed = (prev) => {
      if (!prev) return true;
      if (prev.t === "num" || prev.t === "str" || prev.t === "regex") return false;
      if (prev.t === "name") return KEYWORDS_BEFORE_REGEX.has(prev.v);
      if (prev.t === "punct") return ![")", "]", "}"].includes(prev.v);
      return true;
    };
    for (;;) {
      while (i < n) {
        const c = src[i];
        if (c === "\n") { nl = true; i++; }
        else if (/\s/.test(c)) i++;
        else if (c === "/" && src[i + 1] === "/") { while (i < n && src[i] !== "\n") i++; }
        else if (c === "/" && src[i + 1] === "*") {
          const e = src.indexOf("*/", i + 2);
          if (e < 0) fail("unterminated comment");
          if (src.slice(i, e).indexOf("\n") >= 0) nl = true;
          i = e + 2;
        } else break;
      }
      if (i >= n) { toks.push({ t: "eof", v: "", nl: nl, pos: i }); return toks; }
      const start = i;
      const c = src[i];
      let tok;
      if (/[A-Za-z_$]/.test(c)) {
        let j = i + 1;
        while (j < n && /[\w$]/.test(src[j])) j++;
        tok = { t: "name", v: src.slice(i, j) };
        i = j;
      } else if (/[0-9]/.test(c) || (c === "." && /[0-9]/.test(src[i + 1] || ""))) {
        const m = /^(0[xX][0-9a-fA-F]+|(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?)/.exec(src.slice(i, i + 64));
        tok = { t: "num", v: Number(m[0]) };
        i += m[0].length;
      } else if (c === '"' || c === "'") {
        const q = c;
        i++;
        let s = "";
        while (i < n && src[i] !== q) {
          if (src[i] === "\n") fail("unterminated string");
          if (src[i] === "\\") {
            const e = src[i + 1];
            const map = { n: "\n", t: "\t", r: "\r", "0": "\0", "\\": "\\", "'": "'", '"': '"' };
            if (e === "u" && src[i + 2] === "{") {
              const close = src.indexOf("}", i + 3);
              if (close < 0) fail("bad escape");
              s += String.fromCodePoint(parseInt(src.slice(i + 3, close), 16));
              i = close + 1;
              continue;
            }
            if (e === "u") { s += String.fromCharCode(parseInt(src.slice(i + 2, i + 6), 16)); i += 6; continue; }
            s += Object.prototype.hasOwnProperty.call(map, e) ? map[e] : e;
            i += 2;
          } else { s += src[i]; i++; }
        }
        if (i >= n) fail("unterminated string");
        i++;
        tok = { t: "str", v: s };
      } else if (c === "/" && regexAllowed(toks[toks.length - 1])) {
        i++;
        let body = "";
        let inClass = false;
        while (i < n) {
          const ch = src[i];
          if (ch === "\n") fail("unterminated regex");
          if (ch === "\\") { body += ch + (src[i + 1] || ""); i += 2; continue; }
          if (ch === "[") inClass = true;
          else if (ch === "]") inClass = false;
          else if (ch === "/" && !inClass) break;
          body += ch;
          i++;
        }
        if (i >= n) fail("unterminated regex");
        i++;
        let flags = "";
        while (i < n && /[a-z]/.test(src[i])) flags += src[i++];
        tok = { t: "regex", v: body, flags: flags };
      } else {
        const p = PUNCT.find((x) => src.startsWith(x, i));
        if (!p) fail("unexpected character '" + c + "'");
        tok = { t: "punct", v: p };
        i += p.length;
      }
      tok.nl = nl;
      tok.pos = start;
      nl = false;
      toks.push(tok);
    }
  }

  // ---------- parser ----------
  function parse(src) {
    const toks = tokenize(src);
    let p = 0;
    const peek = () => toks[p];
    const next = () => toks[p++];
    const isP = (v, o) => { const t = toks[p + (o || 0)]; return t.t === "punct" && t.v === v; };
    const isN = (v) => toks[p].t === "name" && toks[p].v === v;
    const eatP = (v) => { if (isP(v)) { p++; return true; } return false; };
    const fail = (msg) => {
      const t = toks[p];
      const found = t.t === "eof" ? "end of code" : "'" + t.v + "'";
      throw new SyntaxError("LainJS: " + msg + ", found " + found);
    };
    const expectP = (v) => { if (!eatP(v)) fail("expected '" + v + "'"); };
    const isIdentTok = (t) => t.t === "name" && !RESERVED.has(t.v);
    const semi = () => {
      if (eatP(";")) return;
      const t = peek();
      if (isP("}") || t.t === "eof" || t.nl) return;
      fail("expected ';'");
    };
    const checkTarget = (e) => {
      if (e.type !== "Ident" && e.type !== "Member") fail("invalid assignment target");
      return e;
    };

    function parseBlockBody() {
      expectP("{");
      const body = [];
      while (!isP("}")) {
        if (peek().t === "eof") fail("expected '}'");
        body.push(parseStatement());
      }
      p++;
      return body;
    }

    function parseVarDecl(kind) {
      const decls = [];
      do {
        const t = next();
        if (!isIdentTok(t)) { p--; fail("expected a variable name"); }
        let init = null;
        if (eatP("=")) init = parseAssign();
        decls.push({ name: t.v, init: init });
      } while (eatP(","));
      return { type: "Var", kind: kind, decls: decls };
    }

    function parseParams() {
      expectP("(");
      const params = [];
      while (!isP(")")) {
        const t = next();
        if (!isIdentTok(t)) { p--; fail("expected a parameter name"); }
        params.push(t.v);
        if (!isP(")")) expectP(",");
      }
      p++;
      return params;
    }

    function parseFunction(isDecl) {
      let name = null;
      if (isIdentTok(peek())) name = next().v;
      else if (isDecl) fail("expected a function name");
      const params = parseParams();
      const body = parseBlockBody();
      return { type: "Func", name: name, params: params, body: body, arrow: false };
    }

    function arrowAhead() {
      let d = 0;
      let k = p;
      for (;; k++) {
        const t = toks[k];
        if (t.t === "eof") return false;
        if (t.t === "punct" && t.v === "(") d++;
        if (t.t === "punct" && t.v === ")") { d--; if (d === 0) break; }
      }
      const after = toks[k + 1];
      return after.t === "punct" && after.v === "=>";
    }

    function parseArrow() {
      let params;
      if (isIdentTok(peek())) params = [next().v];
      else params = parseParams();
      expectP("=>");
      if (isP("{")) return { type: "Func", name: null, params: params, body: parseBlockBody(), arrow: true };
      const expr = parseAssign();
      return { type: "Func", name: null, params: params, body: [{ type: "Return", arg: expr }], arrow: true };
    }

    function parseArgs() {
      const args = [];
      while (!isP(")")) {
        if (eatP("...")) args.push({ type: "Spread", arg: parseAssign() });
        else args.push(parseAssign());
        if (!isP(")")) expectP(",");
      }
      p++;
      return args;
    }

    function parsePrimary() {
      const t = next();
      if (t.t === "num" || t.t === "str") return { type: "Lit", value: t.v };
      if (t.t === "regex") return { type: "RegexLit", pattern: t.v, flags: t.flags };
      if (t.t === "name") {
        if (t.v === "true") return { type: "Lit", value: true };
        if (t.v === "false") return { type: "Lit", value: false };
        if (t.v === "null") return { type: "Lit", value: null };
        if (t.v === "function") return parseFunction(false);
        if (isIdentTok(t)) return { type: "Ident", name: t.v };
        p--;
        fail("unexpected keyword '" + t.v + "'");
      }
      if (t.t === "punct" && t.v === "(") {
        const e = parseAssign();
        expectP(")");
        return e;
      }
      if (t.t === "punct" && t.v === "[") {
        const items = [];
        while (!isP("]")) {
          if (eatP("...")) items.push({ type: "Spread", arg: parseAssign() });
          else items.push(parseAssign());
          if (!isP("]")) expectP(",");
        }
        p++;
        return { type: "Array", items: items };
      }
      if (t.t === "punct" && t.v === "{") {
        const props = [];
        while (!isP("}")) {
          const k = next();
          let key;
          let computed = false;
          if (k.t === "name" || k.t === "str") key = { type: "Lit", value: String(k.v) };
          else if (k.t === "num") key = { type: "Lit", value: String(k.v) };
          else if (k.t === "punct" && k.v === "[") { key = parseAssign(); expectP("]"); computed = true; }
          else { p--; fail("unexpected token in object literal"); }
          let value;
          if (eatP(":")) value = parseAssign();
          else if (k.t === "name" && (isP(",") || isP("}"))) value = { type: "Ident", name: k.v };
          else { p--; fail("unsupported object literal syntax"); }
          props.push({ key: key, computed: computed, value: value });
          if (!isP("}")) expectP(",");
        }
        p++;
        return { type: "Object", props: props };
      }
      p--;
      fail("unexpected token");
    }

    function propKey() {
      const t = next();
      if (t.t !== "name") { p--; fail("expected a property name"); }
      return { type: "Lit", value: t.v };
    }

    function parseCallMember() {
      let e;
      if (isN("new")) {
        next();
        let callee = parsePrimary();
        for (;;) {
          if (eatP(".")) callee = { type: "Member", object: callee, prop: propKey(), computed: false };
          else if (eatP("[")) { const pr = parseAssign(); expectP("]"); callee = { type: "Member", object: callee, prop: pr, computed: true }; }
          else break;
        }
        let args = [];
        if (eatP("(")) args = parseArgs();
        e = { type: "New", callee: callee, args: args };
      } else {
        e = parsePrimary();
      }
      for (;;) {
        if (eatP(".")) e = { type: "Member", object: e, prop: propKey(), computed: false };
        else if (eatP("[")) { const pr = parseAssign(); expectP("]"); e = { type: "Member", object: e, prop: pr, computed: true }; }
        else if (eatP("(")) e = { type: "Call", callee: e, args: parseArgs() };
        else break;
      }
      return e;
    }

    function parsePostfix() {
      const e = parseCallMember();
      const t = peek();
      if (t.t === "punct" && (t.v === "++" || t.v === "--") && !t.nl) {
        next();
        return { type: "Update", op: t.v, prefix: false, target: checkTarget(e) };
      }
      return e;
    }

    function parseUnary() {
      const t = peek();
      if (t.t === "punct" && (t.v === "!" || t.v === "-" || t.v === "+")) {
        next();
        return { type: "Unary", op: t.v, arg: parseUnary() };
      }
      if (t.t === "name" && t.v === "typeof") {
        next();
        return { type: "Unary", op: "typeof", arg: parseUnary() };
      }
      if (t.t === "punct" && (t.v === "++" || t.v === "--")) {
        next();
        return { type: "Update", op: t.v, prefix: true, target: checkTarget(parseUnary()) };
      }
      return parsePostfix();
    }

    function parseBinary(min) {
      let left = parseUnary();
      for (;;) {
        const t = peek();
        if (t.t !== "punct") break;
        const info = BIN[t.v];
        if (!info || info[0] < min) break;
        next();
        const right = parseBinary(info[0] + 1);
        left = info[1] === "Logic" ? { type: "Logic", op: t.v, left: left, right: right } : { type: "Bin", op: t.v, left: left, right: right };
      }
      return left;
    }

    function parseConditional() {
      const test = parseBinary(1);
      if (eatP("?")) {
        const cons = parseAssign();
        expectP(":");
        const alt = parseAssign();
        return { type: "Cond", test: test, cons: cons, alt: alt };
      }
      return test;
    }

    function parseAssign() {
      if (isIdentTok(peek()) && isP("=>", 1)) return parseArrow();
      if (isP("(") && arrowAhead()) return parseArrow();
      const left = parseConditional();
      const t = peek();
      if (t.t === "punct" && ASSIGN_OPS.has(t.v)) {
        next();
        checkTarget(left);
        return { type: "Assign", op: t.v, target: left, value: parseAssign() };
      }
      return left;
    }

    function parseStatement() {
      const t = peek();
      if (t.t === "punct") {
        if (t.v === "{") return { type: "Block", body: parseBlockBody() };
        if (t.v === ";") { next(); return { type: "Empty" }; }
      }
      if (t.t === "name") {
        switch (t.v) {
          case "var":
          case "let":
          case "const": {
            next();
            const d = parseVarDecl(t.v);
            semi();
            return d;
          }
          case "function": {
            next();
            const f = parseFunction(true);
            return { type: "FuncDecl", name: f.name, fn: f };
          }
          case "return": {
            next();
            let arg = null;
            const nt = peek();
            if (!(nt.t === "eof" || nt.nl || (nt.t === "punct" && (nt.v === ";" || nt.v === "}")))) arg = parseAssign();
            semi();
            return { type: "Return", arg: arg };
          }
          case "if": {
            next();
            expectP("(");
            const test = parseAssign();
            expectP(")");
            const cons = parseStatement();
            let alt = null;
            if (isN("else")) { next(); alt = parseStatement(); }
            return { type: "If", test: test, cons: cons, alt: alt };
          }
          case "while": {
            next();
            expectP("(");
            const test = parseAssign();
            expectP(")");
            return { type: "While", test: test, body: parseStatement() };
          }
          case "do": {
            next();
            const body = parseStatement();
            if (!isN("while")) fail("expected 'while'");
            next();
            expectP("(");
            const test = parseAssign();
            expectP(")");
            eatP(";");
            return { type: "DoWhile", test: test, body: body };
          }
          case "for": {
            next();
            expectP("(");
            let init = null;
            if (isN("var") || isN("let") || isN("const")) {
              const k = next().v;
              init = parseVarDecl(k);
            } else if (!isP(";")) {
              init = { type: "ExprStmt", expr: parseAssign() };
            }
            expectP(";");
            const test = isP(";") ? null : parseAssign();
            expectP(";");
            const update = isP(")") ? null : parseAssign();
            expectP(")");
            return { type: "For", init: init, test: test, update: update, body: parseStatement() };
          }
          case "break": next(); semi(); return { type: "Break" };
          case "continue": next(); semi(); return { type: "Continue" };
          case "throw": {
            next();
            const arg = parseAssign();
            semi();
            return { type: "Throw", arg: arg };
          }
          case "try": {
            next();
            const block = parseBlockBody();
            let param = null;
            let handler = null;
            let fin = null;
            if (isN("catch")) {
              next();
              if (eatP("(")) { param = next().v; expectP(")"); }
              handler = parseBlockBody();
            }
            if (isN("finally")) { next(); fin = parseBlockBody(); }
            if (!handler && !fin) fail("expected 'catch' or 'finally'");
            return { type: "Try", block: block, param: param, handler: handler, fin: fin };
          }
          default: break;
        }
      }
      const expr = parseAssign();
      semi();
      return { type: "ExprStmt", expr: expr };
    }

    const body = [];
    while (peek().t !== "eof") body.push(parseStatement());
    return body;
  }

  // ---------- runtime ----------
  class Scope {
    constructor(parent) {
      this.parent = parent;
      this.vars = new Map();
    }
    find(name) {
      let s = this;
      while (s) {
        if (s.vars.has(name)) return s;
        s = s.parent;
      }
      return null;
    }
  }

  function declare(scope, name, value, isConst) {
    scope.vars.set(name, { value: value, isConst: isConst });
  }

  function lookup(name, scope) {
    const s = scope.find(name);
    if (!s) throw new ReferenceError(name + " is not defined");
    return s.vars.get(name).value;
  }

  function assignVar(name, value, scope) {
    const s = scope.find(name);
    if (!s) throw new ReferenceError(name + " is not defined");
    const entry = s.vars.get(name);
    if (entry.isConst) throw new TypeError("Assignment to constant variable " + name + ".");
    entry.value = value;
  }

  function checkKey(key) {
    const k = String(key);
    if (FORBIDDEN_KEYS.has(k)) throw new TypeError('Access to "' + k + '" is not allowed in LainJS');
    return k;
  }

  function describe(node) {
    if (node.type === "Ident") return node.name;
    if (node.type === "Member" && !node.computed) return describe(node.object) + "." + node.prop.value;
    return "expression";
  }

  function binop(op, l, r) {
    switch (op) {
      case "+": return l + r;
      case "-": return l - r;
      case "*": return l * r;
      case "/": return l / r;
      case "%": return l % r;
      case "===": return l === r;
      case "!==": return l !== r;
      case "==": return l == r;
      case "!=": return l != r;
      case "<": return l < r;
      case ">": return l > r;
      case "<=": return l <= r;
      case ">=": return l >= r;
      default: throw new SyntaxError("LainJS: unsupported operator " + op);
    }
  }

  function evalArgs(args, scope) {
    const out = [];
    for (const a of args) {
      if (a.type === "Spread") out.push(...Array.from(evalExpr(a.arg, scope)));
      else out.push(evalExpr(a, scope));
    }
    return out;
  }

  function memberKey(node, scope) {
    return checkKey(node.computed ? evalExpr(node.prop, scope) : node.prop.value);
  }

  function makeFunction(node, scope) {
    const holder = new Scope(scope);
    const fn = function (...args) {
      const s = new Scope(holder);
      node.params.forEach((name, i) => declare(s, name, args[i], false));
      const c = execBlock(node.body, s);
      return c && c.k === "return" ? c.v : undefined;
    };
    if (node.name) declare(holder, node.name, fn, false);
    fn.__lainFn = true;
    return fn;
  }

  function evalExpr(node, scope) {
    tick();
    switch (node.type) {
      case "Lit": return node.value;
      case "Ident": return lookup(node.name, scope);
      case "RegexLit": return new RegExp(node.pattern, node.flags);
      case "Array": {
        const arr = [];
        for (const item of node.items) {
          if (item.type === "Spread") arr.push(...Array.from(evalExpr(item.arg, scope)));
          else arr.push(evalExpr(item, scope));
        }
        return arr;
      }
      case "Object": {
        const obj = {};
        for (const prop of node.props) {
          const key = prop.computed ? checkKey(evalExpr(prop.key, scope)) : checkKey(prop.key.value);
          obj[key] = evalExpr(prop.value, scope);
        }
        return obj;
      }
      case "Func": return makeFunction(node, scope);
      case "Unary": {
        if (node.op === "typeof") {
          if (node.arg.type === "Ident" && !scope.find(node.arg.name)) return "undefined";
          return typeof evalExpr(node.arg, scope);
        }
        const v = evalExpr(node.arg, scope);
        if (node.op === "!") return !v;
        if (node.op === "-") return -v;
        return +v;
      }
      case "Bin": return binop(node.op, evalExpr(node.left, scope), evalExpr(node.right, scope));
      case "Logic": {
        const l = evalExpr(node.left, scope);
        if (node.op === "&&") return l ? evalExpr(node.right, scope) : l;
        if (node.op === "||") return l ? l : evalExpr(node.right, scope);
        return l === null || l === undefined ? evalExpr(node.right, scope) : l;
      }
      case "Cond": return evalExpr(node.test, scope) ? evalExpr(node.cons, scope) : evalExpr(node.alt, scope);
      case "Assign": {
        const t = node.target;
        if (t.type === "Ident") {
          const value = node.op === "=" ? evalExpr(node.value, scope) : binop(node.op.slice(0, -1), lookup(t.name, scope), evalExpr(node.value, scope));
          assignVar(t.name, value, scope);
          return value;
        }
        const obj = evalExpr(t.object, scope);
        if (obj === null || obj === undefined) throw new TypeError("Cannot set properties of " + obj);
        const key = memberKey(t, scope);
        const value = node.op === "=" ? evalExpr(node.value, scope) : binop(node.op.slice(0, -1), obj[key], evalExpr(node.value, scope));
        obj[key] = value;
        return value;
      }
      case "Update": {
        const t = node.target;
        const delta = node.op === "++" ? 1 : -1;
        if (t.type === "Ident") {
          const old = Number(lookup(t.name, scope));
          assignVar(t.name, old + delta, scope);
          return node.prefix ? old + delta : old;
        }
        const obj = evalExpr(t.object, scope);
        if (obj === null || obj === undefined) throw new TypeError("Cannot read properties of " + obj);
        const key = memberKey(t, scope);
        const old = Number(obj[key]);
        obj[key] = old + delta;
        return node.prefix ? old + delta : old;
      }
      case "Member": {
        const obj = evalExpr(node.object, scope);
        if (obj === null || obj === undefined) throw new TypeError("Cannot read properties of " + obj);
        return obj[memberKey(node, scope)];
      }
      case "Call": {
        let fn;
        let thisArg;
        if (node.callee.type === "Member") {
          thisArg = evalExpr(node.callee.object, scope);
          if (thisArg === null || thisArg === undefined) throw new TypeError("Cannot read properties of " + thisArg);
          fn = thisArg[memberKey(node.callee, scope)];
        } else {
          fn = evalExpr(node.callee, scope);
          thisArg = undefined;
        }
        const args = evalArgs(node.args, scope);
        if (typeof fn !== "function") throw new TypeError(describe(node.callee) + " is not a function");
        return fn.apply(thisArg, args);
      }
      case "New": {
        const callee = evalExpr(node.callee, scope);
        if (typeof callee !== "function" || callee.__lainFn) throw new TypeError(describe(node.callee) + " is not a constructor");
        return new callee(...evalArgs(node.args, scope));
      }
      default:
        throw new SyntaxError("LainJS: unknown expression " + node.type);
    }
  }

  function hoist(body, scope) {
    for (const stmt of body) {
      if (stmt.type === "FuncDecl") declare(scope, stmt.name, makeFunction(stmt.fn, scope), false);
    }
  }

  function execBlock(body, scope) {
    hoist(body, scope);
    for (const stmt of body) {
      const c = exec(stmt, scope);
      if (c) return c;
    }
    return null;
  }

  // Returns null, or a completion: {k: "return", v}, {k: "break"} or {k: "continue"}
  function exec(node, scope) {
    tick();
    switch (node.type) {
      case "ExprStmt": evalExpr(node.expr, scope); return null;
      case "Empty": return null;
      case "Var":
        for (const d of node.decls) {
          const value = d.init ? evalExpr(d.init, scope) : undefined;
          declare(scope, d.name, value, node.kind === "const");
        }
        return null;
      case "FuncDecl": return null;
      case "Return": return { k: "return", v: node.arg ? evalExpr(node.arg, scope) : undefined };
      case "If":
        if (evalExpr(node.test, scope)) return exec(node.cons, scope);
        if (node.alt) return exec(node.alt, scope);
        return null;
      case "Block": return execBlock(node.body, new Scope(scope));
      case "While":
        while (evalExpr(node.test, scope)) {
          const c = exec(node.body, scope);
          if (c) {
            if (c.k === "break") break;
            if (c.k !== "continue") return c;
          }
        }
        return null;
      case "DoWhile":
        do {
          const c = exec(node.body, scope);
          if (c) {
            if (c.k === "break") break;
            if (c.k !== "continue") return c;
          }
        } while (evalExpr(node.test, scope));
        return null;
      case "For": {
        const ls = new Scope(scope);
        if (node.init) exec(node.init, ls);
        while (node.test === null || evalExpr(node.test, ls)) {
          const c = exec(node.body, ls);
          if (c) {
            if (c.k === "break") break;
            if (c.k !== "continue") return c;
          }
          if (node.update) evalExpr(node.update, ls);
        }
        return null;
      }
      case "Break": return { k: "break" };
      case "Continue": return { k: "continue" };
      case "Throw": throw evalExpr(node.arg, scope);
      case "Try": {
        let result = null;
        try {
          try {
            result = execBlock(node.block, new Scope(scope));
          } catch (err) {
            if (!node.handler) throw err;
            const cs = new Scope(scope);
            if (node.param) declare(cs, node.param, err, false);
            result = execBlock(node.handler, cs);
          }
        } finally {
          if (node.fin) {
            const f = execBlock(node.fin, new Scope(scope));
            if (f) return f;
          }
        }
        return result;
      }
      default:
        throw new SyntaxError("LainJS: unknown statement " + node.type);
    }
  }

  /* Runs source code. globals: an object of host values made visible to the code.
   * options.maxSteps: step budget (default 1000000).
   * Returns the value of the last expression statement at the top level.
   */
  function run(source, globals, options) {
    steps = 0;
    maxSteps = (options && options.maxSteps) || 1000000;
    const body = parse(String(source));
    const base = new Scope(null);
    for (const k of Object.keys(DEFAULT_GLOBALS)) declare(base, k, DEFAULT_GLOBALS[k], true);
    declare(base, "undefined", undefined, true);
    const g = globals || {};
    for (const k of Object.keys(g)) declare(base, k, g[k], false);
    hoist(body, base);
    let last;
    for (const stmt of body) {
      if (stmt.type === "ExprStmt") {
        last = evalExpr(stmt.expr, base);
      } else {
        const c = exec(stmt, base);
        if (c) {
          if (c.k === "return") return c.v;
          throw new SyntaxError("LainJS: break or continue outside a loop");
        }
      }
    }
    return last;
  }

  const LainJS = { run: run, version: LAIN_VERSION };
  if (typeof module !== "undefined" && module.exports) module.exports = LainJS;
  if (typeof window !== "undefined") window.LainJS = LainJS;
})();

/*
 * LainDB: a small wrapper around the browser's IndexedDB.
 * Stores in the database "LainDB":
 *   files       videos (data URLs), kept by key
 *   scripts     LainScript files (name like 30112026101907.ls -> text)
 *   LainArchive old versions of scripts, kept for later
 *   posts       the saved post list (one record, key "list")
 *   lm          LainMedia files (.lm): { mime, data } records (videos, PDFs, pictures)
 * window.LainDB.ready resolves to the video records as [key, value] pairs, or to null when IndexedDB is not available.
 */
(function () {
  "use strict";
  const NAME = "LainDB";
  const VERSION = 4;
  const STORES = ["files", "scripts", "LainArchive", "posts", "lm"];
  let dbPromise = null;

  function open() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      if (typeof indexedDB === "undefined") return reject(new Error("no IndexedDB"));
      const req = indexedDB.open(NAME, VERSION);
      req.onupgradeneeded = () => {
        for (const name of STORES) {
          if (!req.result.objectStoreNames.contains(name)) req.result.createObjectStore(name);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
      req.onblocked = () => reject(new Error("blocked"));
    });
    return dbPromise;
  }

  // Runs one request in one store and resolves with its result
  function run(mode, store, action) {
    return open().then((db) => new Promise((resolve, reject) => {
      const tx = db.transaction(store, mode);
      const req = action(tx.objectStore(store));
      tx.oncomplete = () => resolve(req.result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    }));
  }

  // All records of a store as [key, value] pairs
  function all(store) {
    return open().then((db) => new Promise((resolve, reject) => {
      const tx = db.transaction(store, "readonly");
      const s = tx.objectStore(store);
      const keysReq = s.getAllKeys();
      const valsReq = s.getAll();
      tx.oncomplete = () => resolve(keysReq.result.map((k, i) => [k, valsReq.result[i]]));
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    }));
  }

  // Moves one record from one store to another in one transaction
  function move(key, from, to) {
    return open().then((db) => new Promise((resolve, reject) => {
      const tx = db.transaction([from, to], "readwrite");
      const get = tx.objectStore(from).get(key);
      get.onsuccess = () => {
        if (get.result !== undefined) {
          tx.objectStore(to).put(get.result, key);
          tx.objectStore(from).delete(key);
        }
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    }));
  }

  const LainDB = {
    ready: open().then(() => all("files")).catch(() => null),
    put: (key, value, store = "files") => run("readwrite", store, (s) => s.put(value, key)),
    del: (key, store = "files") => run("readwrite", store, (s) => s.delete(key)),
    get: (key, store = "files") => run("readonly", store, (s) => s.get(key)),
    keys: (store) => open().then((db) => new Promise((resolve, reject) => {
      const tx = db.transaction(store, "readonly");
      const req = tx.objectStore(store).getAllKeys();
      tx.oncomplete = () => resolve(req.result);
      tx.onerror = () => reject(tx.error);
    })),
    move: move,
    all: all,
    version: "2"
  };
  if (typeof window !== "undefined") window.LainDB = LainDB;
})();
