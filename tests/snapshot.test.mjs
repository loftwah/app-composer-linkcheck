import { test } from "node:test";
import assert from "node:assert/strict";
import { compareSnapshot } from "../public/snapshot.js";
import { reportJSON } from "../public/report-format.js";

const fixture = {
  contract: 1,
  kind: "page-inspection",
  requestedUrl: "https://example.com/?a=1",
  url: "https://example.com/gallery",
  checkedAt: "2026-12-15T04:10:00Z",
  sourceSha: "c".repeat(40),
  title: "Gallery",
  description: "Fictional sample",
  tags: {
    "og:title": ["Gallery"],
    "og:image": ["https://example.com/art.png"],
  },
  images: [
    {
      kind: "Open Graph",
      status: "verified",
      url: "https://example.com/art.png",
      sha256: "a".repeat(64),
    },
  ],
  findings: [
    { status: "pass", label: "Title", detail: "Observed" },
    { status: "review", label: "Title", detail: "Duplicate" },
  ],
};
test("portable full exports compare without copying guest evidence into the inspection", () => {
  const before = reportJSON(fixture);
  const result = compareSnapshot(before, fixture);
  assert.deepEqual(result.changes, []);
  assert.equal(result.images[0].sameBytes, true);
  assert.equal(result.images[1].sameBytes, null);
  assert.equal(reportJSON(fixture), before);
});
test("compare requested page across different destinations, check statuses and artwork replacements", () => {
  const saved = {
    ...fixture,
    url: "https://example.com/old",
    title: "Earlier",
    tags: { "og:title": ["Older", "Second"] },
    images: [{ ...fixture.images[0], sha256: "b".repeat(64) }],
    findings: [{ ...fixture.findings[0], status: "fix" }],
    imageComparison: { result: "ignore" },
  };
  const result = compareSnapshot(JSON.stringify(saved), fixture);
  assert.deepEqual(
    result.changes.map((c) => c.label),
    ["Final address", "Title", "og:title", "og:image", "SHA-256", "Title"],
  );
  assert.deepEqual(result.changes.at(-1).current, ["pass", "review"]);
  assert.equal(result.images[0].sameBytes, false);
  assert.equal(result.images[0].sameUrl, true);
  assert(!JSON.stringify(result).includes("ignore"));
});
test("reject malformed, oversized, shortened or unrelated reports", () => {
  for (const text of [
    "{",
    " ".repeat(65537),
    reportJSON({ ...fixture, extra: "z".repeat(70000) }),
    ...[
      { requestedUrl: "https://example.com/?a=2" },
      { url: "http://example.com/" },
      { sourceSha: "broken" },
      { checkedAt: "not a date" },
      { tags: { robots: [null] } },
    ].map((patch) => JSON.stringify({ ...fixture, ...patch })),
  ])
    assert.throws(() => compareSnapshot(text, fixture));
});
test("intermediate redirects, direct responses and older reports remain distinct", () => {
  const direct = { ...fixture, requestedUrl: fixture.url, redirects: [] };
  const saved = {
    ...direct,
    redirects: ["https://example.com/archive", fixture.url],
  };
  const changes = compareSnapshot(JSON.stringify(saved), direct).changes;
  assert.deepEqual(changes, [
    {
      group: "Page",
      label: "Redirects",
      saved: ["1. https://example.com/archive", "2. " + fixture.url],
      current: ["Direct response"],
    },
  ]);
  const legacy = { ...direct, redirects: undefined };
  assert.deepEqual(
    compareSnapshot(JSON.stringify(legacy), direct).changes[0].saved,
    [],
  );
});
test("compare the Open Graph image route and transfer size even with unchanged bytes at the final URL", () => {
  const image = {
    ...fixture.images[0],
    type: "image/png",
    bytes: 1024,
    redirects: [],
  };
  const report = { ...fixture, images: [image] };
  const saved = {
    ...report,
    images: [
      {
        ...image,
        redirects: ["https://example.com/asset", image.url],
        bytes: 900,
        type: "image/webp",
      },
    ],
  };
  const result = compareSnapshot(JSON.stringify(saved), report);
  assert.deepEqual(
    result.changes.map((c) => c.label),
    ["Redirects", "Media type", "Image bytes"],
  );
  assert(result.changes.every((c) => c.group === "Open Graph"));
});
test("a broken or unsafe route cannot enter a comparison", () => {
  for (const redirects of [
    false,
    [null],
    ["https://name:secret@example.com/", fixture.url],
    ["https://example.com/wrong"],
    [fixture.url, fixture.url, fixture.url, fixture.url],
    [],
  ]) {
    assert.throws(() =>
      compareSnapshot(JSON.stringify({ ...fixture, redirects }), fixture),
    );
  }
});
