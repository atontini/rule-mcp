/**
 * @module test/tokensave/probe-branches
 *
 * The platform-independent arms of `activeFromBranchMeta`: missing metadata,
 * metadata without a branches object, an empty branches map, and a populated
 * one. These branches are not reached by the existing suite because every
 * current fixture either omits `branch-meta.json` or gives it a single entry.
 */
import { strict as assert } from "node:assert";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { probeFilesystem, TOKENSAVE_DIR } from "../_probe.js";

/** Build a scratch project that looks like an indexed TokenSave project. */
function indexed(base, branches) {
  mkdirSync(join(base, TOKENSAVE_DIR));
  writeFileSync(join(base, TOKENSAVE_DIR, "tokensave.db"), "");
  writeFileSync(join(base, TOKENSAVE_DIR, "config.json"), JSON.stringify({ last_indexed_version: "7.17.3" }));
  if (branches !== undefined) {
    writeFileSync(join(base, TOKENSAVE_DIR, "branch-meta.json"), JSON.stringify({ branches }));
  }
  return base;
}

test("active branch is null without branch metadata", () => {
  const dir = indexed(mkdtempSync(join(tmpdir(), "rule-mcp-probe-branches-")));

  try {
    const probe = probeFilesystem(dir);

    assert.equal(probe.branch, null);
    assert.equal(probe.parentBranch, null);
    assert.equal(probe.available, true);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("active branch is null when branches is not an object", () => {
  const dir = indexed(mkdtempSync(join(tmpdir(), "rule-mcp-probe-branches-")), "not-an-object");

  try {
    const probe = probeFilesystem(dir);

    assert.equal(probe.branch, null);
    assert.equal(probe.parentBranch, null);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("active branch is null for an empty branches map", () => {
  const dir = indexed(mkdtempSync(join(tmpdir(), "rule-mcp-probe-branches-")), {});

  try {
    const probe = probeFilesystem(dir);

    assert.equal(probe.branch, null);
    assert.equal(probe.parentBranch, null);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("active branch picks the most recently synced branch", () => {
  const dir = indexed(mkdtempSync(join(tmpdir(), "rule-mcp-probe-branches-")), {
    stable: { parent: "main", last_synced_at: 1000 },
    main: { parent: null, last_synced_at: 2000 },
    stale: { parent: "main", last_synced_at: 500 },
  });

  try {
    const probe = probeFilesystem(dir);

    assert.equal(probe.branch, "main");
    assert.equal(probe.parentBranch, null);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
