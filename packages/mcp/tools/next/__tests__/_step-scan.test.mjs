/**
 * Scanning a plan for the step that comes next.
 *
 * `firstOpenStep` reads one file, `openCount` counts what stays open, and
 * `tickStep` flips one checkbox. The cases below are the shapes a real plan
 * writes: a wrapped line, a nested id, an id inside emphasis.
 *
 * Resolving a request to a plan and a step has its own file: `_step.test.mjs`.
 */

import { strict as assert } from "node:assert";
import { rmSync } from "node:fs";
import { test } from "node:test";

import { nextStep } from "../_step.js";
import { firstOpenStep, openCount, tickStep } from "../_step-scan.js";
import { PLAN, project } from "./_plans.fixture.mjs";

test("the first open step is the first one not ticked", () => {
  const found = firstOpenStep(PLAN);

  assert.equal(found.id, "WS1-T2");
  assert.equal(found.workstream, "WS1 First workstream");
  assert.match(found.step, /the open one that matters/u);
  assert.equal(openCount(PLAN), 3);
});

test("a wrapped step keeps its continuation lines", () => {
  const wrapped = "## WS1\n\n- [ ] WS1-T1 a step that wraps\n  onto a second line\n  and a third.\n- [ ] WS1-T2 next.\n";
  const found = firstOpenStep(wrapped);

  assert.match(found.step, /onto a second line and a third/u, "half a step is worse than none");
});

test("a step id wrapped in bold or emphasis still resolves and ticks", () => {
  // docs/plans/oss.md writes `- [ ] **WS1-T1 - Step 1 (high)**: …`, and the first
  // scanner only read an id that opened the line.
  for (const wrapper of ["**", "__", "_", "*"]) {
    const body = `# demo\n\nStatus: \`in-progress\`\n\n## WS1\n\n- [ ] ${wrapper}WS1-T1 - Step 1${wrapper}: do it.\n`;
    const root = project({ "_demo.md": body });

    assert.equal(nextStep(root, { want: "WS1-T1" }).id, "WS1-T1", `${wrapper}: it resolves`);

    const ticked = tickStep(body, "WS1-T1");

    assert.equal(ticked.ticked, true, `${wrapper}: it ticks`);
    assert.match(ticked.text, new RegExp(String.raw`- \[x\] ${wrapper.replaceAll("*", String.raw`\*`)}WS1-T1`, "u"), `${wrapper}: the marker survives`);

    rmSync(root, { recursive: true, force: true });
  }
});
