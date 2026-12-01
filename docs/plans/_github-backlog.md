# GitHub backlog: a green main, three external PRs and the TokenSave hardening issue

Status: `in-progress`
Owner: rule-mcp
Created: 2026-11-27
Reference: [`docs/plans/plan-of-plans.md`](./plan-of-plans.md)

## Context

The repository is red on `main` at `6338601f`, the three open pull requests from outside contributors have never run a workflow, and issue #20 reports ten findings in the TokenSave adapter that are only partly reproducible. This plan orders the repair so that nothing lands on a branch whose gates are already failing.

What the audit of 2026-11-27 found, in the words of the evidence:

- `main` fails three CI jobs: "Version sync", "Next semantic version from the commits" and the coverage gate. One root cause, `server.json` lost its `packages` array in `3b95e07a`, and two readers still map over it.
- `pnpm test:all` also fails locally on `packages/mcp/tools/next/__tests__/_step.test.mjs` (175 lines against a 150-line cap). CI hides it: the only job that runs the whole suite skips that check under coverage.
- The last green CI run on `main` is `90d1ce67` (2026-11-24T17:13Z). `pages.yml` waits for `ci` success, so the docs site has published nothing since.
- Pull requests #17, #18 and #19 come from forks. Every `ci` run on them ends `action_required`: the workflows wait for a maintainer approval nobody gave. All three merge cleanly, and the file sets they touch are disjoint from the 43 commits `main` gained since #17 branched.
- Issue #20's highest-severity finding, a silent successful write on a tool error, does not reproduce on TokenSave 7.17.3: a tool error exits 1 and the adapter falls back. The narrower gap it points at is real: a success path that treats an envelope with no text item as `ok: true, value: null`.

## Dependency graph

Depends on: nothing. This plan repairs gates before it opens work, so it can start on `main` as it stands.

Feeds: ADRs for the registry decision and the TokenSave envelope contract; `docs/04-install.md` takes the Windows executable note; `CONTRIBUTING.md` takes the fork-approval rule; `.github/workflows/ci.yml` takes the release dry run.

Shared files: `server.json`, `scripts/build/version/_commands.mjs`, `packages/mcp/core/tokensave/`, `.github/workflows/ci.yml`, `.github/workflows/release.yml`, `CONTRIBUTING.md`.

```text
WS0 green main (blocking)
   |
   +--> WS1 land PR 17, 18, 19
   +--> WS2 fork CI and the Windows story
   +--> WS3 dependabot batches
   |
   v
WS4 TokenSave hardening --> WS5 close the loop
```

## WS0 A green main before anything else

- [x] WS0-T1 Decide the `server.json` registry contract and write it down: the registry entry names an npm package that does not exist, so either the project publishes one or the entry stops describing one. Whichever way, the two readers (`scripts/build/version/_commands.mjs:37`) and the two assertions (`scripts/__tests__/docs/rename.test.mjs:77`, `scripts/__tests__/docs/version-sync.test.mjs:72`) must agree with the file on disk, and `node scripts/build/version/index.mjs --check` must exit 0.
- [x] WS0-T2 Split `packages/mcp/tools/next/__tests__/_step.test.mjs` (175 lines) into two files. The ratchet grandfathers pre-existing offenders only, so a new entry is not the fix.
- [x] WS0-T3 Re-measure branch coverage once the two failing tests pass. 91.87% (12733/13859) against a 92% floor is 18 branches; name the files that fell rather than lowering the floor. MEASURED 2026-11-27 with `pnpm test:coverage`, the exact CI step: **92.02% (12801/13911)**, exit 0, suite green (3327 pass, 0 fail, 4 skipped). No file to name, because the floor is global and it holds. The margin is **2.88 branches**, so the next test that deletes a covered branch breaks the gate. The target stays 95% (`BRANCH_TARGET`).
- [x] WS0-T4 Confirm `pages.yml` publishes again after WS0-T1..T3, so the site stops being stale. DONE 2026-12-01: `ci` run [46619209310](https://github.com/pixu1980/rule-mcp/actions/runs/46619209310) is green on `e171d756` (all 13 jobs), so `pages.yml` stopped skipping: run [46619645416](https://github.com/pixu1980/rule-mcp/actions/runs/46619645416) built and deployed, deployment `github-pages` carries `e171d756` at 09:46:33Z, and https://pixu1980.github.io/rule-mcp/ answers 200. The site is no longer stale.

## WS1 Land the three external pull requests

WS1-T1 is blocked, and it is the kind of block a timer does not clear. The review comment went up on 2026-11-27 (issuecomment-7221439279) and asked one question: move the backslash rewrite behind `process.platform === "win32"`, or keep it content-driven. The author answers on their own schedule, so this step waits days, not minutes, and the rest of WS1 does not wait with it: #18 and #19 have their own authors and their own findings, and WS0 is entirely inside this repository.

- [ ] WS1-T1 Approve the workflow run for #17 and merge it. The bug reproduces on `main`: `node bin/rule-mcp.js serve guard prompt-submit` answers "too many arguments for 'serve'", and a project install writes exactly that line. The forward-slash quoting for Windows paths is the second half and stays as reviewed. BLOCKED 2026-11-27: waiting on the author's answer to the platform-guard question; merge when it lands, not before.
- [ ] WS1-T2 Approve and merge #18. Its version claims match the Angular changelog: `OnPush` default and `@Service` and the Signal Forms public API all land in 22.0.0 (2026-06-03), zoneless by default in 21.0.0. One correction before merge: on v22+ the explicit opt-out is `ChangeDetectionStrategy.Eager`, and `Default` became its alias in a later patch, so the skill should name `Eager`.
- [ ] WS1-T3 Approve #19, and fix two things in it first. `skills/rule-styleguide-a11y/references/guide-framework-mapping.md` keeps an orphan table header and two rows of the section the PR replaced. `a11y-role-button-focusable` accepts `tabindex="-1"` as reachable, and `a11y-button-name` flags a button named only by an `<svg><title>`, which is a name in the accessibility tree.
- [ ] WS1-T4 Add a corpus pair for each of the two rule gaps, so the accuracy fixture fails before the fix.

## WS2 Fork CI and the Windows story

- [ ] WS2-T1 Give a fork pull request a check that runs without a maintainer click, or state in `CONTRIBUTING.md` that the first run needs approval and who gives it. Today the answer is neither, and three PRs sat unverified for two days.
- [ ] WS2-T2 Make the Windows limits the contributor hit a known issue, not a discovery: `pnpm test:all` passes every test file on one command line and overruns the Windows limit, and `--shard=i/8` takes over 40 minutes on `_serve-sse-config.test.mjs`.
- [ ] WS2-T3 Fix the installer tests that isolate with `HOME` only. `os.homedir()` reads `USERPROFILE` on Windows, so those tests write into the real home of whoever runs them.

## WS3 Dependabot

- [x] WS3-T1 Merge #12, #13, #15 and #16 on green CI. Each keeps the 40-hex pin with its version comment, so `action-pins` still passes. DONE 2026-11-27: #12 `929041b6` (pnpm/action-setup 6.1.1), #16 `14b19bff` (scorecard-action 2.5.0), #13 `e022a077` (deploy-pages 5.0.1), #15 `3e17f4c6` (zizmor-action 0.8.1), all by rebase. The run on `3e17f4c6` proves the bumps: `test` on ubuntu, macOS and Windows all pass, and `Workflow audit` runs zizmor 0.8.1 clean; the only failures are the three WS0 ones, unchanged in name. #13 and #15 needed the `workflow` token scope on the merge endpoint.
- [ ] WS3-T2 Merge #14 only after a dry run of `release.yml`: `download-artifact` moves four majors, to ESM, with digest mismatches failing the run and no automatic unzip. No pull request can exercise that file, because it runs on a tag.
- [ ] WS3-T3 Decide the successor question `pnpm/action-setup` v6 raises in its own release notes: the action now points users at `pnpm/setup`. Record the answer with the version, not after a break.

## WS4 TokenSave hardening, from issue #20

- [ ] WS4-T1 Make the envelope honest. `parseToolEnvelope` returns `null` for any envelope without a text item and `callTool` reports that as `ok: true`, so `applyEdit` can answer `source: "tokensave"` for a write that never happened. Treat an absent text item and an `isError` envelope as unavailable, and let the filesystem fallback do the write.
- [ ] WS4-T2 Replace `findTokensave`'s `execFileSync("command", …, { shell: "/bin/sh" })` with a platform-independent lookup, and resolve the `.cmd` shim the same way for every `callTool` call. The current probe reports "not installed" on a Windows box where `tokensave` is on `PATH`.
- [ ] WS4-T3 Drop the TokenSave `config` path in `_deps.js` instead of optimising it. `readManifest` already reads the same `package.json` in one call, so four subprocess spawns buy nothing over one `readFileSync`.
- [ ] WS4-T4 Move the blocking calls off the MCP handler paths only. `callToolSync` and the 120-second `syncIndex` block the event loop, and every tool call answers on that loop; the CLI paths that are synchronous today can stay synchronous.
- [ ] WS4-T5 Replace `SUPPORTED_MAJOR = 7` with capability detection, and read the active branch from authoritative metadata instead of the newest `last_synced_at`.
- [ ] WS4-T6 Add one end-to-end job against a pinned TokenSave release. Gate it on the cost decision: it is the only item here that needs a network install in CI.

## WS5 Close the loop

- [ ] WS5-T1 Record the two decisions this plan forces as ADRs: the `server.json` registry contract (WS0-T1) and the TokenSave envelope contract (WS4-T1).
- [ ] WS5-T2 Add a local command that runs every CI job, so a red `main` is visible before the push rather than after it.
- [ ] WS5-T3 Refresh the CHANGELOG and the version once `main` is green and the three PRs are in.

## Acceptance

`main` and `pnpm test:all` are both green on the same commit, the docs site publishes from it, and a fork pull request shows a completed check instead of `action_required`. #17, #18 and #19 are merged with the corrections above. The remaining TokenSave items are either merged or refused in an ADR with the reason recorded.
