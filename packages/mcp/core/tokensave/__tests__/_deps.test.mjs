/**
 * @module test/tokensave/deps
 *
 * Contract for the direct manifest provider.
 */
import { strict as assert } from "node:assert";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { projectManifest } from "../_deps.js";

/** A scratch project with a package.json. */
function project(manifest) {
  const root = mkdtempSync(join(tmpdir(), "rule-mcp-deps-"));

  writeFileSync(join(root, "package.json"), JSON.stringify(manifest));

  return root;
}

test("projectManifest falls back to package.json without a graph", () => {
  const root = project({ name: "probe", dependencies: { react: "1.0.0" }, devDependencies: { typescript: "5.0.0" }, engines: { node: ">=20" } });

  try {
    const manifest = projectManifest(root, { probe: () => ({ available: false }) });

    assert.equal(manifest.name, "probe");
    assert.equal(manifest.dependencies.react, "1.0.0");
    assert.equal(manifest.devDependencies.typescript, "5.0.0");
    assert.equal(manifest.engines.node, ">=20");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("reads every manifest field without invoking a subprocess on indexed projects", (t) => {
  const expected = { name: "local", dependencies: { vue: "3.0.0" }, engines: { node: ">=22" } };
  const root = project(expected);
  t.after(() => rmSync(root, { force: true, recursive: true }));
  const manifest = projectManifest(root, {
    probe: () => ({ available: true }),
    client: () => assert.fail("manifest reads should not need TokenSave"),
  });
  assert.deepEqual(manifest, expected);
});
