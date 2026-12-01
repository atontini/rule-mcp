/**
 * The features task: what the wizard's feature answers turn into.
 *
 * `featuresTask` accepts either the wizard's `{ id, level }` objects or the
 * `--feature id=level` strings, and it reports the env lines it wrote. Three
 * answers exist and none of them was tested: switches only, switches plus an
 * ADR policy, and nothing at all.
 */
import { strict as assert } from "node:assert";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

const home = mkdtempSync(join(tmpdir(), "rule-mcp-task-features-"));
const originalHome = process.env.RULE_MCP_HOME;

process.env.RULE_MCP_HOME = home;

const { featuresTask } = await import("../_task-features.js");
const { POLICY_ENV } = await import("../../../core/adr-policy/_words.data.js");

test.after(() => {
  if (originalHome === undefined) {
    delete process.env.RULE_MCP_HOME;
  } else {
    process.env.RULE_MCP_HOME = originalHome;
  }

  rmSync(home, { recursive: true, force: true });
});

test("no answer keeps the defaults and says unchanged", () => {
  const task = featuresTask({});
  const result = task.run({ dryRun: true });

  assert.equal(task.detail, "defaults kept");
  assert.equal(result.summary, "unchanged");
  assert.deepEqual(result.lines, []);
});

test("object answers become one env line each", () => {
  const task = featuresTask({ features: [{ id: "tokensave", level: "on" }] });
  const result = task.run({ dryRun: true });

  assert.equal(task.detail, "env.json");
  assert.deepEqual(result.lines, ["tokensave=on"]);
  assert.equal(result.summary, "1 switch(es)");
});

test("flag strings are parsed the same way objects are", () => {
  const result = featuresTask({ features: ["tokensave=on"] }).run({ dryRun: true });

  assert.deepEqual(result.lines, ["tokensave=on"]);
});

test("an ADR policy is written beside the switches and announced", () => {
  const result = featuresTask({ adrPolicy: "full" }).run({ dryRun: true });

  assert.deepEqual(result.lines, [`${POLICY_ENV}=full`]);
  assert.equal(featuresTask({ adrPolicy: "full" }).detail, "env.json");
});
