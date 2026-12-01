/**
 * The rewrite invariant and its rollback.
 *
 * `verifyNormalization` compares the tree before and after a rewrite, and
 * `rollback` puts the branch back when the comparison fails. Neither had a
 * test, so the guard that skips the rollback on a missing sha was never
 * exercised.
 */
import { strict as assert } from "node:assert";
import { test } from "node:test";

import { rollback, verifyNormalization } from "../_verify.js";
import { commit, makeRepo, remove, run } from "../../git/__tests__/_fixture.mjs";

test("an unchanged tree verifies, and the report names both trees", () => {
  const root = makeRepo();

  run(root, "checkout", "-q", "-b", "feat/x");
  commit(root, "a.txt", "a\n", "feat(x): the commit");
  run(root, "rebase", "-q", "main");

  const beforeTree = run(root, "rev-parse", "HEAD^{tree}");
  const report = verifyNormalization(root, { beforeTree });

  assert.equal(report.treeUnchanged, true, "a normalizing rebase leaves the tree alone");
  assert.equal(report.afterTree, beforeTree);
  assert.equal(report.violations, 0, "the commit follows type(scope)");
  assert.equal(report.merges, 0, "a linear history has no merge commit");
  remove(root);
});

test("a branch with no base to compare against reports no merges", () => {
  // `trunk` matches none of the conventional trunks and there is no origin, so
  // the range cannot be built. The answer is zero merges, not a crash.
  const root = makeRepo({ branch: "trunk" });
  const beforeTree = run(root, "rev-parse", "HEAD^{tree}");

  const report = verifyNormalization(root, { beforeTree });

  assert.equal(report.merges, 0, "no range means no merge commits");
  assert.equal(report.treeUnchanged, true);
  remove(root);
});

test("rollback without a recorded sha does nothing", () => {
  const root = makeRepo();
  const head = run(root, "rev-parse", "HEAD");

  // No original sha means no reset target, and guessing one would move the
  // branch the caller asked to keep.
  assert.equal(rollback(root, ""), undefined);
  assert.equal(run(root, "rev-parse", "HEAD"), head, "HEAD did not move");
  remove(root);
});

test("rollback returns the branch to the recorded sha", () => {
  const root = makeRepo();
  const original = run(root, "rev-parse", "HEAD");

  commit(root, "b.txt", "b\n", "feat(y): a commit the caller wants gone");

  rollback(root, original);

  assert.equal(run(root, "rev-parse", "HEAD"), original, "the branch is back where it was");
  remove(root);
});
