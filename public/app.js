// Generated from checked TypeScript; edit src/browser or src/publisher.mts. MIT.
import { snapshotPanel } from "./snapshot.js";
import { publicUrl, originalFingerprint, previewHandoff, } from "./public-url.js";
import { PreviewImages } from "./preview-images.js";
import { rememberReport, rememberPending, restoredInspection, } from "./navigation-draft.js";
import { agentReview, reportJSON, reportMarkdown } from "./report-format.js";
import { compareShareImage, compareShareImageBytes, inspectionReport, imageRecheck, reportRoute, } from "./inspection-report.js";
const elements = {
    "#copy-status": document.querySelector("#copy-status"),
    "#copy-help": document.querySelector("#copy-help"),
    "#address-trail": document.querySelector("#address-trail"),
    "#card-verdict": document.querySelector("#card-verdict"),
    "#verdict-url": document.querySelector("#verdict-url"),
    "#verdict-bytes": document.querySelector("#verdict-bytes"),
    "#jump-comparison": document.querySelector("#jump-comparison"),
    "#image-changes": document.querySelector("#image-changes"),
    "#recheck": document.querySelector("#recheck"),
    "#include-comparison": document.querySelector("#include-comparison"),
    "#original-image": document.querySelector("#original-image"),
    "#original-status": document.querySelector("#original-status"),
    "#theme": document.querySelector("#theme"),
    "#solid-controls": document.querySelector("#solid-controls"),
    "#platform": document.querySelector("#platform"),
    "#preview": document.querySelector("#preview"),
    "#preview-title": document.querySelector("#preview-title"),
    "#preview-description": document.querySelector("#preview-description"),
    "#preview-host": document.querySelector("#preview-host"),
    "#preview-image": document.querySelector("#preview-image"),
    "#image-gap": document.querySelector("#image-gap"),
    "#image-proof": document.querySelector("#image-proof"),
    "#image-dimensions": document.querySelector("#image-dimensions"),
    "#expected-image": document.querySelector("#expected-image"),
    "#expected-image-sha256": document.querySelector("#expected-image-sha256"),
    "#expected-image-sha256-status": document.querySelector("#expected-image-sha256-status"),
    "#expected-image-status": document.querySelector("#expected-image-status"),
    "#expected-image-results": document.querySelector("#expected-image-results"),
    "#site-icon": document.querySelector("#site-icon"),
    "#site-title": document.querySelector("#site-title"),
    "#site-host": document.querySelector("#site-host"),
    "#site-description": document.querySelector("#site-description"),
    "#site-details": document.querySelector("#site-details"),
    "#icon-evidence": document.querySelector("#icon-evidence"),
    "#status": document.querySelector("#status"),
    "#report": document.querySelector("#report"),
    "#findings": document.querySelector("#findings"),
    "#passed-findings": document.querySelector("#passed-findings"),
    "#page-inventory": document.querySelector("#page-inventory"),
    "#page-outline": document.querySelector("#page-outline"),
    "#raw": document.querySelector("#raw"),
    "#agent-review": document.querySelector("#agent-review"),
    "#discovery-evidence": document.querySelector("#discovery-evidence"),
    "#summary-count": document.querySelector("#summary-count"),
    "#filter-status": document.querySelector("#filter-status"),
    "#checked": document.querySelector("#checked"),
    "#no-problems": document.querySelector("#no-problems"),
    "#passed-label": document.querySelector("#passed-label"),
    "#report-title": document.querySelector("#report-title"),
    "#empty": document.querySelector("#empty"),
    "#inspect": document.querySelector("#inspect"),
    "#cancel": document.querySelector("#cancel"),
    "#submit": document.querySelector("#submit"),
    "#handoff-note": document.querySelector("#handoff-note"),
    "#expected-image-details": document.querySelector("#expected-image-details"),
    "#url": document.querySelector("#url"),
    "#discovery": document.querySelector("#discovery"),
    "#export": document.querySelector("#export"),
    "#finding-filter": document.querySelector("#finding-filter"),
    "#area-filter": document.querySelector("#area-filter"),
    "#copy": document.querySelector("#copy"),
    "#agent-review-details": document.querySelector("#agent-review-details"),
    "#markdown": document.querySelector("#markdown"),
};
function $(selector) {
    return elements[selector];
}
const previewImages = new PreviewImages();
const handoff = previewHandoff(location.hash);
let report;
let plainReviewFor;
const resetSnapshot = snapshotPanel(() => report);
let changes;
let controller;
let generation = 0;
let copyAttempt = 0;
let leaving = false;
try {
    if (localStorage.getItem("linkcheck-theme") === "light")
        document.documentElement.dataset.theme = "light";
}
catch { }
function themeLabel() {
    const control = $("#theme");
    const dark = document.documentElement.dataset.theme !== "light";
    control.setAttribute("aria-label", "Dark theme");
    control.setAttribute("aria-pressed", String(dark));
    control.title = dark ? "Switch to light theme" : "Switch to dark theme";
}
themeLabel();
$("#theme").addEventListener("click", () => {
    const theme = document.documentElement.dataset.theme === "light" ? "dark" : "light";
    document.documentElement.dataset.theme = theme;
    try {
        localStorage.setItem("linkcheck-theme", theme);
    }
    catch { }
    themeLabel();
});
const materialKey = "linkcheck:control-material";
const materialButtons = [
    $("#solid-controls"),
    document.querySelector("#solid-entry"),
];
function setSolidControls(solid) {
    document.documentElement.dataset.material = solid ? "solid" : "system";
    for (const material of materialButtons)
        material.setAttribute("aria-pressed", String(solid));
}
try {
    setSolidControls(localStorage.getItem(materialKey) === "solid");
}
catch {
    setSolidControls(false);
}
for (const material of materialButtons)
    material.addEventListener("click", () => {
        const solid = material.getAttribute("aria-pressed") !== "true";
        setSolidControls(solid);
        try {
            localStorage.setItem(materialKey, solid ? "solid" : "system");
        }
        catch {
            // The choice still applies to this page when browser storage is unavailable.
        }
    });
function preview() {
    if (!report)
        return;
    const platform = $("#platform").value;
    const x = platform === "x";
    const search = platform === "search";
    const tags = report.tags;
    const first = (key) => tags[key]?.[0] || "";
    const image = report.images.find((i) => i.kind === (x ? "X / Twitter" : "Open Graph"));
    $("#preview").dataset.shape = platform;
    $("#preview-title").textContent =
        (search ? report.title : x ? first("twitter:title") : first("og:title")) ||
            report.title;
    $("#preview-description").textContent =
        (x
            ? first("twitter:description")
            : search
                ? report.description
                : first("og:description")) || report.description;
    $("#preview-host").textContent = new URL(report.url).hostname;
    $("#image-gap").hidden = search || image?.status === "verified";
    $("#preview-image").hidden = search || image?.status !== "verified";
    $("#preview-image").removeAttribute("src");
    if (search || image?.status !== "verified")
        void previewImages.set($("#preview-image"));
    if (!$("#preview-image").hidden) {
        void previewImages.set($("#preview-image"), image.url, () => {
            $("#image-proof").textContent =
                "The preview could not be loaded. Retry the inspection to try again; the recorded image evidence is retained.";
        });
        $("#preview-image").alt =
            (x && first("twitter:image")
                ? first("twitter:image:alt") || "Declared X share image"
                : report.imageDeclarations?.[0]?.alt) ||
                report.imageDeclarations?.[0]?.alt ||
                "Declared share image";
    }
    $("#image-proof").textContent = search
        ? "Search appearance may be rewritten by the engine."
        : `${image?.message || "No image inspected."}${x && !first("twitter:image") ? " X image is inferred from Open Graph; confirm platform behavior." : ""}`;
    $("#image-dimensions").textContent =
        image?.status === "verified" && !search
            ? `${image.width} × ${image.height} · ${Math.round((image.bytes ?? 0) / 1024)} KB · ${image.type}`
            : "";
}
$("#platform").addEventListener("change", preview);
function updateVerdict() {
    const url = $("#expected-image-status").textContent;
    const bytes = $("#expected-image-sha256-status").textContent;
    $("#card-verdict").hidden = !report || (!url && !bytes);
    $("#verdict-url").textContent = url;
    $("#verdict-bytes").textContent = bytes;
}
$("#jump-comparison").addEventListener("click", () => {
    const details = $("#expected-image-details");
    details.open = true;
    details.scrollIntoView({ block: "start" });
    $("#expected-image").focus({ preventScroll: true });
});
function renderExpectedImage() {
    const field = $("#expected-image");
    const value = field.value.trim();
    const status = $("#expected-image-status");
    const results = $("#expected-image-results");
    const comparison = report && value ? compareShareImage(report, value) : null;
    field.setAttribute("aria-invalid", String(Boolean(report && value && !comparison)));
    status.textContent = comparison
        ? comparison.images
            .map((item) => `${item.label}: ${item.result}`)
            .join(". ") + "."
        : report && value
            ? "Enter a public HTTPS image URL without credentials."
            : "";
    updateVerdict();
    results.replaceChildren();
    results.hidden = !comparison;
    if (!comparison)
        return;
    const [graph, x] = comparison.images;
    const rows = graph.declared === x.declared && graph.resolved === x.resolved
        ? [{ ...graph, label: "Both previews" }]
        : comparison.images;
    for (const { label, declared, resolved } of rows) {
        const row = document.createElement("li");
        const heading = document.createElement("strong");
        heading.textContent = label + ": ";
        row.append(heading);
        if (resolved && declared && resolved !== declared) {
            row.append("Declared " + declared, document.createElement("br"), "Resolved " + resolved);
        }
        else {
            row.append(resolved ??
                (declared
                    ? "Unverified declaration " + declared
                    : "Image address unavailable"));
        }
        results.append(row);
    }
}
$("#expected-image").addEventListener("input", () => {
    renderExpectedImage();
    renderReview();
});
$("#include-comparison").addEventListener("change", renderReview);
function renderExpectedImageBytes() {
    const field = $("#expected-image-sha256");
    const value = field.value.trim();
    const comparison = report && value ? compareShareImageBytes(report, value) : null;
    field.setAttribute("aria-invalid", String(Boolean(report && value && !comparison)));
    $("#expected-image-sha256-status").textContent = comparison
        ? comparison.images
            .map(({ kind, result }) => `${kind}: ${result}`)
            .join(". ") + "."
        : report && value
            ? "Enter a 64-character SHA-256 fingerprint."
            : "";
    updateVerdict();
}
let fileAttempt = 0;
function resetOriginal() {
    fileAttempt++;
    $("#original-image").value = "";
    $("#original-status").textContent = "";
    $("#export").disabled = $("#markdown").disabled = false;
}
$("#expected-image-sha256").addEventListener("input", () => {
    resetOriginal();
    renderExpectedImageBytes();
    renderReview();
});
$("#original-image").addEventListener("change", async () => {
    const file = $("#original-image").files?.[0];
    const attempt = ++fileAttempt;
    const field = $("#expected-image-sha256");
    const status = $("#original-status");
    field.value = "";
    renderExpectedImageBytes();
    if (!file || !report) {
        resetOriginal();
        renderReview();
        return;
    }
    $("#export").disabled = $("#markdown").disabled = true;
    renderReview();
    status.textContent = "Calculating the fingerprint on this device…";
    try {
        const fingerprint = await originalFingerprint(file);
        // A manual edit, a replacement file or another inspection takes precedence.
        if (attempt !== fileAttempt)
            return;
        field.value = fingerprint ?? "";
        status.textContent = fingerprint
            ? ""
            : "Choose a non-empty file up to 16 MiB.";
        renderExpectedImageBytes();
    }
    catch {
        if (attempt === fileAttempt)
            status.textContent =
                "Couldn’t read that file. Choose another or paste its fingerprint.";
    }
    finally {
        if (attempt === fileAttempt) {
            $("#export").disabled = $("#markdown").disabled = false;
            renderReview();
        }
    }
});
function identity() {
    if (!report)
        return;
    const data = report.identity;
    const icon = data?.icons.find((i) => i.status === "verified" && i.type !== "image/svg+xml");
    $("#site-icon").hidden = !icon;
    $("#site-icon").removeAttribute("src");
    void previewImages.set($("#site-icon"), icon?.url);
    $("#site-title").textContent = report.title || "Untitled page";
    $("#site-host").textContent = new URL(report.url).hostname;
    $("#site-description").textContent =
        report.description || "No page description found.";
    $("#site-details").replaceChildren();
    for (const [label, value] of [
        ["Canonical", report.canonical || "Not declared"],
        ["Browser theme", report.tags["theme-color"]?.[0] || "Not declared"],
        [
            "Manifest",
            data?.manifest.status === "verified"
                ? data.manifest.name || "JSON verified"
                : data?.manifest.status || "Not inspected",
        ],
    ]) {
        const dt = document.createElement("dt");
        dt.textContent = String(label);
        const dd = document.createElement("dd");
        dd.textContent = value;
        $("#site-details").append(dt, dd);
    }
    $("#icon-evidence").replaceChildren();
    for (const item of data?.icons || []) {
        const p = document.createElement("p");
        p.textContent = `${item.kind}: ${item.status === "verified" ? `${item.type} · ${item.bytes} bytes${item.width && item.height ? ` · ${item.width} × ${item.height}${item.type === "image/svg+xml" ? " viewBox" : " pixels"}` : ""}` : item.message}`;
        $("#icon-evidence").append(p);
    }
}
function setStatus(text, state) {
    $("#status").textContent = text;
    if (state)
        $("#status").dataset.state = state;
    else
        delete $("#status").dataset.state;
}
// A failed run must not leave the previous run's numbers in the DOM where a
// screen reader or a later render could still read them as current.
function clearReport() {
    resetSnapshot();
    previewImages.clear();
    $("#address-trail").querySelector("ol").replaceChildren();
    $("#site-icon").removeAttribute("src");
    report = undefined;
    plainReviewFor = undefined;
    changes = undefined;
    renderChanges();
    $("#include-comparison").checked = false;
    resetOriginal();
    $("#expected-image").value = "";
    $("#expected-image-sha256").value = "";
    renderExpectedImageBytes();
    renderExpectedImage();
    $("#report").hidden = true;
    for (const selector of [
        "#findings",
        "#passed-findings",
        "#site-details",
        "#icon-evidence",
        "#page-inventory",
        "#page-outline",
    ])
        $(selector).replaceChildren();
    for (const selector of [
        "#raw",
        "#copy-status",
        "#copy-help",
        "#agent-review",
        "#discovery-evidence",
        "#summary-count",
        "#filter-status",
        "#checked",
        "#image-dimensions",
        "#image-proof",
    ])
        $(selector).textContent = "";
    $("#no-problems").hidden = true;
    $("#site-icon").hidden = true;
    $("#preview-image").hidden = true;
    $("#preview-image").removeAttribute("src");
    $("#passed-label").textContent = "Checks passed";
    $("#report-title").textContent = "Inspection";
}
function renderChanges() {
    const panel = $("#image-changes");
    panel.replaceChildren();
    panel.hidden = !changes;
    if (!changes)
        return;
    const title = document.createElement("strong");
    title.textContent =
        "Since " + new Date(changes.previousCheck).toLocaleString();
    panel.append(title);
    if (changes.finalPageChanged) {
        const warning = document.createElement("p");
        warning.textContent = "The request now ends on a different page.";
        panel.append(warning);
    }
    for (const item of changes.images) {
        const row = document.createElement("p");
        const name = document.createElement("strong");
        name.textContent = item.kind;
        row.append(name, " · " + item.result);
        panel.append(row);
    }
    const note = document.createElement("p");
    note.className = "small";
    note.textContent =
        "JSON and Markdown include the available fingerprints from both checks.";
    panel.append(note);
}
function renderReport(data, prior, restored) {
    report = inspectionReport(data);
    renderRoute(report);
    changes = prior ? imageRecheck(prior, report) : restored;
    renderChanges();
    $("#report-title").textContent = new URL(report.url).hostname;
    $("#checked").textContent =
        "Fetched " +
            new Date(report.checkedAt).toLocaleString() +
            ". No scripts executed.";
    renderFindings();
    inventory();
    renderReview();
    const fixes = report.findings.filter((f) => f.status === "fix").length;
    const passes = report.findings.filter((f) => f.status === "pass").length;
    const imageFailures = report.images.filter((i) => i.status !== "verified").length;
    $("#summary-count").textContent =
        `${fixes} page ${fixes === 1 ? "fix" : "fixes"} · ${imageFailures} share-image ${imageFailures === 1 ? "problem" : "problems"} · ${passes} page checks passed`;
    $("#no-problems").hidden = fixes !== 0;
    $("#passed-label").textContent = `${passes} page checks passed`;
    $("#raw").textContent = JSON.stringify({
        sourceSha: report.sourceSha,
        url: report.url,
        redirects: report.redirects,
        tags: report.tags,
        icons: report.icons,
        identity: report.identity,
        structured: report.structured,
        limits: report.limits,
        imageDeclarations: report.imageDeclarations,
        discovery: report.discovery,
    }, null, 2);
    $("#report").hidden = false;
    $("#empty").hidden = true;
    setStatus("Inspection complete. Export this report or review the findings below.", "complete");
    identity();
    preview();
    renderExpectedImage();
}
function inspectedPage(data) {
    return reportRoute(data)[0] ?? "";
}
function routeChanged() {
    if (!report)
        return;
    const trail = $("#address-trail");
    const hops = trail.querySelectorAll("li").length - 1;
    const summary = trail.querySelector("summary");
    let edited = true;
    try {
        edited = publicUrl($("#url").value).href !== inspectedPage(report);
    }
    catch {
        /* A partial draft also differs. */
    }
    summary.textContent =
        (edited ? "Report for a different URL" : "Checked address") +
            (hops > 0 ? ` · ${hops} redirect${hops === 1 ? "" : "s"}` : "");
    trail.classList.toggle("different", edited);
}
function renderRoute(data) {
    const trail = $("#address-trail"), list = trail.querySelector("ol");
    list.replaceChildren();
    const addresses = reportRoute(data);
    trail.hidden = !addresses.length;
    $("#recheck").disabled = !addresses.length;
    trail.querySelector("p").textContent = addresses.some((url) => url.includes("?"))
        ? "Query values are hidden here. Use URL puts the full address in the form without sending it."
        : "Use URL puts the address in the form without sending it.";
    addresses.forEach((url, index) => {
        const row = document.createElement("li"), label = document.createElement("strong"), address = document.createElement("code"), use = document.createElement("button");
        label.textContent =
            addresses.length === 1
                ? "Inspected page"
                : index === 0
                    ? "Requested page"
                    : index === addresses.length - 1
                        ? "Final page"
                        : "Redirect " + index;
        // A query can contain private values. Keep it out of rendered rows and
        // restore it only into the local input on an explicit click.
        address.textContent = url.includes("?") ? url.split("?")[0] + "?…" : url;
        use.type = "button";
        use.className = "secondary";
        use.textContent = "Use URL";
        use.setAttribute("aria-label", "Use URL for " + label.textContent.toLowerCase());
        use.onclick = () => {
            const input = $("#url");
            input.value = url;
            input.dispatchEvent(new Event("input", { bubbles: true }));
            input.focus();
            input.select();
        };
        row.append(label, address, use);
        list.append(row);
    });
    routeChanged();
    trail.open = trail.classList.contains("different");
}
// Offer the shortcut only on an untouched empty inspection. Keep existing
// drafts and incoming artwork comparisons intact.
const inspectExample = document.querySelector("#inspect-example");
const gallery = document.querySelector("#woodhouse-example");
if (inspectExample && gallery && !handoff) {
    const example = previewHandoff(gallery.hash);
    if (example) {
        const sync = () => {
            inspectExample.hidden = Boolean($("#url").value || report || $("#submit").disabled);
        };
        $("#url").addEventListener("input", sync);
        window.addEventListener("pageshow", sync);
        inspectExample.addEventListener("click", () => {
            if ($("#url").value || report || $("#submit").disabled)
                return;
            $("#url").value = example.page;
            $("#url").dispatchEvent(new Event("input", { bubbles: true }));
            $("#inspect").requestSubmit();
        });
    }
}
$("#url").addEventListener("input", routeChanged);
$("#recheck").addEventListener("click", () => {
    if (!report || $("#submit").disabled)
        return;
    $("#url").value = inspectedPage(report);
});
$("#inspect").addEventListener("submit", async (event) => {
    event.preventDefault();
    const rechecking = event.submitter === $("#recheck");
    const current = ++generation;
    controller?.abort();
    controller = new AbortController();
    // Keep the last successful report so a refused replacement can hand it back.
    const previous = report;
    const previousChanges = changes;
    const includeComparison = $("#include-comparison").checked;
    const previousImage = $("#expected-image").value;
    const previousDigest = $("#expected-image-sha256").value;
    const requested = $("#url").value.trim();
    $("#handoff-note").hidden = true;
    $("#cancel").hidden = false;
    // Leave the on-screen keyboard and make cancellation the next action.
    $("#cancel").focus();
    $("#submit").disabled = true;
    $("#submit").textContent = "Inspecting…";
    setStatus("Reading the public page, site icons and share images…", "reading");
    clearReport();
    rememberPending(true);
    try {
        const response = await fetch("/api/inspect", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                url: requested,
                discovery: $("#discovery").checked,
            }),
            signal: controller.signal,
        });
        const data = await response.json();
        if (current !== generation || leaving)
            return;
        if (!response.ok)
            throw new Error(data &&
                typeof data === "object" &&
                "error" in data &&
                typeof data.error === "string"
                ? data.error
                : "Inspection failed. Retry.");
        if (previous && publicUrl(requested).href === inspectedPage(previous)) {
            $("#expected-image").value = previousImage;
            $("#expected-image-sha256").value = previousDigest;
            $("#include-comparison").checked = includeComparison;
        }
        else if (handoff && requested === handoff.page) {
            $("#expected-image").value = handoff.image;
            $("#expected-image-sha256").value = handoff.sha256 ?? "";
            $("#expected-image-details").open = true;
        }
        renderReport(data, previous);
        renderExpectedImageBytes();
        // An address edit, dialog or deliberate focus change takes precedence.
        if (document.activeElement === $("#cancel") &&
            $("#url").value.trim() === requested) {
            $("#report-title").focus({ preventScroll: true });
            $("#report-title").scrollIntoView({ block: "start" });
        }
        if (!rememberReport(data))
            setStatus("Inspection complete. This report could not be kept for Back navigation. Export it before leaving.");
    }
    catch (cause) {
        const error = cause instanceof Error
            ? cause
            : Error("The inspection failed. Try again.");
        if (current !== generation || leaving)
            return;
        const cancelled = error.name === "AbortError";
        rememberPending(false);
        let message = cancelled
            ? "Inspection cancelled. Use Inspect page to try again."
            : error instanceof TypeError || error instanceof SyntaxError
                ? "Couldn’t load the report. Check your connection and inspect the page again."
                : error.message;
        if (previous) {
            $("#expected-image").value = previousImage;
            $("#expected-image-sha256").value = previousDigest;
            $("#include-comparison").checked = includeComparison;
            renderReport(previous, undefined, previousChanges);
            renderExpectedImageBytes();
            const previousHost = new URL(previous.url).hostname;
            $("#report-title").textContent =
                `Last completed inspection · ${previousHost}`;
            message += ` The last completed report for ${previousHost} is available to export below.`;
        }
        else {
            clearReport();
            $("#empty").hidden = false;
        }
        setStatus(message, cancelled ? "idle" : "failed");
    }
    finally {
        if (current !== generation || leaving)
            return;
        const returnFocus = document.activeElement === $("#cancel") ||
            (controller.signal.aborted && document.activeElement === document.body);
        $("#cancel").hidden = true;
        $("#submit").disabled = false;
        $("#submit").textContent = "Inspect page";
        if (returnFocus)
            (report && rechecking ? $("#recheck") : $("#submit")).focus();
    }
});
$("#export").addEventListener("click", () => {
    if (!report)
        return;
    let json;
    try {
        json = reportJSON(report, $("#expected-image").value, $("#expected-image-sha256").value, changes);
    }
    catch (error) {
        if (!(error instanceof Error))
            throw error;
        setStatus(error.message, "failed");
        return;
    }
    const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "linkcheck-report.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
});
$("#cancel").addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
        event.preventDefault();
        controller?.abort();
    }
});
$("#cancel").addEventListener("click", () => {
    $("#cancel").focus({ preventScroll: true });
    controller?.abort();
});
function renderFindings() {
    if (!report)
        return;
    $("#findings").replaceChildren();
    $("#passed-findings").replaceChildren();
    let shown = 0;
    const filter = $("#finding-filter").value, area = $("#area-filter").value;
    const findings = [...report.findings].sort((a, b) => ({ fix: 0, review: 1, pass: 2 })[a.status] -
        { fix: 0, review: 1, pass: 2 }[b.status]);
    for (const finding of findings) {
        if (finding.status !== "pass" &&
            ((filter !== "all" && finding.status !== filter) ||
                (area !== "all" && finding.category !== area)))
            continue;
        if (finding.status !== "pass")
            shown++;
        const li = document.createElement("li");
        li.dataset.status = finding.status;
        const strong = document.createElement("strong");
        strong.textContent = `${finding.status === "pass" ? "Checked" : finding.status === "fix" ? "Fix" : "Review"} · ${finding.label}`;
        const body = document.createElement("div"), p = document.createElement("p");
        p.textContent = finding.detail;
        body.append(p);
        if (finding.why) {
            const details = document.createElement("details"), summary = document.createElement("summary");
            summary.textContent = "Why it matters and what to do";
            details.append(summary);
            for (const [label, text] of [
                ["Why", finding.why],
                ["Next step", finding.action],
            ]) {
                const paragraph = document.createElement("p"), title = document.createElement("strong");
                title.textContent = label + ": ";
                paragraph.append(title, document.createTextNode(text ?? ""));
                details.append(paragraph);
            }
            const a = document.createElement("a");
            a.href = finding.source ?? "";
            a.textContent = "Official reference";
            details.append(a);
            body.append(details);
        }
        li.append(strong, body);
        $(finding.status === "pass" ? "#passed-findings" : "#findings").append(li);
    }
    const scope = [
        filter === "all" ? "" : filter === "fix" ? "fixes" : "reviews",
        area === "all" ? "" : area.toLowerCase(),
    ]
        .filter(Boolean)
        .join(" · ");
    // "Nothing here" is itself a finding: say what the filter hid instead of
    // leaving an empty list that looks like a failure to load.
    $("#filter-status").textContent =
        shown === 0
            ? `No ${scope || "findings"} to show. Passed checks stay in their own disclosure.`
            : `${shown} ${shown === 1 ? "finding" : "findings"} shown${scope ? ` (${scope})` : ""}. Passed checks remain in their own disclosure.`;
}
for (const selector of ["#finding-filter", "#area-filter"])
    $(selector).addEventListener("change", renderFindings);
function inventory() {
    if (!report)
        return;
    $("#page-inventory").replaceChildren();
    $("#page-outline").replaceChildren();
    for (const [label, value] of [
        ["Title characters", report.textLengths?.title],
        ["Description characters", report.textLengths?.description],
        ["HTML bytes", report.htmlBytes],
        ["HTML images", report.contentImages?.total],
        ["Ordered share declarations", report.imageDeclarations?.length],
    ]) {
        const dt = document.createElement("dt"), dd = document.createElement("dd");
        dt.textContent = String(label);
        dd.textContent = String(value ?? "Not inspected");
        $("#page-inventory").append(dt, dd);
    }
    for (const heading of report.headings || []) {
        const li = document.createElement("li");
        li.textContent = `H${heading.level} · ${heading.text || "Empty heading"}`;
        $("#page-outline").append(li);
    }
    $("#discovery-evidence").textContent =
        report.discovery?.status === "not-requested"
            ? "Discovery was not requested. Tick the optional check and inspect again to read robots.txt and one sitemap."
            : JSON.stringify(report.discovery, null, 2);
}
function resetCopy() {
    $("#copy-status").textContent = "";
    $("#copy-help").textContent = "";
    return ++copyAttempt;
}
function renderReview() {
    resetCopy();
    const include = $("#include-comparison").checked;
    $("#recheck").disabled = $("#export").disabled;
    // Without comparison, local edits cannot change the current report's text.
    // Still invalidate pending clipboard feedback and sync the recheck button.
    if (report && !include && plainReviewFor === report)
        return;
    plainReviewFor = undefined;
    const preview = $("#agent-review");
    $("#copy").disabled = true;
    if (!report || (include && $("#export").disabled)) {
        preview.textContent = report ? "Waiting for the image fingerprint…" : "";
        return;
    }
    try {
        preview.textContent = agentReview(report, include, $("#expected-image").value, $("#expected-image-sha256").value, changes);
        if (!include)
            plainReviewFor = report;
        $("#copy").disabled = false;
    }
    catch {
        preview.textContent =
            "This report is too large to copy. Save the readable report instead.";
    }
}
$("#copy").addEventListener("click", async () => {
    if (!report)
        return;
    const copiedReport = report;
    const inspection = generation;
    const attempt = resetCopy();
    const isCurrentCopy = () => !leaving &&
        report === copiedReport &&
        generation === inspection &&
        copyAttempt === attempt;
    try {
        await navigator.clipboard.writeText($("#agent-review").textContent ?? "");
        if (!isCurrentCopy())
            return;
        $("#copy-status").textContent =
            "Agent review copied. Your agent still needs permission to act.";
    }
    catch {
        if (!isCurrentCopy())
            return;
        $("#agent-review-details").open = true;
        $("#agent-review-details").scrollIntoView({ block: "start" });
        const preview = $("#agent-review");
        preview.focus({ preventScroll: true });
        const selection = window.getSelection();
        selection?.selectAllChildren(preview);
        $("#copy-help").textContent =
            selection && selection.toString() === preview.textContent
                ? "Copy the selected review with your browser."
                : "Select the review below and copy it.";
    }
});
$("#markdown").addEventListener("click", () => {
    if (!report)
        return;
    const url = URL.createObjectURL(new Blob([
        reportMarkdown(report, $("#expected-image").value, $("#expected-image-sha256").value, changes),
    ], {
        type: "text/markdown",
    }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "linkcheck-report.md";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
});
const interruptionMessage = "The inspection was interrupted when you left.";
const priorInspection = restoredInspection();
if (priorInspection.report) {
    renderReport(priorInspection.report);
    const restoredMessage = priorInspection.pending
        ? `${interruptionMessage} The last completed report is available below.`
        : "Restored the previous report in this tab. No inspection was rerun.";
    setStatus(priorInspection.draftOmitted
        ? `${restoredMessage} The last URL was not retained; enter a public URL without credentials.`
        : restoredMessage);
}
else if (priorInspection.draftOmitted) {
    setStatus("That draft could not be retained safely. Enter a public URL without credentials, up to 2048 characters.", "idle");
}
else if (priorInspection.pending) {
    setStatus(`${interruptionMessage} Your URL is retained; inspect again when ready.`, "idle");
}
if (priorInspection.pending)
    rememberPending(false);
if (handoff && !priorInspection.report && !priorInspection.pending) {
    // A cleared field is also a choice. Only seed a fresh history entry.
    if (!priorInspection.restoredDraft && !priorInspection.draftOmitted)
        $("#url").value = handoff.page;
    if (handoff.sha256)
        $("#handoff-note").textContent =
            "Inspect this page to compare the image address and SHA-256 fingerprint with the supplied artwork.";
    const syncHandoff = () => {
        $("#handoff-note").hidden =
            $("#url").value.trim() !== handoff.page || !!report;
    };
    syncHandoff();
    $("#url").addEventListener("input", syncHandoff);
}
// Mark a same-tab departure before the browser aborts the pending request.
// The footer and launcher are both ways to leave this document.
document.addEventListener("click", (event) => {
    if (!$("#submit").disabled ||
        event.defaultPrevented ||
        event.button !== 0 ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey)
        return;
    const link = event.target instanceof Element
        ? event.target.closest("a[href]")
        : null;
    if (!link ||
        link.hasAttribute("download") ||
        (link.target && link.target !== "_self"))
        return;
    const destination = new URL(link.href, location.href);
    if (destination.protocol !== "https:" && destination.protocol !== "http:")
        return;
    if (destination.href.split("#")[0] === location.href.split("#")[0])
        return;
    leaving = true;
    rememberPending(true);
});
window.addEventListener("pageshow", (event) => {
    leaving = false;
    if (!event.persisted || !$("#submit").disabled)
        return;
    generation++;
    controller?.abort();
    $("#cancel").hidden = true;
    $("#submit").disabled = false;
    $("#submit").textContent = "Inspect page";
    const prior = restoredInspection();
    if (prior.report)
        renderReport(prior.report);
    const recovery = prior.report
        ? "The last completed report is available below."
        : "Inspect again when ready.";
    setStatus(`${interruptionMessage} ${recovery}`, "idle");
    rememberPending(false);
});
window.addEventListener("pagehide", (event) => {
    if (!event.persisted)
        previewImages.clear();
});
