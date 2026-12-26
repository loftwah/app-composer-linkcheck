# Develop Link Check

Use Node 26.13.1 (LTS; Node 22, 24 and 26 are supported) with pnpm 12.21.0 and `pnpm install --frozen-lockfile`. TypeScript 6.0.3 (7.x held: no compiler API, which this app's source gate uses), cf 1.1.0 with its Wrangler 4.173.1 bundler, Prettier 3.10.1, Effect 4.1.4, htmlparser2 12.0.0, image-size 2.1.0 and @cloudflare/workers-types 5.20261115.1 are pinned.  No Bun or GitHub Actions are required.

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Generate local identity, check/emit source, then start `cf dev` on port 4330. |
| `pnpm source:write` | Generate local identity, strictly check Worker/browser source and regenerate committed readable distributions. |
| `pnpm check:types` | Generate identity, check separate Worker/DOM programs and reject stale generated output. |
| `pnpm lint` | TypeScript unused-local/parameter checks over maintained Worker/browser code; this scoped semantic lint is not an ESLint claim. |
| `pnpm format:check` / `pnpm format` | Check/format the explicit maintained-source and gate list in `scripts/format-source.mjs`. |
| `pnpm test` | Fictional bounded-fetch, metadata, report/history, UI-data-contract and release-source regressions. |
| `pnpm test:effect` | Batch runner, timeout/cancellation and recorded-trace regressions with scripted providers. |
| `pnpm generate-types` | Refresh the local binding types from `cloudflare.config.ts`. |
| `pnpm build` | Check source, build with cf, match the generated target and assets to the source, then dry-run the prebuilt upload without provisioning. |
| `pnpm check` | Types, generated parity, semantic lint, formatting and tests. |
| `pnpm deploy` | Exact clean pushed main, check/build, final source/identity/config recheck, upload and live verification. |

`src/browser/app.ts` owns inspection/cancellation, report rendering, previews, findings filters, export and copy fallback. `report-format.ts` owns the 64 KiB portable export. `navigation-draft.ts` owns bounded tab-history drafts and report recovery; it never stores HTML or reruns an inspection. `inspection-report.ts` checks the data shapes used by the renderer and its image/link controls. Large valid reports still render/export when the smaller history quota refuses retention; raw relative canonical values remain observed text. `src/publisher.mts` emits its implementation and declaration together, so an unchecked implementation cannot silently drift from its declaration.

`src/batch.ts` owns the bounded multi-page release check: request Schema, reviewed-scope and duplicate admission before any fetch, the `Inspector`/`ReviewedScope` services and their live Layers, per-attempt timeout and interruptible reads, the one-retry transport rule, typed per-page outcomes and the HTTP mapping. Import its schema helpers by name from `effect/Schema`; the namespace form defeats tree-shaking and roughly doubles the Worker bundle. `src/worker.ts` only reads the bounded body, applies the existing rate-limit binding and calls `batchHttp`. `scripts/effect-demo-fixtures.mjs` executes five scripted scenarios and writes `docs/effect/run-trace.json`; `tests/effect-demo.test.mjs` fails if the committed trace no longer matches the runner.

`scripts/source-map.json` maps every emitted output. Edit typed source, run `pnpm source:write`, and commit reviewed source and readable outputs together. Checks compile in memory without changing those committed outputs. The former `node scripts/browser-assets.mjs --check|--write` command remains a compatibility entry into this same complete source gate. Worker globals and DOM globals stay in separate compiler programs.

`src/build.ts` is intentionally ignored, generated from actual Git HEAD, imported by the Worker and checked by normal commands. Deployment validates all tracked source before executing its identity generator, then also checks this generated module's exact expected bytes before upload. The release guard rechecks main/HEAD/origin-main, origin URL, clean status, config and actual tracked bytes/types, including assume-unchanged/skip-worktree edits. Mutation/ref movement and a changed ignored identity module cannot reach provider upload in the fictional regression fixtures.

Exceptions are explicit: small Node build/test tools remain JavaScript, the empty `public/navigation.js` compatibility entry has no application logic, and shared launcher/sharing/performance assets plus licensed web-vitals retain their independent copied-source/provenance boundaries. Public markup/CSS and backend network/host/rate-limit contracts stay app-owned. There is no runtime Composer dependency or automatic upstream update.

Browser fixtures use fictional reports and local app renderers, with no external inspection replay. A type pass, source fixture, public screenshot or dry-run build does not establish deployed-source, physical-device, platform-unfurl or indexing acceptance. Release and Composer source-pin changes are separate work.

## Release and recovery

Use `pnpm run deploy` from reviewed, pushed main. The guard uploads the same output checked during the build. It leaves the two usage secrets in place. Use the existing authorised Cloudflare account and token or cf sign-in. Wrangler sign-in is separate. The only deployment target is `composer-linkcheck` on `share.loftwah.com`. Use `pnpm dev` for local preview. Remote preview URLs are disabled.

Before release, record the active version with `pnpm cf workers deployments list --worker composer-linkcheck`. For an authorised recovery, check the previous version and its source SHA. Preview the traffic change with `pnpm cf workers deployments create --worker composer-linkcheck --strategy percentage --versions '[{"version_id":"REVIEWED_UUID","percentage":100}]' --dry-run` after substituting the reviewed UUID. Only remove the dry-run flag for an approved rollback. Keep provider checks enabled. Verify `/build.json`, the sharing image and a public inspection again.
