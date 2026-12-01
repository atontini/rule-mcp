# 253: The coverage gate names its files and remediation is a pin, not a lower floor

- **Date**: 2026-12-01
- **Status**: accepted
- **Tags**: ci, coverage, dependencies, release
- **Author**: Emiliano Pisu <emiliano.pisu@webidoo.com>

## Context

main sat red for four days. The branch gate measured 91.88% on ubuntu against a 92% floor while the same suite measured 92.02% on macOS, and the job printed only a text-summary, so nobody could name the files that fell. Pages waits for a green ci, so the docs site published nothing after 2026-11-27. Once the gate went green, a fresh advisory turned the dependency audit red on glob 14.0.4 and cross-spawn 7.0.6.

## Decision

The coverage step reports twice: text-summary and text, so a red gate names the files it counted. The floor stays at 92% and the gap is closed with tests. Three of the missing arms were never Linux-reachable (the .cursorrules guard, the array branch of parsePolicyDocument, the catch of callToolSync, the kept-instructions arm of uninstallOpencode); the rest were modules with no test at all (core/scaffold/_parser.js, cli/setup/_task-features.js, core/history/_verify.js). Dependency advisories are answered with an override pin in pnpm-workspace.yaml, and a patched release younger than the three-day cooldown gets one line in minimumReleaseAgeExclude with the reason and the date.

## Consequences

Positive: a red gate is now actionable from its own log, main is green on all 13 jobs, pages publishes from the commit that turned it green, and the audit gate reads a resolved tree with no advisory. Negative: the per-file table grows the coverage log by around 800 lines per run, and every cooldown exclusion is debt that must be removed once the date passes.

## What would end this

The per-file table proves too noisy to read and a JSON artifact replaces it, or the audit gate learns to accept a documented cooldown window so the exclusion list can go.

## Alternatives Considered

1. Lower BRANCH_FLOOR to 91 to unblock pages: refused, the ratchet only rises until it reaches 95%.
1. Measure coverage on macOS only: hides the Linux arms instead of covering them, and both other platforms keep running the suite.
1. Cover the darwin and win32 arms by injecting a platform into _service-status.js: deferred, no test needed it once the untested modules were covered.
