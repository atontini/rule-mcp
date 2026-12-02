import { strict as assert } from "node:assert";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { probeTokensave, TOKENSAVE_DIR } from "../_probe.js";

test("uses the active branch reported by the public status tool", async (t) => {
  const root = mkdtempSync(join(tmpdir(), "rule-mcp-probe-branches-"));
  t.after(() => rmSync(root, { force: true, recursive: true }));
  mkdirSync(join(root, TOKENSAVE_DIR));
  writeFileSync(
    join(root, TOKENSAVE_DIR, "branch-meta.json"),
    JSON.stringify({
      branches: { other: { last_synced_at: 3000 }, main: { last_synced_at: 1000 } },
    }),
  );
  const probe = await probeTokensave(root, { status: async () => ({ active_branch: "main", version: "8.0.0" }) });
  assert.equal(probe.available, true);
  assert.equal(probe.branch, "main");
});
