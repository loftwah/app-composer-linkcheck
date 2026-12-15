import assert from "node:assert/strict";
import test from "node:test";
import { imageRecheck } from "../public/inspection-report.js";
import {
  agentReview,
  reportJSON,
  reportMarkdown,
} from "../public/report-format.js";

const url = "https://share.loftwah.com/brand/example.jpg";
const next = "https://share.loftwah.com/brand/replacement.jpg";
const first = "a".repeat(64);
const second = "b".repeat(64);
function inspection(image = {}) {
  return {
    contract: 1,
    kind: "page-inspection",
    url: "https://share.loftwah.com/",
    requestedUrl: "https://share.loftwah.com/index.html",
    checkedAt: "2026-12-15T00:00:01.000Z",
    title: "Example",
    sourceSha: "c".repeat(40),
    tags: { "twitter:image": [url] },
    findings: [],
    images: ["Open Graph", "X / Twitter"].map((kind) => ({
      kind,
      declared: url,
      url,
      status: "verified",
      sha256: first,
      ...image,
    })),
  };
}

test("recheck distinguishes URL changes from byte changes", () => {
  for (const [patch, sameUrl, sameBytes, result] of [
    [{ sha256: first.toUpperCase() }, true, true, /Same image URL and bytes/],
    [{ url: next }, false, true, /identical bytes/],
    [{ sha256: second }, true, false, /versioned image URL/],
    [{ url: next, sha256: second }, false, false, /URL and bytes changed/],
  ]) {
    const changes = imageRecheck(inspection(), inspection(patch));
    for (const image of changes.images) {
      assert.equal(image.sameUrl, sameUrl);
      assert.equal(image.sameBytes, sameBytes);
      assert.match(image.result, result);
    }
  }
});

test("unverified images, unsafe addresses and missing digests do not imply a match", () => {
  for (const patch of [
    { status: "failed" },
    { url: url + "?token=secret" },
    { sha256: "missing" },
  ]) {
    const changes = imageRecheck(inspection(), inspection(patch));
    assert.match(changes.images[0].result, /need a verified/);
    assert.doesNotMatch(JSON.stringify(changes), /secret/);
  }
  const failed = imageRecheck(inspection({ status: "failed" }), inspection());
  assert.equal(failed.images[0].previousSha256, undefined);
  assert.equal(failed.images[0].sameBytes, null);
});

test("the original request identifies the page and reports follow-up redirects separately", () => {
  const before = inspection();
  assert.equal(
    imageRecheck(before, { ...inspection(), requestedUrl: before.url }),
    undefined,
  );
  assert.equal(
    imageRecheck({ ...before, checkedAt: "invalid" }, inspection()),
    undefined,
  );
  const report = {
    ...inspection({ declared: next }),
    url: "https://share.loftwah.com/next",
    tags: {},
  };
  const changes = imageRecheck(before, report);
  assert.equal(changes.finalPageChanged, true);
  assert.equal(changes.images[0].declaredChanged, true);
  assert.match(changes.images[0].result, /resolves to the same address/);
  assert.match(changes.images[1].result, /Open Graph fallback/);
  assert.doesNotMatch(changes.images[0].result, /fallback/);
});

test("portable evidence includes public fingerprints, excludes previous metadata and requires review opt-in", () => {
  const before = { ...inspection(), title: "Previous observation only" };
  const after = {
    ...inspection({ sha256: second }),
    extra: "x".repeat(80000),
    imageRecheck: { forged: true },
  };
  const changes = imageRecheck(before, after);
  const json = reportJSON(after, "", "", changes);
  assert.ok(Buffer.byteLength(json) <= 65536);
  assert.deepEqual(JSON.parse(json).imageRecheck, changes);
  assert.equal(JSON.parse(reportJSON(after)).imageRecheck, undefined);
  assert.doesNotMatch(json, /Previous observation|forged/);
  assert.match(reportMarkdown(after, "", "", changes), new RegExp(first));
  assert.doesNotMatch(
    agentReview(after, false, "", "", changes),
    new RegExp(first),
  );
  assert.match(agentReview(after, true, "", "", changes), new RegExp(first));
});
