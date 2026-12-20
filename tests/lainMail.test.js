/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const api = require("../src/lainMail.js");
const { mailLinkOf } = api;

test("exports a frozen API with the mail-link helper", () => {
  assert.equal(Object.isFrozen(api), true);
  assert.deepEqual(Object.keys(api), ["mailLinkOf"]);
  assert.equal(typeof mailLinkOf, "function");
});

test("encodes recipient, subject and body as a mailto URL", () => {
  assert.equal(
    mailLinkOf({ to: "hello@example.com", subject: "Hello world", body: "Line one\nLine two" }),
    "mailto:hello%40example.com?subject=Hello%20world&body=Line%20one%0ALine%20two"
  );
});

test("encodes reserved characters and unicode without changing field order", () => {
  assert.equal(
    mailLinkOf({ to: "a+b@example.com", subject: "A&B / 東京", body: "x?y=z & café" }),
    "mailto:a%2Bb%40example.com?subject=A%26B%20%2F%20%E6%9D%B1%E4%BA%AC&body=x%3Fy%3Dz%20%26%20caf%C3%A9"
  );
});

test("preserves empty fields", () => {
  assert.equal(mailLinkOf({ to: "", subject: "", body: "" }), "mailto:?subject=&body=");
});
