// MIT. Deliberate formatting scope: checked browser/publisher source and local gates.
import { check, format, resolveConfig } from "prettier";
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../", import.meta.url));
const files = [
  "src/publisher.mts",
  ...readdirSync(resolve(root, "src/browser"), { recursive: true })
    .filter((file) => /\.(ts|mts)$/.test(file))
    .map((file) => "src/browser/" + file),
  "src/batch.ts",
  "src/public-network.ts",
  "src/target.ts",
  "tests/public-network.test.mjs",
  "tests/public-worker-runtime.test.mjs",
  "scripts/deploy.mjs",
  "scripts/verify-output.mjs",
  "cloudflare.config.ts",
  "wrangler.config.ts",
  "tests/self-inspection.test.mjs",
  "scripts/effect-demo-fixtures.mjs",
  "tests/batch.test.mjs",
  "tests/effect-runtime.test.mjs",
  "tests/effect-demo.test.mjs",
  "scripts/browser-assets.mjs",
  "tests/deploy-source.test.mjs",
  "tests/render-report.test.mjs",
  "scripts/build-source.mjs",
  "scripts/format-source.mjs",
  "scripts/source-map.json",
  "tsconfig.json",
  "tsconfig.publisher.json",
  "tsconfig.browser.json",
  "tsconfig.public.json",
  "package.json",
  // The reviewed release-timing/v1 copies stay byte-identical to the canonical
  // contract, so .prettierignore keeps them out of this explicit list:
  //   scripts/lib/release-timing.mjs
  //   scripts/release-watchdog.mjs
  //   tests/release-timing.test.mjs
];
let failed = false;
for (const file of files) {
  const path = resolve(root, file),
    source = readFileSync(path, "utf8"),
    options = { ...(await resolveConfig(path)), filepath: path };
  if (process.argv[2] === "--write")
    writeFileSync(path, await format(source, options));
  else if (!(await check(source, options))) {
    console.error("Format: " + file);
    failed = true;
  }
}
if (failed) process.exitCode = 1;
