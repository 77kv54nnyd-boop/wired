"use strict";

const fs = require("node:fs");
const path = require("node:path");

function scanWorkflowText(content, file) {
  const findings = [];
  const lines = content.split(/\r?\n/);

  for (let index = 0; index < lines.length; index++) {
    const match = lines[index].match(/^\s*(?:-\s*)?uses:\s*([^\s#]+)/);
    if (!match) continue;

    const reference = match[1];
    if (reference.startsWith("./")) continue;

    const separator = reference.lastIndexOf("@");
    const revision = separator === -1 ? "" : reference.slice(separator + 1);
    if (!/^[a-f0-9]{40}$/.test(revision)) {
      findings.push({
        file,
        line: index + 1,
        reference
      });
    }
  }

  return findings;
}

function scanWorkflowFiles(root = process.cwd()) {
  const directory = path.join(root, ".github", "workflows");
  const files = fs.readdirSync(directory)
    .filter(file => /\.ya?ml$/i.test(file))
    .sort();

  if (files.length === 0) {
    throw new Error("No GitHub Actions workflow files were found.");
  }

  const findings = files.flatMap(file =>
    scanWorkflowText(
      fs.readFileSync(path.join(directory, file), "utf8"),
      path.posix.join(".github", "workflows", file)
    )
  );

  return { filesScanned: files.length, findings };
}

if (require.main === module) {
  const result = scanWorkflowFiles();
  if (result.findings.length > 0) {
    for (const finding of result.findings) {
      process.stderr.write(
        `${finding.file}:${finding.line}: action reference is not pinned to a full 40-character commit SHA: ${finding.reference}\n`
      );
    }
    process.stderr.write(
      `GitHub Actions pin audit failed: ${result.findings.length} unpinned reference(s).\n`
    );
    process.exitCode = 1;
  } else {
    process.stdout.write(
      `GitHub Actions pin audit passed: ${result.filesScanned} workflow file(s); all external actions use full commit SHAs.\n`
    );
  }
}

module.exports = { scanWorkflowText, scanWorkflowFiles };
