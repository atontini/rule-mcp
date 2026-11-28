/**
 * A project whose plans are the ones a test writes.
 *
 * Two test files read this fixture: the resolver tests in `_step.test.mjs` and
 * the item-scanner tests in `_step-scan.test.mjs`. A plan shape is described
 * here once, so a change to the shape cannot make one file agree and the other
 * disagree.
 */

import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

/**
 * A project root whose `docs/plans` holds the given files.
 *
 * @param {Record<string, string>} plans - file name to body, under `docs/plans`
 * @returns {string} the project root the caller must remove
 */
export function project(plans) {
  const root = mkdtempSync(join(tmpdir(), "rule-mcp-next-"));

  mkdirSync(join(root, "docs/plans"), { recursive: true });
  writeFileSync(join(root, "docs/plans/plan-of-plans.md"), "# plan-of-plans\n\nStatus: `in-progress`\n");

  for (const [name, body] of Object.entries(plans)) {
    writeFileSync(join(root, "docs/plans", name), body);
  }

  return root;
}

/** The plan every resolution test names: two workstreams, one closed step. */
export const PLAN = `# demo plan

Status: \`in-progress\`

## WS1 First workstream

- [x] WS1-T1 done already.
- [ ] WS1-T2 the open one that matters.
- [ ] WS1-T3 after it.

## WS2 Second workstream

- [ ] WS2-T1 a later step.
`;
