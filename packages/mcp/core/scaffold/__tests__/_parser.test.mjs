/**
 * Scaffold-section parsing, every arm it can answer with.
 *
 * Both extractors are hand-written string walks that a skill tool calls with
 * whatever a SKILL.md holds, so each exit is a real answer: the block, the
 * "no section" sentence, the "no file" error and the "no code block" error.
 * Nothing here was tested before, which is why four arms sat unloaded.
 */
import { strict as assert } from "node:assert";
import { test } from "node:test";

import { extractScaffoldSection, extractSingleScaffoldFile } from "../_parser.js";

const BOX = ["## Project Scaffolding", "", "### `a.txt`", "```", "hello", "```", "", "## Guardrails", "", "tail"].join("\n");

test("the scaffold section stops at the guardrails heading", () => {
  const section = extractScaffoldSection(BOX);

  assert.match(section, /### `a\.txt`/u);
  assert.doesNotMatch(section, /tail/u, "the guardrails section is not part of the block");
});

test("a body with no scaffold section says so instead of returning nothing", () => {
  assert.match(extractScaffoldSection("# A skill\n\nno block here"), /not found/u);
});

test("a section with no guardrails heading runs to the end of the body", () => {
  assert.match(extractScaffoldSection("## Project Scaffolding\n\n### `a.txt`"), /a\.txt/u);
});

test("a fenced file comes back as its content only", () => {
  const result = extractSingleScaffoldFile(BOX, "a.txt");

  assert.equal(result.isError, undefined);
  assert.equal(result.content[0].text, "hello");
});

test("every header depth names the same file, and a bare heading works too", () => {
  for (const heading of ["### `a.txt`", "### a.txt", "#### `a.txt`", "#### a.txt"]) {
    const section = `${heading}\n\`\`\`\nbody\n\`\`\``;

    assert.equal(extractSingleScaffoldFile(section, "a.txt").content[0].text, "body", heading);
  }
});

test("a file the section does not carry is an error that lists the known ones", () => {
  const result = extractSingleScaffoldFile(BOX, "b.txt");

  assert.equal(result.isError, true);
  assert.match(result.content[0].text, /not found/u);
});

test("a header with no fence under it is an error, not an empty file", () => {
  const result = extractSingleScaffoldFile("### a.txt\nprose, no block", "a.txt");

  assert.equal(result.isError, true);
  assert.match(result.content[0].text, /No code block/u);
});
