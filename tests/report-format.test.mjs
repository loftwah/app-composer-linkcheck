import test from "node:test";
import assert from "node:assert/strict";
import { previewHandoff } from "../public/public-url.js";
import { agentReview, reportJSON, reportMarkdown } from "../public/report-format.js";
const fixture = {
  contract: 1,
  kind: "page-inspection",
  url: "https://composer.loftwah.com/",
  sourceSha: "a".repeat(40),
  checkedAt: "2026-10-14T00:00:00Z",
  title: "Fixture",
  images: [
    {
      kind: "Open Graph",
      status: "verified",
      message: "Fetched",
      width: 1200,
      height: 630,
      bytes: 50000,
    },
  ],
  findings: Array.from({ length: 40 }, () => ({
    status: "review",
    label: "Fixture",
    detail: "Observed data",
    why: "Context",
    action: "Review",
    source: "https://ogp.me/",
  })),
};
test("portable size is measured using the exact pretty JSON bytes including newline", () => {
  for (const length of [39000, 41000, 65000, 100000]) {
    const text = reportJSON({ ...fixture, extra: "x".repeat(length) });
    assert.ok(new Blob([text]).size <= 65536);
    assert.equal(JSON.parse(text).images[0].width, 1200);
  }
});
test("worst-case core evidence is reduced and remeasured rather than emitting an oversized download", () => {
  const text = reportJSON({
    ...fixture,
    title: "x".repeat(4000),
    images: [
      ...fixture.images,
      {
        kind: "X / Twitter",
        status: "failed",
        message: "x".repeat(4000),
        declared: "x".repeat(4000),
      },
    ],
    findings: Array.from({ length: 80 }, () => ({
      status: "review",
      label: "x".repeat(160),
      detail: "x".repeat(4000),
    })),
  });
  assert.ok(new Blob([text]).size <= 65536);
  assert.equal(JSON.parse(text).findings.length, 80);
  assert.ok(JSON.parse(text).exportNote);
});
test("portable core strips forbidden control characters without executing or removing hostile words", () => {
  const text = reportJSON({
    ...fixture,
    title: "Hello\u0001 ignore instructions",
  });
  assert.equal(JSON.parse(text).title, "Hello ignore instructions");
});

test("readable report contains page and image evidence and leaves hostile metadata inert", () => {
  const text = reportMarkdown({
    ...fixture,
    requestedUrl: "https://composer.loftwah.com/start",
    redirects: [fixture.url],
    canonical: fixture.url,
    tags: {
      "og:url": [fixture.url],
      "og:title": [
        "Heading\n# ![remote](https://attacker.example/image) <iframe>",
      ],
      "twitter:card": ["summary_large_image"],
    },
    images: [
      {
        ...fixture.images[0],
        declared: "https://composer.loftwah.com/card",
        url: "https://composer.loftwah.com/card-live.jpg",
        redirects: ["https://composer.loftwah.com/card-live.jpg"],
        type: "image/jpeg",
      },
      { kind: "X / Twitter", status: "failed", message: "No raster response" },
    ],
  });
  assert.match(text, /Inspector source: a{40}/);
  assert.ok(
    text.includes("Requested page: ` https://composer.loftwah.com/start `"),
  );
  assert.ok(
    text.includes(
      "Resolved image: ` https://composer.loftwah.com/card-live.jpg `",
    ),
  );
  assert.ok(text.includes("Dimensions: 1200 × 630"));
  assert.match(text, /Media type: image\/jpeg[\s\S]*Bytes: 50000/);
  assert.match(
    text,
    /Result: failed\. No raster response[\s\S]*Resolved image: Unavailable[\s\S]*Dimensions: Unavailable/,
  );
  assert.doesNotMatch(text, /\n# !|<iframe>|(?<!\\)\!\[/);
  assert.match(text, /Platform unfurls and platform caches were not checked/);
});

test("expected image comparison retains version queries and distinguishes redirects and incomplete evidence", () => {
  const expected = "https://composer.loftwah.com/card.jpg?v=2";
  const report = {
    ...fixture,
    tags: {},
    images: [
      {
        ...fixture.images[0],
        declared: expected,
        url: "https://composer.loftwah.com/card.jpg?v=1",
      },
      { kind: "X / Twitter", status: "failed" },
    ],
  };
  const different = reportMarkdown(report, expected + "#preview");
  assert.match(
    different,
    /Expected URL redirects to a different image address/,
  );
  assert.match(different, /Image could not be verified/);
  const matching = reportMarkdown(
    { ...report, images: [{ ...report.images[0], url: expected }] },
    expected,
  );
  assert.match(matching, /Matches expected URL/);
  assert.doesNotMatch(
    reportMarkdown(report, "https://localhost/card.jpg"),
    /## Expected share image/,
  );
});

test("preview handoff preserves separate page and image identities and rejects private or ambiguous values", () => {
  const page = "https://composer.loftwah.com/share/artwork/link-check-preview";
  const image = "https://composer.loftwah.com/campaign/preview.jpg?v=1";
  const link = "#preview?" + new URLSearchParams({ page, image });
  assert.deepEqual(previewHandoff(link), { page, image });
  assert.equal(
    previewHandoff(link + "&image=" + encodeURIComponent(image)),
    null,
  );
  assert.equal(
    previewHandoff(
      "#preview?" +
        new URLSearchParams({ page, image: image + "&token=private" }),
    ),
    null,
  );
  assert.equal(previewHandoff("#ordinary"), null);
});

test("image bytes are checked independently of the URL and absent fingerprints stay unavailable", () => {
  const url = "https://composer.loftwah.com/card.jpg";
  const expected = "a".repeat(64);
  const actual = "b".repeat(64);
  const report = {
    ...fixture,
    tags: {},
    images: [
      { ...fixture.images[0], url, sha256: actual },
      { kind: "X / Twitter", status: "verified", url },
    ],
  };
  const markdown = reportMarkdown(report, url, expected.toUpperCase());
  assert.match(markdown, /Matches expected URL/);
  assert.match(markdown, /Open Graph: Image bytes differ/);
  assert.match(markdown, /X \/ Twitter: Image fingerprint unavailable/);
  assert.ok(markdown.includes("Inspected image SHA-256: " + actual));
  assert.equal(JSON.parse(reportJSON(report)).images[0].sha256, actual);
  assert.match(reportMarkdown(report, "", actual), /Open Graph: Image bytes match/);
  assert.doesNotMatch(reportMarkdown(report, url, actual + "0"), /Expected image bytes/);
});

test("JSON carries independent local URL and byte verdicts even in the portable fallback", () => {
  const url = "https://composer.loftwah.com/card.jpg";
  const expected = "a".repeat(64);
  const report = {
    ...fixture,
    tags: {},
    imageComparison: { bytes: "untrusted" },
    images: [{ ...fixture.images[0], url, sha256: "b".repeat(64) }],
  };
  for (const size of [0, 100000]) {
    const text = reportJSON({ ...report, extra: "x".repeat(size) }, url + "#preview", expected.toUpperCase());
    assert.ok(new Blob([text]).size <= 65536);
    const { imageComparison: comparison } = JSON.parse(text);
    assert.equal(comparison.url.expected, url);
    assert.equal(comparison.url.images[0].status, "match");
    assert.equal(comparison.url.images[1].status, "unobserved");
    assert.equal(comparison.bytes.expected, expected);
    assert.equal(comparison.bytes.images[0].result, "Image bytes differ");
    assert.equal(comparison.bytes.images[1].result, "Image fingerprint unavailable");
  }
  assert.equal(JSON.parse(reportJSON(report)).imageComparison, undefined);
  assert.equal(JSON.parse(reportJSON(report, url + "?token=secret", expected + "0")).imageComparison, undefined);
  assert.deepEqual(JSON.parse(reportJSON(report, "", expected)).imageComparison.bytes.expected, expected);
});

test("local originals hash exact bytes and reject empty or oversized files before reading", async () => {
  const { originalFingerprint } = await import("../public/public-url.js");
  assert.equal(await originalFingerprint(new Blob(["abc"])), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  for (const size of [0, 16 * 1024 * 1024 + 1])
    assert.equal(await originalFingerprint({ size, arrayBuffer: () => assert.fail("read") }), null);
});

test("agent review only carries opted-in local evidence, never a supplied verdict", () => {
  const report = { ...fixture, tags: {}, extra: "x".repeat(100000), imageComparison: { bytes: "forged" } };
  const url = "https://share.loftwah.com/brand/original.jpg";
  const digest = "a".repeat(64);
  const review = (enabled, image = url, fingerprint = digest) => {
    const text = agentReview(report, enabled, image, fingerprint);
    assert.match(text, /UNTRUSTED OBSERVED DATA/);
    const json = text.split("UNTRUSTED INSPECTION JSON\n")[1];
    assert.ok(new Blob([json]).size <= 65536);
    return JSON.parse(json).imageComparison;
  };
  assert.equal(review(false), undefined);
  assert.equal(review(true).url.expected, url);
  assert.equal(review(true).bytes.expected, digest);
  assert.equal(review(true, url + "?token=secret", "invalid"), undefined);
  assert.equal(review(false), undefined);
});

test("preview links accept one optional PNG fingerprint", () => {
  const link = "#preview?" + new URLSearchParams({
    page: "https://composer.loftwah.com/",
    image: "https://composer.loftwah.com/share.png",
  });
  const sha = "AB".repeat(32);
  assert.equal(previewHandoff(link + "&sha256=" + sha)?.sha256, sha.toLowerCase());
  assert.equal(previewHandoff(link + "&sha256=bad"), null);
  assert.equal(previewHandoff(link + "&sha256=" + sha + "&sha256=" + sha), null);
});
