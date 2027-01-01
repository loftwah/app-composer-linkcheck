// Generated from src/browser/page-performance.ts; edit the source and run scripts/stack-share-assets.mjs --write.
console.info("App Composer / Source, app activity and health checks\nhttps://github.com/loftwah/app-composer\nhttps://composer.loftwah.com/activity\nHealth: /healthz (mounted pair: /guestbook/healthz or /showcase/healthz)\nAdd ?vitals=1 to this page for local performance measurements. No measurements are uploaded.");
if (new URLSearchParams(location.search).get("vitals") === "1")
    await openPerformanceView();
async function openPerformanceView() {
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = new URL("./page-performance.css", import.meta.url).href;
    document.head.append(css);
    const button = document.createElement("button");
    button.className = "performance-open secondary";
    button.textContent = "Page performance";
    button.type = "button";
    button.setAttribute("aria-haspopup", "dialog");
    const dialog = document.createElement("dialog");
    dialog.className = "performance-view";
    dialog.setAttribute("aria-labelledby", "performance-title");
    dialog.innerHTML =
        '<div class="performance-heading"><h2 id="performance-title">This page load.</h2><button type="button" class="secondary">Close</button></div><p>Local measurements. Nothing in this view is uploaded.</p><dl><div><dt>Loading · LCP</dt><dd data-metric="LCP">Waiting for a measurement</dd></div><div><dt>Interaction · INP</dt><dd data-metric="INP">Interact with the page first</dd></div><div><dt>Layout shift · CLS</dt><dd data-metric="CLS">Waiting for a measurement</dd></div></dl><p class="performance-note">Values may change as you use the page. These describe one load, not every visitor. Good targets: LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1. Unsupported browser measurements stay unavailable.</p><p><a data-health>Read this app’s health check</a> · <a href="https://web.dev/articles/vitals">How to read Web Vitals</a></p>';
    const health = dialog.querySelector("a[data-health]");
    const close = dialog.querySelector("button");
    if (!health || !close)
        return;
    const mount = location.pathname.match(/^\/(guestbook|showcase)(?:\/|$)/)?.[1];
    health.href = mount ? "/" + mount + "/healthz" : "/healthz";
    document.body.append(button, dialog);
    button.addEventListener("click", () => dialog.showModal());
    close.addEventListener("click", () => dialog.close());
    dialog.addEventListener("close", () => button.focus());
    const supported = globalThis.PerformanceObserver?.supportedEntryTypes ?? [];
    const entryTypes = {
        LCP: "largest-contentful-paint",
        INP: "event",
        CLS: "layout-shift",
    };
    const available = new Map();
    for (const [name, type] of Object.entries(entryTypes)) {
        const output = dialog.querySelector(`[data-metric="${name}"]`);
        if (!output)
            continue;
        if (supported.includes(type) &&
            (name !== "INP" ||
                (typeof PerformanceEventTiming !== "undefined" &&
                    "interactionId" in PerformanceEventTiming.prototype))) {
            available.set(name, output);
        }
        else
            output.textContent = "Unavailable in this browser";
    }
    if (!available.size)
        return;
    try {
        const { onCLS, onINP, onLCP } = await import('./web-vitals-v6.2.3.mjs');
        function show(metric) {
            const output = available.get(metric.name);
            if (!output)
                return;
            const value = metric.name === "CLS"
                ? metric.value.toFixed(3)
                : metric.name === "LCP"
                    ? (metric.value / 1000).toFixed(2) + " s"
                    : Math.round(metric.value) + " ms";
            output.textContent = value + " · " + metric.rating.replaceAll("-", " ");
            console.info("Page performance", metric.name, value, metric.rating);
        }
        const options = { reportAllChanges: true };
        if (available.has("CLS"))
            onCLS(show, options);
        if (available.has("INP"))
            onINP(show, options);
        if (available.has("LCP"))
            onLCP(show, options);
    }
    catch {
        for (const output of available.values())
            output.textContent = "Measurement unavailable";
    }
}
export {};
