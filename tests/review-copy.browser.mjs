import assert from "node:assert/strict";
const { chromium, webkit } = await import(
  process.env.PLAYWRIGHT_MODULE || "playwright"
);
const origin = new URL(process.argv[2] || "http://localhost:4330").origin;
const capture = process.env.REVIEW_CAPTURE;
const image =
  "https://share.loftwah.com/brand/linkcheck-share-inspection-20261201.jpg";
const sha256 = "a".repeat(64); // Mismatch deliberately differs from the fetched image.
for (const [engine, width] of [
  [webkit, 390],
  [chromium, 1440],
  [chromium, 320],
]) {
  const b = await engine.launch();
  try {
    const p = await b.newPage({
      viewport: { width, height: 844 },
      hasTouch: width < 500,
      isMobile: width < 500,
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(14000);
    await p.addInitScript(() => {
      window.writes = [];
      Object.defineProperty(navigator, "clipboard", {
        value: {
          writeText: (text) =>
            new Promise((ok, no) => window.writes.push({ text, ok, no })),
        },
      });
    });
    await p.goto(
      origin +
        "/#preview?" +
        new URLSearchParams({
          page: "https://share.loftwah.com/",
          image,
          sha256,
        }),
    );
    const q = (id) => p.locator("#" + id);
    if (width === 1440) await q("theme").click();
    await q("url").press("Enter");
    await p.locator("#copy:enabled").waitFor();
    if (!(await q("expected-image").isVisible()))
      await p.click("#expected-image-details summary");
    const plain = await q("agent-review").textContent();
    const text = await q("agent-review").evaluateHandle((el) => el.firstChild);
    await q("expected-image-sha256").fill("b".repeat(64));
    await q("expected-image").fill(image + ".png");
    assert.equal(await q("agent-review").textContent(), plain);
    assert(await text.evaluate((node) => node.isConnected));
    await q("include-comparison").check();
    assert((await q("agent-review").textContent()).includes("b".repeat(64)));
    await q("expected-image-sha256").fill(sha256);
    await q("expected-image").fill(image);
    await q("copy").click();
    await p.evaluate(() => window.writes[0].ok());
    assert.ok((await q("agent-review").textContent()).includes(sha256));
    await q("include-comparison").uncheck();
    assert.ok(!(await q("agent-review").textContent()).includes(sha256));
    if (capture) await p.screenshot({ path: capture + width + "-removed.png" });
    assert.ok(
      !(await p.locator("body").innerText()).includes("Agent review copied"),
      "Outdated copy confirmation after comparison removed",
    );
    await q("copy").click();
    await q("copy").click();
    await p.evaluate(() => window.writes[2].ok());
    await p.evaluate(() => window.writes[1].no());
    assert.match(await q("copy-status").innerText(), /Agent review copied/);
    assert.equal(await q("agent-review-details").getAttribute("open"), null);
    if (capture) await p.screenshot({ path: capture + width + "-copied.png" });
    await q("copy").click();
    await p.evaluate(() => window.writes[3].no());
    await q("agent-review").waitFor();
    assert.equal(
      await p.evaluate(() => getSelection().toString()),
      await q("agent-review").textContent(),
    );
    assert.equal(
      await p.evaluate(() => document.activeElement.id),
      "agent-review",
    );
    assert.equal(
      await p.evaluate(() => document.documentElement.scrollWidth - innerWidth),
      0,
    );
    if (capture) await p.screenshot({ path: capture + width + "-denied.png" });
    console.log(
      width,
      "comparison, copy order, refusal and exact selection passed",
    );
  } finally {
    await b.close();
  }
}
