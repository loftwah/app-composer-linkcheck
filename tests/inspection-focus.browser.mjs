import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const { chromium, webkit } = await import(
  process.env.PLAYWRIGHT_MODULE || "playwright"
);
const origin = new URL(process.argv[2] || "http://localhost:4330").origin;
const first = "https://example.com/" + "example-".repeat(28);
const fixture = {
  contract: 1,
  kind: "page-inspection",
  url: "https://example.com/",
  requestedUrl: first,
  redirects: ["https://example.com/"],
  sourceSha: "a".repeat(40),
  checkedAt: "2026-12-01T00:00:00Z",
  title: "Fictional gallery",
  description: "Controlled page without an image",
  canonical: "https://example.com/",
  tags: {},
  images: [],
  findings: [
    {
      status: "fix",
      label: "Missing share image",
      detail: "No image declared.",
    },
  ],
};
for (const [engine, width, scale] of [
  [chromium, 1440, 1],
  [webkit, 390, 1],
  [chromium, 320, 2],
  [webkit, 390, 2],
  [chromium, 195, 1],
]) {
  const b = await engine.launch();
  try {
    const p = await b.newPage({
      viewport: { width, height: 844 },
      hasTouch: width < 500,
      isMobile: width < 500,
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(6000);
    const q = (id) => p.locator("#" + id);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    let mode = "ok";
    let inspections = 0;
    let finish;
    const delayed = new Promise((resolve) => {
      finish = resolve;
    });
    await p.route("**/api/inspect", async (r) => {
      inspections++;
      if (mode === "slow") await delayed;
      if (mode === "refused")
        return r.fulfill({
          status: 400,
          json: {
            error: "Could not check the fictional page. Try another URL.",
          },
        });
      return r.fulfill({ json: fixture });
    });
    const preview = new URLSearchParams({
      page: "https://share.loftwah.com/",
      image: "https://share.loftwah.com/card.png",
    });
    await p.goto(origin + "/#preview?" + preview);
    assert.equal(await q("url").inputValue(), preview.get("page"));
    for (const draft of ["https://composer.loftwah.com/launch-kit", ""]) {
      await q("url").fill(draft);
      await p.reload();
      assert.equal(await q("url").inputValue(), draft);
      assert.equal(await q("handoff-note").isVisible(), false);
      assert.equal(inspections, 0);
    }
    await p.goto(origin + "/?fresh=1");
    if (scale === 2)
      await p.evaluate(
        () => (document.documentElement.style.fontSize = "200%"),
      );
    await q("url").fill(first);
    await q("url").press("Enter");
    await p.locator("#report-title:focus").waitFor();
    assert.match(await q("summary-count").innerText(), /1 page fix/);
    assert((await q("report-title").boundingBox()).y < 320);
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    if (width === 1440) {
      await p.keyboard.press("Tab");
      await p.locator('.report-links a[href="#preview-heading"]:focus').waitFor();
      await p.keyboard.press("Enter");
    } else await p.locator('.report-links a[href="#preview-heading"]').tap();
    await p.locator("#preview-heading:focus").waitFor();
    assert.equal(await q("preview-heading").innerText(), "Share preview");
    assert.equal(await q("preview-title").innerText(), fixture.title);
    await p.locator('.report-links a[href="#checks-title"]').click();
    await p.locator("#checks-title:focus").waitFor();
    await q("finding-filter").selectOption("review");
    await q("finding-filter").selectOption("all");
    await q("address-trail").locator("summary").click();
    assert((await q("address-trail").innerText()).includes(first));
    const height = () =>
      q("report-title").evaluate(
        (n) => n.getBoundingClientRect().top + scrollY,
      );
    const before = await height();
    await q("solid-controls").click();
    assert(Math.abs(before - (await height())) < 2);
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await p.locator("#snapshot summary").click();
    const earlier = { ...fixture, title: "<i>Earlier title</i>", redirects:["https://example.com/older",fixture.url] };
    await q("snapshot-file").setInputFiles({
      name: "earlier.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(earlier)),
    });
    await q("snapshot-save").waitFor();
    assert.equal(await p.locator("#snapshot-result i").count(), 0);
    assert((await q("snapshot-result").innerText()).includes(earlier.title));
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const [comparison] = await Promise.all([
      p.waitForEvent("download"),
      q("snapshot-save").click(),
    ]);
    const comparisonData = JSON.parse(await readFile(await comparison.path(), "utf8"));
    assert.deepEqual(comparisonData.changes, [
      {group:"Page",label:"Title",saved:[earlier.title],current:[fixture.title]},
      {group:"Page",label:"Redirects",saved:["1. https://example.com/older","2. https://example.com/"],current:["1. https://example.com/"]},
    ]);
    await q("snapshot-clear").click();
    assert.equal(await q("snapshot-file").inputValue(), "");
    assert.equal(await q("snapshot-result").innerText(), "");
    assert.equal(inspections, 1);
    await p.locator('.report-links a[href="#url"]').click();
    await p.locator("#url:focus").waitFor();
    await q("url").fill("https://example.com/replacement");
    mode = "slow";
    const pending = p.waitForRequest("**/api/inspect");
    await q("url").press("Enter");
    await pending;
    await p.locator("#cancel:focus").waitFor();
    await p.keyboard.press("Escape");
    await p.locator("#submit:focus").waitFor();
    await q("status")
      .getByText(/cancelled/)
      .waitFor();
    finish();
    assert.match(await q("report-title").textContent(), /Last completed/);
    mode = "refused";
    await q("submit").click();
    await q("status")
      .getByText(/Could not check/)
      .waitFor();
    assert.equal(await q("address-trail").evaluate((n) => n.open), true);
    const [file] = await Promise.all([
      p.waitForEvent("download"),
      q("export").click(),
    ]);
    assert.equal(
      JSON.parse(await readFile(await file.path(), "utf8")).requestedUrl,
      first,
    );
    // A delayed success must not take keyboard focus back from a new edit.
    let resume;
    const waitForEdit = new Promise((resolve) => {
      resume = resolve;
    });
    await p.route(
      "**/api/inspect",
      async (route) => {
        await waitForEdit;
        await route.fulfill({ json: fixture });
      },
      { times: 1 },
    );
    await q("url").fill(first);
    const editing = p.waitForRequest("**/api/inspect");
    await q("url").press("Enter");
    await editing;
    await q("url").fill("https://example.com/unfinished");
    resume();
    await p.locator('#status[data-state="complete"]').waitFor();
    await p.locator("#url:focus").waitFor();
    assert.equal(await q("url").inputValue(), "https://example.com/unfinished");
    assert.match(await q("address-trail").innerText(), /different URL/);
    assert.deepEqual(errors, []);
    console.log(
      width,
      scale,
      "landing, keyboard, Solid, long URL, cancel, refusal and export passed",
    );
  } finally {
    await b.close();
  }
}
