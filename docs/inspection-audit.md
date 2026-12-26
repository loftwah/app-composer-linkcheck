# Inspection maintenance audit

15 December 2026 · [Link Check #66](https://github.com/loftwah/app-composer-linkcheck/issues/66) · [Composer #2287](https://github.com/loftwah/app-composer/issues/2287)

At 87cbf20e246ea9733f15eb2b19bee2c08287f0c7 the active Worker and main matched. The browser exports untrusted observations for a human to pass to an agent (`src/browser/app.ts`, agentText). No repository model runner, provider settings, CLAUDE.md, MCP server, reviewer loop, booster, token budget or unattended approval hook was present. Model A/B and provider token or cost accounting are **N/A**. Claude Code was unavailable on this host. No Claude audit commands ran.

- **KEEP** the public example, privacy boundaries, Composer design guidance and release route in AGENTS.md lines 5–11 at that revision. The Woodhouse design skill lines 8–16 routes UI work through visual checks. It requires no specialist reviewer for HTTP diagnosis.
- **KEEP** manual redirects, the three-hop limit, byte caps, transient retry policy and 12-second inspection budget in src/inspection.ts lines 20–139. The destination can change at each hop. Dual-family DNS checks, public transport and credential isolation in src/public-network.ts protect each request. Repeating those checks serves a different purpose from downloading the same image twice. tests/fetch.test.mjs checks reuse of verified images.
- **KEEP** the checks, build, upload and live proof in scripts/deploy.mjs lines 106–145. The repeated source check also validates the independent build path. **REMOVE** nothing from release verification.
- **RETUNE** local diagnostics. Run `pnpm test:inspection` once for redirect validation, conflicting or missing head metadata and private DNS refusal before connection. Existing individual commands remain available.

## Measurement

Node 26.13.1, local fixtures only, same checkout. A ran `node --experimental-strip-types --test` separately on tests/fetch.test.mjs, tests/metadata.test.mjs and tests/public-network.test.mjs. B passed the three paths together. The runner measured wall time around the Node processes, excluding package manager startup. Order was A B B A A B.

| Run | Node invocations per trial | Seconds | Passed per trial |
| --- | ---: | --- | ---: |
| A | 3 | 0.799, 0.766, 0.742 | 24/24 |
| B | 1 | 0.316, 0.302, 0.300 | 24/24 |

No failures, runner retries, owner interventions or paid requests. These timings measure local test execution only. To roll back the shortcut, remove the test:inspection script and its AGENTS.md reference. The fixtures and release gates are unchanged.
