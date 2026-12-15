// Compare the prebuilt upload with both reviewed configuration files.
import assert from "node:assert/strict";
import { readFileSync, readdirSync, lstatSync } from "node:fs";
import { join } from "node:path";
import config from "../cloudflare.config.ts";
import bundler from "../wrangler.config.ts";

const directory = ".cloudflare/output/v1";
const generated = join(directory, "workers/default");
const json = (path) => JSON.parse(readFileSync(path, "utf8"));
const header = json(join(directory, "config.json"));
assert.equal(header.settings.accountId, config.accountId);
if (process.env.CLOUDFLARE_ACCOUNT_ID)
  assert.equal(process.env.CLOUDFLARE_ACCOUNT_ID, config.accountId);
assert.equal(header.buildContext.isPreview, false);
assert.equal(bundler.assetsDirectory, "public");
const { entrypoint, ...target } = config.worker;
assert.equal(entrypoint, "src/worker.ts");
const { manifest, ...worker } = json(join(generated, "worker.config.json"));
assert.deepEqual(worker, target);
assert.equal(manifest.mainModule, "worker.js");
const assets = join(generated, "assets");
const files = (root) => readdirSync(root, { recursive: true }).sort();
const source = files(bundler.assetsDirectory);
assert.deepEqual(files(assets), source);
for (const path of source) {
  const original = join(bundler.assetsDirectory, path);
  const uploaded = join(assets, path);
  if (lstatSync(original).isDirectory()) {
    assert(lstatSync(uploaded).isDirectory());
    continue;
  }
  assert(lstatSync(original).isFile() && lstatSync(uploaded).isFile());
  assert(readFileSync(original).equals(readFileSync(uploaded)), path);
}
