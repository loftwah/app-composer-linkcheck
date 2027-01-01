import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const { chromium, webkit } = await import(
  process.env.PLAYWRIGHT_MODULE || "playwright"
);
const base = process.argv[2] || "http://localhost:4330";
const sample = {
  contract: 1,
  kind: "page-inspection",
  url: "https://example.com/",
  requestedUrl: "https://example.com/example",
  redirects: ["https://example.com/"],
  sourceSha: "c".repeat(40),
  checkedAt: "2026-12-01T00:00:00Z",
  title: "Night market",
  description: "Fixture without artwork",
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
for (const [engine, width, choice] of [
  [chromium, 1440, "default"],
  [webkit, 390, "default"],
  [chromium, 320, "forced"],
  [chromium, 390, "contrast"],
  [chromium, 390, "opaque"],
]) {
  const browser = await engine.launch();
  try {
    const context = await browser.newContext({
      viewport: { width, height: 844 },
      hasTouch: width < 500,
      isMobile: width < 500,
      reducedMotion: "reduce",
      forcedColors: choice === "forced" ? "active" : "none",
      contrast: choice === "contrast" ? "more" : "no-preference",
    });
    const page = await context.newPage();
    page.setDefaultTimeout(7000);
    const errors = [];
    const scripts = [];
    page.on("request", (request) => {
      if (request.resourceType() === "script")
        scripts.push(new URL(request.url()).pathname);
    });
    page.on("pageerror", (e) => errors.push(e.message));
    if (choice === "opaque") {
      const client = await context.newCDPSession(page);
      await client.send("Emulation.setEmulatedMedia", {
        features: [{ name: "prefers-reduced-transparency", value: "reduce" }],
      });
    }
    let state = "ok";
    let resume;
    const gate = new Promise((done) => {
      resume = done;
    });
    await page.route("**/api/inspect", async (route) => {
      if (state === "delay") await gate;
      if (state === "offline") return route.abort("internetdisconnected");
      if (state === "timeout")
        return route.fulfill({
          status: 504,
          json: { error: "Inspection timed out. Try again." },
        });
      return route.fulfill({ json: sample });
    });
    await page.goto(base, { waitUntil: "domcontentloaded" });
    const at = (sel) => page.locator(sel);
    const press = (sel) => (width < 500 ? at(sel).tap() : at(sel).click());
    const material = () =>
      at("#inspect").evaluate((n) => getComputedStyle(n).backdropFilter);
    const name = (label) =>
      page.getByRole("button", { name: label, exact: true });
    await name("Solid controls").waitFor();
    assert(!scripts.includes("/navigation.js"));
    for (const script of ["/app.js", "/brand/launcher.js", "/navigation-draft.js"])
      assert(scripts.includes(script), script);
    await press("#theme");
    await at('html[data-theme="light"] #theme[aria-pressed="false"]').waitFor();
    await press("#theme");
    await at('html[data-theme="dark"] #theme[aria-pressed="true"]').waitFor();
    if (choice === "opaque")
      assert(
        await page.evaluate(
          () => matchMedia("(prefers-reduced-transparency: reduce)").matches,
        ),
      );
    if (choice !== "default") assert.equal(await material(), "none");
    else if (engine === chromium) assert.match(await material(), /blur/);
    await press("#solid-entry");
    assert.equal(await material(), "none");
    await page.reload({ waitUntil: "domcontentloaded" });
    await at('#solid-entry[aria-pressed="true"]').waitFor();
    await press("[data-open-apps]");
    await at("#app-navigation input").fill("zzzzz");
    await page.keyboard.press("Escape");
    await at("[data-open-apps][aria-expanded=false]:focus").waitFor();
    await page
      .getByRole("textbox", { name: "Public page URL" })
      .fill(sample.requestedUrl);
    await at("#url").press("Enter");
    await at("#report-title:focus").waitFor();
    await at('#solid-controls[aria-pressed="true"]').waitFor();
    await press("#solid-controls");
    assert.equal(
      await at("#solid-entry").getAttribute("aria-pressed"),
      "false",
    );
    for (const key of ["#platform", "#finding-filter", "#area-filter"])
      assert((await at(key).boundingBox()).height >= 44);
    for (const value of await at("#platform option").evaluateAll((ns) =>
      ns.map((n) => n.value),
    )) {
      await at("#platform").selectOption(value);
      assert.equal(await at("#preview-title").textContent(), sample.title);
    }
    for (const failure of ["delay", "offline", "timeout"]) {
      state = failure;
      const request = page.waitForRequest("**/api/inspect");
      await at("#url").press("Enter");
      await request;
      if (state === "delay") {
        await at("#cancel:focus").waitFor();
        await press("#cancel");
        await at("#status")
          .getByText(/cancelled/)
          .waitFor();
        resume();
      } else
        await at("#status")
          .getByText(state === "offline" ? /connection/ : /timed out/)
          .waitFor();
      assert.match(await at("#report-title").textContent(), /Last completed/);
    }
    const [file] = await Promise.all([
      page.waitForEvent("download"),
      press("#export"),
    ]);
    const parsed = JSON.parse(await readFile(await file.path(), "utf8"));
    assert.equal(parsed.checkedAt, sample.checkedAt);
    assert.equal(parsed.requestedUrl, sample.requestedUrl);
    assert.equal(parsed.canonical, sample.canonical);
    state = "ok";
    await press("#submit");
    await at('#status[data-state="complete"]').waitFor();
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
    assert.deepEqual(errors, []);
    console.log(
      width,
      choice,
      "Solid, persistence, Apps focus, four previews, cancel, offline, timeout, prior JSON and recovery passed",
    );
  } finally {
    await browser.close();
  }
}
