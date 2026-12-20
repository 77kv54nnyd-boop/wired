/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

// Exercise Wired's production URL helper in native macOS Safari via Safari WebDriver.
// The vectors are shared with the Node regression suite so browser behavior is compared
// against the same expected WHATWG URL/UTS #46 serialization results.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { Builder } = require("selenium-webdriver");

const root = path.join(__dirname, "..");
const utils = fs.readFileSync(path.join(root, "src/lainUtils.js"), "utf8");
const cases = JSON.parse(fs.readFileSync(path.join(__dirname, "lainUtils-idn-cases.json"), "utf8"));

async function buildSafariDriver(maxAttempts = 3) {
  let lastError;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await new Builder().forBrowser("safari").build();
    } catch (error) {
      lastError = error;
      console.warn(`Safari WebDriver startup attempt ${attempt}/${maxAttempts} failed: ${error.message}`);
      if (attempt < maxAttempts) await new Promise((resolve) => setTimeout(resolve, attempt * 5000));
    }
  }
  throw lastError;
}

const server = http.createServer((req, res) => {
  res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
  res.end('<!doctype html><meta charset="utf-8"><title>Wired Safari IDN tests</title><main id="result">ready</main>');
});

(async () => {
  let driver;
  try {
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const address = server.address();
    driver = await buildSafariDriver();
    await driver.get(`http://127.0.0.1:${address.port}/`);
    const result = await driver.executeAsyncScript(function (source, vectors, done) {
      try {
        (0, eval)(source);
        const api = window.LainUtils;
        if (!api || typeof api.safeWebUrl !== "function") throw new Error("Wired LainUtils.safeWebUrl did not load");
        const failures = [];
        for (const item of vectors.valid) {
          const actual = api.safeWebUrl(item.input);
          if (actual !== item.expected) failures.push(item.name + ": expected " + item.expected + ", got " + actual);
          try {
            const native = new URL(item.input).href;
            if (native !== item.expected) failures.push(item.name + ": native URL expected " + item.expected + ", got " + native);
          } catch (error) {
            failures.push(item.name + ": native URL unexpectedly rejected input: " + error.message);
          }
        }
        for (const [unicodeUrl, asciiUrl] of vectors.equivalentPairs) {
          if (api.safeWebUrl(unicodeUrl) !== api.safeWebUrl(asciiUrl)) {
            failures.push("U-label/A-label mismatch: " + unicodeUrl + " versus " + asciiUrl);
          }
        }
        for (const item of vectors.asciiFallback) {
          const actual = api.safeWebUrl(item.input);
          if (actual !== item.expected) failures.push(item.name + ": expected " + item.expected + ", got " + actual);
        }
        for (const input of vectors.invalid) {
          if (api.safeWebUrl(input) !== "") failures.push("invalid IDN was accepted: " + input);
        }
        for (const input of vectors.nonHttps) {
          if (api.safeWebUrl(input) !== "") failures.push("non-HTTPS URL was accepted: " + input);
        }
        done({ userAgent: navigator.userAgent, failures });
      } catch (error) {
        done({ error: error && error.stack || String(error) });
      }
    }, utils, cases);
    if (result.error) throw new Error("Safari IDN browser test failed: " + result.error);
    assert.deepEqual(result.failures, [], "Safari IDN/Punycode compatibility failures");
    console.log("PASS Safari IDN: " + cases.valid.length + " canonical Unicode/Punycode URL vectors");
    console.log("PASS Safari IDN: " + cases.equivalentPairs.length + " U-label/A-label equivalence pairs");
    console.log("PASS Safari IDN: " + cases.asciiFallback.length + " xn-- prefixed ASCII compatibility cases");
    console.log("PASS Safari IDN: " + cases.invalid.length + " malformed/IDNA-invalid hostnames rejected");
    console.log("PASS Safari IDN: " + cases.nonHttps.length + " non-HTTPS URLs rejected");
    console.log("Verified browser: " + result.userAgent);
  } finally {
    if (driver) await driver.quit();
    await new Promise((resolve) => server.close(resolve));
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
