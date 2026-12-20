"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { scanWorkflowText } = require("../tools/checkGitHubActionPins.js");

test("accepts an external action pinned to a full commit SHA", () => {
  const findings = scanWorkflowText(
    "steps:\n  - uses: actions/checkout@fbc6f3992d24b796d5a048ff273f7fcc4a7b6c09 # v5.1.0",
    "workflow.yml"
  );
  assert.deepEqual(findings, []);
});

test("rejects a version tag instead of a full commit SHA", () => {
  const findings = scanWorkflowText(
    "steps:\n  - uses: actions/checkout@v5",
    "workflow.yml"
  );
  assert.equal(findings.length, 1);
  assert.equal(findings[0].line, 2);
  assert.equal(findings[0].reference, "actions/checkout@v5");
});

test("rejects an action reference with no revision", () => {
  const findings = scanWorkflowText(
    "steps:\n  - uses: actions/checkout",
    "workflow.yml"
  );
  assert.equal(findings.length, 1);
});

test("allows repository-local actions", () => {
  const findings = scanWorkflowText(
    "steps:\n  - uses: ./.github/actions/local-audit",
    "workflow.yml"
  );
  assert.deepEqual(findings, []);
});

test("rejects Docker action references that are not pinned by digest", () => {
  const findings = scanWorkflowText(
    "steps:\n  - uses: docker://example/security-tool:latest",
    "workflow.yml"
  );
  assert.equal(findings.length, 1);
});
