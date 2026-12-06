var qrcode = function () {
var f = function (g, h) {
var l = 0xEC;
var m = 0x11;
var o = g;
var q = c$[h];
var t = null;
var u = 0;
var w = null;
var z = [];
var A = {};
var B = function (C, D) {
u = o * 4 + 17;
t = function (E) {
var F = new Array(E);
for (var G = 0; G < E; G += 1) {
F[G] = new Array(E);
for (var I = 0; I < E; I += 1) {
F[G][I] = null;
}
}
return F;
}(u);
J(0, 0);
J(u - 7, 0);
J(0, u - 7);
Z();
W();
ak(C, D);
if (o >= 7) {
af(C);
}
if (w == null) {
w = aW(o, q, z);
}
ar(w, D);
};
var J = function (K, N) {
for (var O = -1; O <= 7; O += 1) {
if (K + O <= -1 || u <= K + O)
continue;
for (var P = -1; P <= 7; P += 1) {
if (N + P <= -1 || u <= N + P)
continue;
if ((0 <= O && O <= 6 && (P == 0 || P == 6))
|| (0 <= P && P <= 6 && (O == 0 || O == 6))
|| (2 <= O && O <= 4 && 2 <= P && P <= 4)) {
t[K + O][N + P] = true;
}
else {
t[K + O][N + P] = false;
}
}
}
};
var R = function () {
var S = 0;
var T = 0;
for (var U = 0; U < 8; U += 1) {
B(true, U);
var V = db.getLostPoint(A);
if (U == 0 || S > V) {
S = V;
T = U;
}
}
return T;
};
var W = function () {
for (var X = 8; X < u - 8; X += 1) {
if (t[X][6] != null) {
continue;
}
t[X][6] = (X % 2 == 0);
}
for (var Y = 8; Y < u - 8; Y += 1) {
if (t[6][Y] != null) {
continue;
}
t[6][Y] = (Y % 2 == 0);
}
};
var Z = function () {
var _ = db.getPatternPosition(o);
for (var $ = 0; $ < _.length; $ += 1) {
for (var aa = 0; aa < _.length; aa += 1) {
var ab = _[$];
var ac = _[aa];
if (t[ab][ac] != null) {
continue;
}
for (var ad = -2; ad <= 2; ad += 1) {
for (var ae = -2; ae <= 2; ae += 1) {
if (ad == -2 || ad == 2 || ae == -2 || ae == 2
|| (ad == 0 && ae == 0)) {
t[ab + ad][ac + ae] = true;
}
else {
t[ab + ad][ac + ae] = false;
}
}
}
}
}
};
var af = function (ag) {
var ah = db.getBCHTypeNumber(o);
for (var ai = 0; ai < 18; ai += 1) {
var aj = (!ag && ((ah >> ai) & 1) == 1);
t[Math.floor(ai / 3)][ai % 3 + u - 8 - 3] = aj;
}
for (var ai = 0; ai < 18; ai += 1) {
var aj = (!ag && ((ah >> ai) & 1) == 1);
t[ai % 3 + u - 8 - 3][Math.floor(ai / 3)] = aj;
}
};
var ak = function (al, am) {
var an = (q << 3) | am;
var ao = db.getBCHTypeInfo(an);
for (var ap = 0; ap < 15; ap += 1) {
var aq = (!al && ((ao >> ap) & 1) == 1);
if (ap < 6) {
t[ap][8] = aq;
}
else if (ap < 8) {
t[ap + 1][8] = aq;
}
else {
t[u - 15 + ap][8] = aq;
}
}
for (var ap = 0; ap < 15; ap += 1) {
var aq = (!al && ((ao >> ap) & 1) == 1);
if (ap < 8) {
t[8][u - ap - 1] = aq;
}
else if (ap < 9) {
t[8][15 - ap - 1 + 1] = aq;
}
else {
t[8][15 - ap - 1] = aq;
}
}
t[u - 8][8] = (!al);
};
var ar = function (as, at) {
var au = -1;
var av = u - 1;
var aw = 7;
var ax = 0;
var ay = db.getMaskFunction(at);
for (var az = u - 1; az > 0; az -= 2) {
if (az == 6)
az -= 1;
while (true) {
for (var aA = 0; aA < 2; aA += 1) {
if (t[av][az - aA] == null) {
var aB = false;
if (ax < as.length) {
aB = (((as[ax] >>> aw) & 1) == 1);
}
var aC = ay(av, az - aA);
if (aC) {
aB = !aB;
}
t[av][az - aA] = aB;
aw -= 1;
if (aw == -1) {
ax += 1;
aw = 7;
}
}
}
av += au;
if (av < 0 || u <= av) {
av -= au;
au = -au;
break;
}
}
}
};
var aD = function (aE, aF) {
var aG = 0;
var aH = 0;
var aI = 0;
var aJ = new Array(aF.length);
var aK = new Array(aF.length);
for (var aL = 0; aL < aF.length; aL += 1) {
var aM = aF[aL].dataCount;
var aN = aF[aL].totalCount - aM;
aH = Math.max(aH, aM);
aI = Math.max(aI, aN);
aJ[aL] = new Array(aM);
for (var aO = 0; aO < aJ[aL].length; aO += 1) {
aJ[aL][aO] = 0xff & aE.getBuffer()[aO + aG];
}
aG += aM;
var aP = db.getErrorCorrectPolynomial(aN);
var aQ = ed(aJ[aL], aP.getLength() - 1);
var aR = aQ.mod(aP);
aK[aL] = new Array(aP.getLength() - 1);
for (var aO = 0; aO < aK[aL].length; aO += 1) {
var aS = aO + aR.getLength() - aK[aL].length;
aK[aL][aO] = (aS >= 0) ? aR.getAt(aS) : 0;
}
}
var aT = 0;
for (var aO = 0; aO < aF.length; aO += 1) {
aT += aF[aO].totalCount;
}
var aU = new Array(aT);
var aV = 0;
for (var aO = 0; aO < aH; aO += 1) {
for (var aL = 0; aL < aF.length; aL += 1) {
if (aO < aJ[aL].length) {
aU[aV] = aJ[aL][aO];
aV += 1;
}
}
}
for (var aO = 0; aO < aI; aO += 1) {
for (var aL = 0; aL < aF.length; aL += 1) {
if (aO < aK[aL].length) {
aU[aV] = aK[aL][aO];
aV += 1;
}
}
}
return aU;
};
var aW = function (aX, aY, aZ) {
var a_ = eu.getRSBlocks(aX, aY);
var a$ = eO();
for (var ba = 0; ba < aZ.length; ba += 1) {
var bb = aZ[ba];
a$.put(bb.getMode(), 4);
a$.put(bb.getLength(), db.getLengthInBits(bb.getMode(), aX));
bb.write(a$);
}
var bc = 0;
for (var ba = 0; ba < a_.length; ba += 1) {
bc += a_[ba].dataCount;
}
if (a$.getLengthInBits() > bc * 8) {
throw 'code length overflow. ('
+ a$.getLengthInBits()
+ '>'
+ bc * 8
+ ')';
}
if (a$.getLengthInBits() + 4 <= bc * 8) {
a$.put(0, 4);
}
while (a$.getLengthInBits() % 8 != 0) {
a$.putBit(false);
}
while (true) {
if (a$.getLengthInBits() >= bc * 8) {
break;
}
a$.put(l, 8);
if (a$.getLengthInBits() >= bc * 8) {
break;
}
a$.put(m, 8);
}
return aD(a$, a_);
};
A.addData = function (bd, be) {
be = be || 'Byte';
var bf = null;
switch (be) {
case 'Numeric':
bf = eZ(bd);
break;
case 'Alphanumeric':
bf = fm(bd);
break;
case 'Byte':
bf = fx(bd);
break;
case 'Kanji':
bf = fG(bd);
break;
default:
throw 'mode:' + be;
}
z.push(bf);
w = null;
};
A.isDark = function (bg, bh) {
if (bg < 0 || u <= bg || bh < 0 || u <= bh) {
throw bg + ',' + bh;
}
return t[bg][bh];
};
A.getModuleCount = function () {
return u;
};
A.make = function () {
if (o < 1) {
var bi = 1;
for (; bi < 40; bi++) {
var bj = eu.getRSBlocks(bi, q);
var bk = eO();
for (var bl = 0; bl < z.length; bl++) {
var bm = z[bl];
bk.put(bm.getMode(), 4);
bk.put(bm.getLength(), db.getLengthInBits(bm.getMode(), bi));
bm.write(bk);
}
var bn = 0;
for (var bl = 0; bl < bj.length; bl++) {
bn += bj[bl].dataCount;
}
if (bk.getLengthInBits() <= bn * 8) {
break;
}
}
o = bi;
}
B(false, R());
};
A.createTableTag = function (bo, bp) {
bo = bo || 2;
bp = (typeof bp == 'undefined') ? bo * 4 : bp;
var bq = '';
bq += '<table style="';
bq += ' border-width: 0px; border-style: none;';
bq += ' border-collapse: collapse;';
bq += ' padding: 0px; margin: ' + bp + 'px;';
bq += '">';
bq += '<tbody>';
for (var br = 0; br < A.getModuleCount(); br += 1) {
bq += '<tr>';
for (var bs = 0; bs < A.getModuleCount(); bs += 1) {
bq += '<td style="';
bq += ' border-width: 0px; border-style: none;';
bq += ' border-collapse: collapse;';
bq += ' padding: 0px; margin: 0px;';
bq += ' width: ' + bo + 'px;';
bq += ' height: ' + bo + 'px;';
bq += ' background-color: ';
bq += A.isDark(br, bs) ? '#000000' : '#ffffff';
bq += ';';
bq += '"/>';
}
bq += '</tr>';
}
bq += '</tbody>';
bq += '</table>';
return bq;
};
A.createSvgTag = function (bt, bu, bv, bw) {
var bx = {};
if (typeof arguments[0] == 'object') {
bx = arguments[0];
bt = bx.cellSize;
bu = bx.margin;
bv = bx.alt;
bw = bx.title;
}
bt = bt || 2;
bu = (typeof bu == 'undefined') ? bt * 4 : bu;
bv = (typeof bv === 'string') ? { text: bv } : bv || {};
bv.text = bv.text || null;
bv.id = (bv.text) ? bv.id || 'qrcode-description' : null;
bw = (typeof bw === 'string') ? { text: bw } : bw || {};
bw.text = bw.text || null;
bw.id = (bw.text) ? bw.id || 'qrcode-title' : null;
var by = A.getModuleCount() * bt + bu * 2;
var bz, bA, bB, bC, bD = '', bE;
bE = 'l' + bt + ',0 0,' + bt +
' -' + bt + ',0 0,-' + bt + 'z ';
bD += '<svg version="1.1" xmlns="http://www.w3.org/2000/svg"';
bD += !bx.scalable ? ' width="' + by + 'px" height="' + by + 'px"' : '';
bD += ' viewBox="0 0 ' + by + ' ' + by + '" ';
bD += ' preserveAspectRatio="xMinYMin meet"';
bD += (bw.text || bv.text) ? ' role="img" aria-labelledby="' +
bT([bw.id, bv.id].join(' ').trim()) + '"' : '';
bD += '>';
bD += (bw.text) ? '<title id="' + bT(bw.id) + '">' +
bT(bw.text) + '</title>' : '';
bD += (bv.text) ? '<description id="' + bT(bv.id) + '">' +
bT(bv.text) + '</description>' : '';
bD += '<rect width="100%" height="100%" fill="white" cx="0" cy="0"/>';
bD += '<path d="';
for (bB = 0; bB < A.getModuleCount(); bB += 1) {
bC = bB * bt + bu;
for (bz = 0; bz < A.getModuleCount(); bz += 1) {
if (A.isDark(bB, bz)) {
bA = bz * bt + bu;
bD += 'M' + bA + ',' + bC + bE;
}
}
}
bD += '" stroke="transparent" fill="black"/>';
bD += '</svg>';
return bD;
};
A.createDataURL = function (bF, bG) {
bF = bF || 2;
bG = (typeof bG == 'undefined') ? bF * 4 : bG;
var bH = A.getModuleCount() * bF + bG * 2;
var bI = bG;
var bJ = bH - bG;
return hr(bH, bH, function (bK, bL) {
if (bI <= bK && bK < bJ && bI <= bL && bL < bJ) {
var bM = Math.floor((bK - bI) / bF);
var bN = Math.floor((bL - bI) / bF);
return A.isDark(bN, bM) ? 0 : 1;
}
else {
return 1;
}
});
};
A.createImgTag = function (bO, bP, bQ) {
bO = bO || 2;
bP = (typeof bP == 'undefined') ? bO * 4 : bP;
var bR = A.getModuleCount() * bO + bP * 2;
var bS = '';
bS += '<img';
bS += '\u0020src="';
bS += A.createDataURL(bO, bP);
bS += '"';
bS += '\u0020width="';
bS += bR;
bS += '"';
bS += '\u0020height="';
bS += bR;
bS += '"';
if (bQ) {
bS += '\u0020alt="';
bS += bT(bQ);
bS += '"';
}
bS += '/>';
return bS;
};
var bT = function (bU) {
var bV = '';
for (var bW = 0; bW < bU.length; bW += 1) {
var bX = bU.charAt(bW);
switch (bX) {
case '<':
bV += '&lt;';
break;
case '>':
bV += '&gt;';
break;
case '&':
bV += '&amp;';
break;
case '"':
bV += '&quot;';
break;
default:
bV += bX;
break;
}
}
return bV;
};
var bY = function (bZ) {
var b_ = 1;
bZ = (typeof bZ == 'undefined') ? b_ * 2 : bZ;
var b$ = A.getModuleCount() * b_ + bZ * 2;
var ca = bZ;
var cb = b$ - bZ;
var cc, cd, ce, cf, cg;
var ch = {
'██': '█',
'█ ': '▀',
' █': '▄',
'  ': ' '
};
var ci = {
'██': '▀',
'█ ': '▀',
' █': ' ',
'  ': ' '
};
var cj = '';
for (cc = 0; cc < b$; cc += 2) {
ce = Math.floor((cc - ca) / b_);
cf = Math.floor((cc + 1 - ca) / b_);
for (cd = 0; cd < b$; cd += 1) {
cg = '█';
if (ca <= cd && cd < cb && ca <= cc && cc < cb && A.isDark(ce, Math.floor((cd - ca) / b_))) {
cg = ' ';
}
if (ca <= cd && cd < cb && ca <= cc + 1 && cc + 1 < cb && A.isDark(cf, Math.floor((cd - ca) / b_))) {
cg += ' ';
}
else {
cg += '█';
}
cj += (bZ < 1 && cc + 1 >= cb) ? ci[cg] : ch[cg];
}
cj += '\n';
}
if (b$ % 2 && bZ > 0) {
return cj.substring(0, cj.length - b$ - 1) + Array(b$ + 1).join('▀');
}
return cj.substring(0, cj.length - 1);
};
A.createASCII = function (ck, cl) {
ck = ck || 1;
if (ck < 2) {
return bY(cl);
}
ck -= 1;
cl = (typeof cl == 'undefined') ? ck * 2 : cl;
var cm = A.getModuleCount() * ck + cl * 2;
var cn = cl;
var co = cm - cl;
var cp, cq, cr, cs;
var ct = Array(ck + 1).join('██');
var cu = Array(ck + 1).join('  ');
var cv = '';
var cw = '';
for (cp = 0; cp < cm; cp += 1) {
cr = Math.floor((cp - cn) / ck);
cw = '';
for (cq = 0; cq < cm; cq += 1) {
cs = 1;
if (cn <= cq && cq < co && cn <= cp && cp < co && A.isDark(cr, Math.floor((cq - cn) / ck))) {
cs = 0;
}
cw += cs ? ct : cu;
}
for (cr = 0; cr < ck; cr += 1) {
cv += cw + '\n';
}
}
return cv.substring(0, cv.length - 1);
};
A.renderTo2dContext = function (cx, cy) {
cy = cy || 2;
var cz = A.getModuleCount();
for (var cA = 0; cA < cz; cA++) {
for (var cB = 0; cB < cz; cB++) {
cx.fillStyle = A.isDark(cA, cB) ? 'black' : 'white';
cx.fillRect(cB * cy, cA * cy, cy, cy);
}
}
};
return A;
};
f.stringToBytesFuncs = {
'default': function (cC) {
var cD = [];
for (var cE = 0; cE < cC.length; cE += 1) {
var cF = cC.charCodeAt(cE);
cD.push(cF & 0xff);
}
return cD;
}
};
f.stringToBytes = f.stringToBytesFuncs['default'];
f.createStringToBytes = function (cG, cH) {
var cI = function () {
var cJ = gt(cG);
var cK = function () {
var cL = cJ.read();
if (cL == -1)
throw 'eof';
return cL;
};
var cM = 0;
var cN = {};
while (true) {
var cO = cJ.read();
if (cO == -1)
break;
var cP = cK();
var cQ = cK();
var cR = cK();
var cS = String.fromCharCode((cO << 8) | cP);
var cT = (cQ << 8) | cR;
cN[cS] = cT;
cM += 1;
}
if (cM != cH) {
throw cM + ' != ' + cH;
}
return cN;
}();
var cU = '?'.charCodeAt(0);
return function (cV) {
var cW = [];
for (var cX = 0; cX < cV.length; cX += 1) {
var cY = cV.charCodeAt(cX);
if (cY < 128) {
cW.push(cY);
}
else {
var cZ = cI[cV.charAt(cX)];
if (typeof cZ == 'number') {
if ((cZ & 0xff) == cZ) {
cW.push(cZ);
}
else {
cW.push(cZ >>> 8);
cW.push(cZ & 0xff);
}
}
else {
cW.push(cU);
}
}
}
return cW;
};
};
var c_ = {
MODE_NUMBER: 1 << 0,
MODE_ALPHA_NUM: 1 << 1,
MODE_8BIT_BYTE: 1 << 2,
MODE_KANJI: 1 << 3
};
var c$ = {
L: 1,
M: 0,
Q: 3,
H: 2
};
var da = {
PATTERN000: 0,
PATTERN001: 1,
PATTERN010: 2,
PATTERN011: 3,
PATTERN100: 4,
PATTERN101: 5,
PATTERN110: 6,
PATTERN111: 7
};
var db = function () {
var dc = [
[],
[6, 18],
[6, 22],
[6, 26],
[6, 30],
[6, 34],
[6, 22, 38],
[6, 24, 42],
[6, 26, 46],
[6, 28, 50],
[6, 30, 54],
[6, 32, 58],
[6, 34, 62],
[6, 26, 46, 66],
[6, 26, 48, 70],
[6, 26, 50, 74],
[6, 30, 54, 78],
[6, 30, 56, 82],
[6, 30, 58, 86],
[6, 34, 62, 90],
[6, 28, 50, 72, 94],
[6, 26, 50, 74, 98],
[6, 30, 54, 78, 102],
[6, 28, 54, 80, 106],
[6, 32, 58, 84, 110],
[6, 30, 58, 86, 114],
[6, 34, 62, 90, 118],
[6, 26, 50, 74, 98, 122],
[6, 30, 54, 78, 102, 126],
[6, 26, 52, 78, 104, 130],
[6, 30, 56, 82, 108, 134],
[6, 34, 60, 86, 112, 138],
[6, 30, 58, 86, 114, 142],
[6, 34, 62, 90, 118, 146],
[6, 30, 54, 78, 102, 126, 150],
[6, 24, 50, 76, 102, 128, 154],
[6, 28, 54, 80, 106, 132, 158],
[6, 32, 58, 84, 110, 136, 162],
[6, 26, 54, 82, 110, 138, 166],
[6, 30, 58, 86, 114, 142, 170]
];
var dd = (1 << 10) | (1 << 8) | (1 << 5) | (1 << 4) | (1 << 2) | (1 << 1) | (1 << 0);
var de = (1 << 12) | (1 << 11) | (1 << 10) | (1 << 9) | (1 << 8) | (1 << 5) | (1 << 2) | (1 << 0);
var df = (1 << 14) | (1 << 12) | (1 << 10) | (1 << 4) | (1 << 1);
var dg = {};
var dh = function (di) {
var dj = 0;
while (di != 0) {
dj += 1;
di >>>= 1;
}
return dj;
};
dg.getBCHTypeInfo = function (dk) {
var dl = dk << 10;
while (dh(dl) - dh(dd) >= 0) {
dl ^= (dd << (dh(dl) - dh(dd)));
}
return ((dk << 10) | dl) ^ df;
};
dg.getBCHTypeNumber = function (dm) {
var dn = dm << 12;
while (dh(dn) - dh(de) >= 0) {
dn ^= (de << (dh(dn) - dh(de)));
}
return (dm << 12) | dn;
};
dg.getPatternPosition = function (dp) {
return dc[dp - 1];
};
dg.getMaskFunction = function (dq) {
switch (dq) {
case da.PATTERN000:
return function (dr, ds) { return (dr + ds) % 2 == 0; };
case da.PATTERN001:
return function (dt, du) { return dt % 2 == 0; };
case da.PATTERN010:
return function (dv, dw) { return dw % 3 == 0; };
case da.PATTERN011:
return function (dx, dy) { return (dx + dy) % 3 == 0; };
case da.PATTERN100:
return function (dz, dA) { return (Math.floor(dz / 2) + Math.floor(dA / 3)) % 2 == 0; };
case da.PATTERN101:
return function (dB, dC) { return (dB * dC) % 2 + (dB * dC) % 3 == 0; };
case da.PATTERN110:
return function (dD, dE) { return ((dD * dE) % 2 + (dD * dE) % 3) % 2 == 0; };
case da.PATTERN111:
return function (dF, dG) { return ((dF * dG) % 3 + (dF + dG) % 2) % 2 == 0; };
default:
throw 'bad maskPattern:' + dq;
}
};
dg.getErrorCorrectPolynomial = function (dH) {
var dI = ed([1], 0);
for (var dJ = 0; dJ < dH; dJ += 1) {
dI = dI.multiply(ed([1, dY.gexp(dJ)], 0));
}
return dI;
};
dg.getLengthInBits = function (dK, dL) {
if (1 <= dL && dL < 10) {
switch (dK) {
case c_.MODE_NUMBER: return 10;
case c_.MODE_ALPHA_NUM: return 9;
case c_.MODE_8BIT_BYTE: return 8;
case c_.MODE_KANJI: return 8;
default:
throw 'mode:' + dK;
}
}
else if (dL < 27) {
switch (dK) {
case c_.MODE_NUMBER: return 12;
case c_.MODE_ALPHA_NUM: return 11;
case c_.MODE_8BIT_BYTE: return 16;
case c_.MODE_KANJI: return 10;
default:
throw 'mode:' + dK;
}
}
else if (dL < 41) {
switch (dK) {
case c_.MODE_NUMBER: return 14;
case c_.MODE_ALPHA_NUM: return 13;
case c_.MODE_8BIT_BYTE: return 16;
case c_.MODE_KANJI: return 12;
default:
throw 'mode:' + dK;
}
}
else {
throw 'type:' + dL;
}
};
dg.getLostPoint = function (dM) {
var dN = dM.getModuleCount();
var dO = 0;
for (var dP = 0; dP < dN; dP += 1) {
for (var dQ = 0; dQ < dN; dQ += 1) {
var dR = 0;
var dS = dM.isDark(dP, dQ);
for (var dT = -1; dT <= 1; dT += 1) {
if (dP + dT < 0 || dN <= dP + dT) {
continue;
}
for (var dU = -1; dU <= 1; dU += 1) {
if (dQ + dU < 0 || dN <= dQ + dU) {
continue;
}
if (dT == 0 && dU == 0) {
continue;
}
if (dS == dM.isDark(dP + dT, dQ + dU)) {
dR += 1;
}
}
}
if (dR > 5) {
dO += (3 + dR - 5);
}
}
}
;
for (var dP = 0; dP < dN - 1; dP += 1) {
for (var dQ = 0; dQ < dN - 1; dQ += 1) {
var dV = 0;
if (dM.isDark(dP, dQ))
dV += 1;
if (dM.isDark(dP + 1, dQ))
dV += 1;
if (dM.isDark(dP, dQ + 1))
dV += 1;
if (dM.isDark(dP + 1, dQ + 1))
dV += 1;
if (dV == 0 || dV == 4) {
dO += 3;
}
}
}
for (var dP = 0; dP < dN; dP += 1) {
for (var dQ = 0; dQ < dN - 6; dQ += 1) {
if (dM.isDark(dP, dQ)
&& !dM.isDark(dP, dQ + 1)
&& dM.isDark(dP, dQ + 2)
&& dM.isDark(dP, dQ + 3)
&& dM.isDark(dP, dQ + 4)
&& !dM.isDark(dP, dQ + 5)
&& dM.isDark(dP, dQ + 6)) {
dO += 40;
}
}
}
for (var dQ = 0; dQ < dN; dQ += 1) {
for (var dP = 0; dP < dN - 6; dP += 1) {
if (dM.isDark(dP, dQ)
&& !dM.isDark(dP + 1, dQ)
&& dM.isDark(dP + 2, dQ)
&& dM.isDark(dP + 3, dQ)
&& dM.isDark(dP + 4, dQ)
&& !dM.isDark(dP + 5, dQ)
&& dM.isDark(dP + 6, dQ)) {
dO += 40;
}
}
}
var dW = 0;
for (var dQ = 0; dQ < dN; dQ += 1) {
for (var dP = 0; dP < dN; dP += 1) {
if (dM.isDark(dP, dQ)) {
dW += 1;
}
}
}
var dX = Math.abs(100 * dW / dN / dN - 50) / 5;
dO += dX * 10;
return dO;
};
return dg;
}();
var dY = function () {
var dZ = new Array(256);
var d_ = new Array(256);
for (var d$ = 0; d$ < 8; d$ += 1) {
dZ[d$] = 1 << d$;
}
for (var d$ = 8; d$ < 256; d$ += 1) {
dZ[d$] = dZ[d$ - 4]
^ dZ[d$ - 5]
^ dZ[d$ - 6]
^ dZ[d$ - 8];
}
for (var d$ = 0; d$ < 255; d$ += 1) {
d_[dZ[d$]] = d$;
}
var ea = {};
ea.glog = function (eb) {
if (eb < 1) {
throw 'glog(' + eb + ')';
}
return d_[eb];
};
ea.gexp = function (ec) {
while (ec < 0) {
ec += 255;
}
while (ec >= 256) {
ec -= 255;
}
return dZ[ec];
};
return ea;
}();
function ed(ee, ef) {
if (typeof ee.length == 'undefined') {
throw ee.length + '/' + ef;
}
var eg = function () {
var eh = 0;
while (eh < ee.length && ee[eh] == 0) {
eh += 1;
}
var ei = new Array(ee.length - eh + ef);
for (var ej = 0; ej < ee.length - eh; ej += 1) {
ei[ej] = ee[ej + eh];
}
return ei;
}();
var ek = {};
ek.getAt = function (el) {
return eg[el];
};
ek.getLength = function () {
return eg.length;
};
ek.multiply = function (em) {
var en = new Array(ek.getLength() + em.getLength() - 1);
for (var eo = 0; eo < ek.getLength(); eo += 1) {
for (var ep = 0; ep < em.getLength(); ep += 1) {
en[eo + ep] ^= dY.gexp(dY.glog(ek.getAt(eo)) + dY.glog(em.getAt(ep)));
}
}
return ed(en, 0);
};
ek.mod = function (eq) {
if (ek.getLength() - eq.getLength() < 0) {
return ek;
}
var er = dY.glog(ek.getAt(0)) - dY.glog(eq.getAt(0));
var es = new Array(ek.getLength());
for (var et = 0; et < ek.getLength(); et += 1) {
es[et] = ek.getAt(et);
}
for (var et = 0; et < eq.getLength(); et += 1) {
es[et] ^= dY.gexp(dY.glog(eq.getAt(et)) + er);
}
return ed(es, 0).mod(eq);
};
return ek;
}
;
var eu = function () {
var ev = [
[1, 26, 19],
[1, 26, 16],
[1, 26, 13],
[1, 26, 9],
[1, 44, 34],
[1, 44, 28],
[1, 44, 22],
[1, 44, 16],
[1, 70, 55],
[1, 70, 44],
[2, 35, 17],
[2, 35, 13],
[1, 100, 80],
[2, 50, 32],
[2, 50, 24],
[4, 25, 9],
[1, 134, 108],
[2, 67, 43],
[2, 33, 15, 2, 34, 16],
[2, 33, 11, 2, 34, 12],
[2, 86, 68],
[4, 43, 27],
[4, 43, 19],
[4, 43, 15],
[2, 98, 78],
[4, 49, 31],
[2, 32, 14, 4, 33, 15],
[4, 39, 13, 1, 40, 14],
[2, 121, 97],
[2, 60, 38, 2, 61, 39],
[4, 40, 18, 2, 41, 19],
[4, 40, 14, 2, 41, 15],
[2, 146, 116],
[3, 58, 36, 2, 59, 37],
[4, 36, 16, 4, 37, 17],
[4, 36, 12, 4, 37, 13],
[2, 86, 68, 2, 87, 69],
[4, 69, 43, 1, 70, 44],
[6, 43, 19, 2, 44, 20],
[6, 43, 15, 2, 44, 16],
[4, 101, 81],
[1, 80, 50, 4, 81, 51],
[4, 50, 22, 4, 51, 23],
[3, 36, 12, 8, 37, 13],
[2, 116, 92, 2, 117, 93],
[6, 58, 36, 2, 59, 37],
[4, 46, 20, 6, 47, 21],
[7, 42, 14, 4, 43, 15],
[4, 133, 107],
[8, 59, 37, 1, 60, 38],
[8, 44, 20, 4, 45, 21],
[12, 33, 11, 4, 34, 12],
[3, 145, 115, 1, 146, 116],
[4, 64, 40, 5, 65, 41],
[11, 36, 16, 5, 37, 17],
[11, 36, 12, 5, 37, 13],
[5, 109, 87, 1, 110, 88],
[5, 65, 41, 5, 66, 42],
[5, 54, 24, 7, 55, 25],
[11, 36, 12, 7, 37, 13],
[5, 122, 98, 1, 123, 99],
[7, 73, 45, 3, 74, 46],
[15, 43, 19, 2, 44, 20],
[3, 45, 15, 13, 46, 16],
[1, 135, 107, 5, 136, 108],
[10, 74, 46, 1, 75, 47],
[1, 50, 22, 15, 51, 23],
[2, 42, 14, 17, 43, 15],
[5, 150, 120, 1, 151, 121],
[9, 69, 43, 4, 70, 44],
[17, 50, 22, 1, 51, 23],
[2, 42, 14, 19, 43, 15],
[3, 141, 113, 4, 142, 114],
[3, 70, 44, 11, 71, 45],
[17, 47, 21, 4, 48, 22],
[9, 39, 13, 16, 40, 14],
[3, 135, 107, 5, 136, 108],
[3, 67, 41, 13, 68, 42],
[15, 54, 24, 5, 55, 25],
[15, 43, 15, 10, 44, 16],
[4, 144, 116, 4, 145, 117],
[17, 68, 42],
[17, 50, 22, 6, 51, 23],
[19, 46, 16, 6, 47, 17],
[2, 139, 111, 7, 140, 112],
[17, 74, 46],
[7, 54, 24, 16, 55, 25],
[34, 37, 13],
[4, 151, 121, 5, 152, 122],
[4, 75, 47, 14, 76, 48],
[11, 54, 24, 14, 55, 25],
[16, 45, 15, 14, 46, 16],
[6, 147, 117, 4, 148, 118],
[6, 73, 45, 14, 74, 46],
[11, 54, 24, 16, 55, 25],
[30, 46, 16, 2, 47, 17],
[8, 132, 106, 4, 133, 107],
[8, 75, 47, 13, 76, 48],
[7, 54, 24, 22, 55, 25],
[22, 45, 15, 13, 46, 16],
[10, 142, 114, 2, 143, 115],
[19, 74, 46, 4, 75, 47],
[28, 50, 22, 6, 51, 23],
[33, 46, 16, 4, 47, 17],
[8, 152, 122, 4, 153, 123],
[22, 73, 45, 3, 74, 46],
[8, 53, 23, 26, 54, 24],
[12, 45, 15, 28, 46, 16],
[3, 147, 117, 10, 148, 118],
[3, 73, 45, 23, 74, 46],
[4, 54, 24, 31, 55, 25],
[11, 45, 15, 31, 46, 16],
[7, 146, 116, 7, 147, 117],
[21, 73, 45, 7, 74, 46],
[1, 53, 23, 37, 54, 24],
[19, 45, 15, 26, 46, 16],
[5, 145, 115, 10, 146, 116],
[19, 75, 47, 10, 76, 48],
[15, 54, 24, 25, 55, 25],
[23, 45, 15, 25, 46, 16],
[13, 145, 115, 3, 146, 116],
[2, 74, 46, 29, 75, 47],
[42, 54, 24, 1, 55, 25],
[23, 45, 15, 28, 46, 16],
[17, 145, 115],
[10, 74, 46, 23, 75, 47],
[10, 54, 24, 35, 55, 25],
[19, 45, 15, 35, 46, 16],
[17, 145, 115, 1, 146, 116],
[14, 74, 46, 21, 75, 47],
[29, 54, 24, 19, 55, 25],
[11, 45, 15, 46, 46, 16],
[13, 145, 115, 6, 146, 116],
[14, 74, 46, 23, 75, 47],
[44, 54, 24, 7, 55, 25],
[59, 46, 16, 1, 47, 17],
[12, 151, 121, 7, 152, 122],
[12, 75, 47, 26, 76, 48],
[39, 54, 24, 14, 55, 25],
[22, 45, 15, 41, 46, 16],
[6, 151, 121, 14, 152, 122],
[6, 75, 47, 34, 76, 48],
[46, 54, 24, 10, 55, 25],
[2, 45, 15, 64, 46, 16],
[17, 152, 122, 4, 153, 123],
[29, 74, 46, 14, 75, 47],
[49, 54, 24, 10, 55, 25],
[24, 45, 15, 46, 46, 16],
[4, 152, 122, 18, 153, 123],
[13, 74, 46, 32, 75, 47],
[48, 54, 24, 14, 55, 25],
[42, 45, 15, 32, 46, 16],
[20, 147, 117, 4, 148, 118],
[40, 75, 47, 7, 76, 48],
[43, 54, 24, 22, 55, 25],
[10, 45, 15, 67, 46, 16],
[19, 148, 118, 6, 149, 119],
[18, 75, 47, 31, 76, 48],
[34, 54, 24, 34, 55, 25],
[20, 45, 15, 61, 46, 16]
];
var ew = function (ex, ey) {
var ez = {};
ez.totalCount = ex;
ez.dataCount = ey;
return ez;
};
var eA = {};
var eB = function (eC, eD) {
switch (eD) {
case c$.L:
return ev[(eC - 1) * 4 + 0];
case c$.M:
return ev[(eC - 1) * 4 + 1];
case c$.Q:
return ev[(eC - 1) * 4 + 2];
case c$.H:
return ev[(eC - 1) * 4 + 3];
default:
return undefined;
}
};
eA.getRSBlocks = function (eE, eF) {
var eG = eB(eE, eF);
if (typeof eG == 'undefined') {
throw 'bad rs block @ typeNumber:' + eE +
'/errorCorrectionLevel:' + eF;
}
var eH = eG.length / 3;
var eI = [];
for (var eJ = 0; eJ < eH; eJ += 1) {
var eK = eG[eJ * 3 + 0];
var eL = eG[eJ * 3 + 1];
var eM = eG[eJ * 3 + 2];
for (var eN = 0; eN < eK; eN += 1) {
eI.push(ew(eL, eM));
}
}
return eI;
};
return eA;
}();
var eO = function () {
var eP = [];
var eQ = 0;
var eR = {};
eR.getBuffer = function () {
return eP;
};
eR.getAt = function (eS) {
var eT = Math.floor(eS / 8);
return ((eP[eT] >>> (7 - eS % 8)) & 1) == 1;
};
eR.put = function (eU, eV) {
for (var eW = 0; eW < eV; eW += 1) {
eR.putBit(((eU >>> (eV - eW - 1)) & 1) == 1);
}
};
eR.getLengthInBits = function () {
return eQ;
};
eR.putBit = function (eX) {
var eY = Math.floor(eQ / 8);
if (eP.length <= eY) {
eP.push(0);
}
if (eX) {
eP[eY] |= (0x80 >>> (eQ % 8));
}
eQ += 1;
};
return eR;
};
var eZ = function (e_) {
var e$ = c_.MODE_NUMBER;
var fa = e_;
var fb = {};
fb.getMode = function () {
return e$;
};
fb.getLength = function (fc) {
return fa.length;
};
fb.write = function (fd) {
var fe = fa;
var ff = 0;
while (ff + 2 < fe.length) {
fd.put(fg(fe.substring(ff, ff + 3)), 10);
ff += 3;
}
if (ff < fe.length) {
if (fe.length - ff == 1) {
fd.put(fg(fe.substring(ff, ff + 1)), 4);
}
else if (fe.length - ff == 2) {
fd.put(fg(fe.substring(ff, ff + 2)), 7);
}
}
};
var fg = function (fh) {
var fi = 0;
for (var fj = 0; fj < fh.length; fj += 1) {
fi = fi * 10 + fk(fh.charAt(fj));
}
return fi;
};
var fk = function (fl) {
if ('0' <= fl && fl <= '9') {
return fl.charCodeAt(0) - '0'.charCodeAt(0);
}
throw 'illegal char :' + fl;
};
return fb;
};
var fm = function (fn) {
var fo = c_.MODE_ALPHA_NUM;
var fp = fn;
var fq = {};
fq.getMode = function () {
return fo;
};
fq.getLength = function (fr) {
return fp.length;
};
fq.write = function (fs) {
var ft = fp;
var fu = 0;
while (fu + 1 < ft.length) {
fs.put(fv(ft.charAt(fu)) * 45 +
fv(ft.charAt(fu + 1)), 11);
fu += 2;
}
if (fu < ft.length) {
fs.put(fv(ft.charAt(fu)), 6);
}
};
var fv = function (fw) {
if ('0' <= fw && fw <= '9') {
return fw.charCodeAt(0) - '0'.charCodeAt(0);
}
else if ('A' <= fw && fw <= 'Z') {
return fw.charCodeAt(0) - 'A'.charCodeAt(0) + 10;
}
else {
switch (fw) {
case ' ': return 36;
case '$': return 37;
case '%': return 38;
case '*': return 39;
case '+': return 40;
case '-': return 41;
case '.': return 42;
case '/': return 43;
case ':': return 44;
default:
throw 'illegal char :' + fw;
}
}
};
return fq;
};
var fx = function (fy) {
var fz = c_.MODE_8BIT_BYTE;
var fA = fy;
var fB = f.stringToBytes(fy);
var fC = {};
fC.getMode = function () {
return fz;
};
fC.getLength = function (fD) {
return fB.length;
};
fC.write = function (fE) {
for (var fF = 0; fF < fB.length; fF += 1) {
fE.put(fB[fF], 8);
}
};
return fC;
};
var fG = function (fH) {
var fI = c_.MODE_KANJI;
var fJ = fH;
var fK = f.stringToBytesFuncs['SJIS'];
if (!fK) {
throw 'sjis not supported.';
}
!function (fL, fM) {
var fN = fK(fL);
if (fN.length != 2 || ((fN[0] << 8) | fN[1]) != fM) {
throw 'sjis not supported.';
}
}('\u53cb', 0x9746);
var fO = fK(fH);
var fP = {};
fP.getMode = function () {
return fI;
};
fP.getLength = function (fQ) {
return ~~(fO.length / 2);
};
fP.write = function (fR) {
var fS = fO;
var fT = 0;
while (fT + 1 < fS.length) {
var fU = ((0xff & fS[fT]) << 8) | (0xff & fS[fT + 1]);
if (0x8140 <= fU && fU <= 0x9FFC) {
fU -= 0x8140;
}
else if (0xE040 <= fU && fU <= 0xEBBF) {
fU -= 0xC140;
}
else {
throw 'illegal char at ' + (fT + 1) + '/' + fU;
}
fU = ((fU >>> 8) & 0xff) * 0xC0 + (fU & 0xff);
fR.put(fU, 13);
fT += 2;
}
if (fT < fS.length) {
throw 'illegal char at ' + (fT + 1);
}
};
return fP;
};
var fV = function () {
var fW = [];
var fX = {};
fX.writeByte = function (fY) {
fW.push(fY & 0xff);
};
fX.writeShort = function (fZ) {
fX.writeByte(fZ);
fX.writeByte(fZ >>> 8);
};
fX.writeBytes = function (f_, f$, ga) {
f$ = f$ || 0;
ga = ga || f_.length;
for (var gb = 0; gb < ga; gb += 1) {
fX.writeByte(f_[gb + f$]);
}
};
fX.writeString = function (gc) {
for (var gd = 0; gd < gc.length; gd += 1) {
fX.writeByte(gc.charCodeAt(gd));
}
};
fX.toByteArray = function () {
return fW;
};
fX.toString = function () {
var ge = '';
ge += '[';
for (var gf = 0; gf < fW.length; gf += 1) {
if (gf > 0) {
ge += ',';
}
ge += fW[gf];
}
ge += ']';
return ge;
};
return fX;
};
var gg = function () {
var gh = 0;
var gi = 0;
var gj = 0;
var gk = '';
var gl = {};
var gm = function (gn) {
gk += String.fromCharCode(go(gn & 0x3f));
};
var go = function (gp) {
if (gp < 0) {
}
else if (gp < 26) {
return 0x41 + gp;
}
else if (gp < 52) {
return 0x61 + (gp - 26);
}
else if (gp < 62) {
return 0x30 + (gp - 52);
}
else if (gp == 62) {
return 0x2b;
}
else if (gp == 63) {
return 0x2f;
}
throw 'n:' + gp;
};
gl.writeByte = function (gq) {
gh = (gh << 8) | (gq & 0xff);
gi += 8;
gj += 1;
while (gi >= 6) {
gm(gh >>> (gi - 6));
gi -= 6;
}
};
gl.flush = function () {
if (gi > 0) {
gm(gh << (6 - gi));
gh = 0;
gi = 0;
}
if (gj % 3 != 0) {
var gr = 3 - gj % 3;
for (var gs = 0; gs < gr; gs += 1) {
gk += '=';
}
}
};
gl.toString = function () {
return gk;
};
return gl;
};
var gt = function (gu) {
var gv = gu;
var gw = 0;
var gx = 0;
var gy = 0;
var gz = {};
gz.read = function () {
while (gy < 8) {
if (gw >= gv.length) {
if (gy == 0) {
return -1;
}
throw 'unexpected end of file./' + gy;
}
var gA = gv.charAt(gw);
gw += 1;
if (gA == '=') {
gy = 0;
return -1;
}
else if (gA.match(/^\s$/)) {
continue;
}
gx = (gx << 6) | gC(gA.charCodeAt(0));
gy += 6;
}
var gB = (gx >>> (gy - 8)) & 0xff;
gy -= 8;
return gB;
};
var gC = function (gD) {
if (0x41 <= gD && gD <= 0x5a) {
return gD - 0x41;
}
else if (0x61 <= gD && gD <= 0x7a) {
return gD - 0x61 + 26;
}
else if (0x30 <= gD && gD <= 0x39) {
return gD - 0x30 + 52;
}
else if (gD == 0x2b) {
return 62;
}
else if (gD == 0x2f) {
return 63;
}
else {
throw 'c:' + gD;
}
};
return gz;
};
var gE = function (gF, gG) {
var gH = gF;
var gI = gG;
var gJ = new Array(gF * gG);
var gK = {};
gK.setPixel = function (gL, gM, gN) {
gJ[gM * gH + gL] = gN;
};
gK.write = function (gO) {
gO.writeString('GIF87a');
gO.writeShort(gH);
gO.writeShort(gI);
gO.writeByte(0x80);
gO.writeByte(0);
gO.writeByte(0);
gO.writeByte(0x00);
gO.writeByte(0x00);
gO.writeByte(0x00);
gO.writeByte(0xff);
gO.writeByte(0xff);
gO.writeByte(0xff);
gO.writeString(',');
gO.writeShort(0);
gO.writeShort(0);
gO.writeShort(gH);
gO.writeShort(gI);
gO.writeByte(0);
var gP = 2;
var gQ = g_(gP);
gO.writeByte(gP);
var gR = 0;
while (gQ.length - gR > 255) {
gO.writeByte(255);
gO.writeBytes(gQ, gR, 255);
gR += 255;
}
gO.writeByte(gQ.length - gR);
gO.writeBytes(gQ, gR, gQ.length - gR);
gO.writeByte(0x00);
gO.writeString(';');
};
var gS = function (gT) {
var gU = gT;
var gV = 0;
var gW = 0;
var gX = {};
gX.write = function (gY, gZ) {
if ((gY >>> gZ) != 0) {
throw 'length over';
}
while (gV + gZ >= 8) {
gU.writeByte(0xff & ((gY << gV) | gW));
gZ -= (8 - gV);
gY >>>= (8 - gV);
gW = 0;
gV = 0;
}
gW = (gY << gV) | gW;
gV = gV + gZ;
};
gX.flush = function () {
if (gV > 0) {
gU.writeByte(gW);
}
};
return gX;
};
var g_ = function (g$) {
var ha = 1 << g$;
var hb = (1 << g$) + 1;
var hc = g$ + 1;
var hd = hk();
for (var he = 0; he < ha; he += 1) {
hd.add(String.fromCharCode(he));
}
hd.add(String.fromCharCode(ha));
hd.add(String.fromCharCode(hb));
var hf = fV();
var hg = gS(hf);
hg.write(ha, hc);
var hh = 0;
var hi = String.fromCharCode(gJ[hh]);
hh += 1;
while (hh < gJ.length) {
var hj = String.fromCharCode(gJ[hh]);
hh += 1;
if (hd.contains(hi + hj)) {
hi = hi + hj;
}
else {
hg.write(hd.indexOf(hi), hc);
if (hd.size() < 0xfff) {
if (hd.size() == (1 << hc)) {
hc += 1;
}
hd.add(hi + hj);
}
hi = hj;
}
}
hg.write(hd.indexOf(hi), hc);
hg.write(hb, hc);
hg.flush();
return hf.toByteArray();
};
var hk = function () {
var hl = {};
var hm = 0;
var hn = {};
hn.add = function (ho) {
if (hn.contains(ho)) {
throw 'dup key:' + ho;
}
hl[ho] = hm;
hm += 1;
};
hn.size = function () {
return hm;
};
hn.indexOf = function (hp) {
return hl[hp];
};
hn.contains = function (hq) {
return typeof hl[hq] != 'undefined';
};
return hn;
};
return gK;
};
var hr = function (hs, ht, hu) {
var hv = gE(hs, ht);
for (var hw = 0; hw < ht; hw += 1) {
for (var hx = 0; hx < hs; hx += 1) {
hv.setPixel(hx, hw, hu(hx, hw));
}
}
var hy = fV();
hv.write(hy);
var hz = gg();
var hA = hy.toByteArray();
for (var hB = 0; hB < hA.length; hB += 1) {
hz.writeByte(hA[hB]);
}
hz.flush();
return 'data:image/gif;base64,' + hz;
};
return f;
}();
!function () {
qrcode.stringToBytesFuncs['UTF-8'] = function (hC) {
function hD(hE) {
var hF = [];
for (var hG = 0; hG < hE.length; hG++) {
var hH = hE.charCodeAt(hG);
if (hH < 0x80)
hF.push(hH);
else if (hH < 0x800) {
hF.push(0xc0 | (hH >> 6), 0x80 | (hH & 0x3f));
}
else if (hH < 0xd800 || hH >= 0xe000) {
hF.push(0xe0 | (hH >> 12), 0x80 | ((hH >> 6) & 0x3f), 0x80 | (hH & 0x3f));
}
else {
hG++;
hH = 0x10000 + (((hH & 0x3ff) << 10)
| (hE.charCodeAt(hG) & 0x3ff));
hF.push(0xf0 | (hH >> 18), 0x80 | ((hH >> 12) & 0x3f), 0x80 | ((hH >> 6) & 0x3f), 0x80 | (hH & 0x3f));
}
}
return hF;
}
return hD(hC);
};
}();
(function (hI) {
if (typeof define === 'function' && define.amd) {
define([], hI);
}
else if (typeof exports === 'object') {
module.exports = hI();
}
}(function () {
return qrcode;
}));
