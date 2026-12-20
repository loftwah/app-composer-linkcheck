// Generated from checked TypeScript; edit src/browser or src/publisher.mts. MIT.
// Saved reports are observations only. Never render their links, load images,
// use their comparisons, or merge them into the current export or tab history.
import { inspectionReport, imageRecheck, } from "./inspection-report.js";
import { publicUrl } from "./public-url.js";
const cap = 65536;
const invalid = "Choose a full Link Check JSON report. Shortened exports lack the page details needed here.";
// An explicit empty array means a direct response. Older reports may have
// no trail at all. Never infer a direct response from a missing field.
function route(record) {
    if (record?.redirects === undefined)
        return [];
    const hops = record.redirects;
    if (!Array.isArray(hops) || hops.length > 3 || !record.url)
        throw Error(invalid);
    try {
        const final = publicUrl(record.url).href;
        if (!hops.length) {
            const start = record.requestedUrl ?? record.declared;
            if (typeof start === "string" && publicUrl(start).href !== final)
                throw Error(invalid);
            return ["Direct response"];
        }
        const addresses = hops.map((hop) => publicUrl(hop).href);
        if (addresses.at(-1) !== final)
            throw Error(invalid);
        return addresses.map((url, i) => `${i + 1}. ${url}`);
    }
    catch {
        throw Error(invalid);
    }
}
export function compareSnapshot(text, current) {
    let saved;
    try {
        if (new Blob([text]).size > cap)
            throw Error();
        saved = inspectionReport(JSON.parse(text));
        if (!Number.isFinite(Date.parse(saved.checkedAt)) ||
            saved.exportNote !== undefined)
            throw Error();
        publicUrl(saved.url);
        if (saved.requestedUrl !== undefined &&
            typeof saved.requestedUrl !== "string")
            throw Error();
    }
    catch {
        throw Error(invalid);
    }
    const image = imageRecheck(saved, current);
    if (!image)
        throw Error("Choose a report for the same requested page, including its path and query.");
    const changes = [];
    let compared = 0;
    function compare(group, label, saved = [], current = []) {
        compared++;
        if (JSON.stringify(saved) !== JSON.stringify(current))
            changes.push({ group, label, saved, current });
    }
    const value = (v) => v === undefined ? [] : [String(v)];
    for (const [key, label] of [
        ["url", "Final address"],
        ["title", "Title"],
        ["description", "Description"],
        ["canonical", "Canonical"],
        ["htmlBytes", "HTML bytes"],
    ]) {
        compare("Page", label, value(saved[key]), value(current[key]));
    }
    if (saved.redirects !== undefined || current.redirects !== undefined)
        compare("Page", "Redirects", route(saved), route(current));
    const tagNames = new Set([
        ...Object.keys(saved.tags),
        ...Object.keys(current.tags),
    ]);
    for (const name of tagNames) {
        if (!/^(og:|twitter:|robots$|theme-color$|viewport$)/i.test(name))
            continue;
        compare("Metadata", name, Object.hasOwn(saved.tags, name) ? saved.tags[name] : [], Object.hasOwn(current.tags, name) ? current.tags[name] : []);
    }
    for (const { kind } of image.images) {
        const a = saved.images.find((i) => i.kind === kind);
        const b = current.images.find((i) => i.kind === kind);
        if (a?.redirects !== undefined || b?.redirects !== undefined)
            compare(kind, "Redirects", route(a), route(b));
        for (const [key, label] of [
            ["status", "Result"],
            ["type", "Media type"],
            ["bytes", "Image bytes"],
            ["url", "Resolved URL"],
            ["sha256", "SHA-256"],
            ["width", "Width"],
            ["height", "Height"],
        ]) {
            if (a?.[key] !== undefined || b?.[key] !== undefined)
                compare(kind, label, value(a?.[key]), value(b?.[key]));
        }
    }
    function checks(r) {
        const groups = new Map();
        for (const f of r.findings) {
            const statuses = groups.get(f.label) ?? [];
            statuses.push(f.status);
            groups.set(f.label, statuses);
        }
        return groups;
    }
    const a = checks(saved), b = checks(current);
    for (const name of new Set([...a.keys(), ...b.keys()]))
        compare("Check", name, a.get(name)?.sort(), b.get(name)?.sort());
    return {
        kind: "linkcheck-comparison",
        contract: 1,
        requestedUrl: current.requestedUrl ?? current.url,
        saved: { checkedAt: saved.checkedAt, sourceSha: saved.sourceSha },
        current: { checkedAt: current.checkedAt, sourceSha: current.sourceSha },
        compared,
        changes,
        images: image.images,
    };
}
export function snapshotPanel(active) {
    const panel = document.querySelector("#snapshot");
    const file = document.querySelector("#snapshot-file");
    const result = document.querySelector("#snapshot-result");
    const status = document.querySelector("#snapshot-status");
    const clear = document.querySelector("#snapshot-clear");
    const save = document.querySelector("#snapshot-save");
    let sequence = 0;
    function reset(keepFile = false) {
        sequence++;
        if (!keepFile)
            file.value = "";
        result.replaceChildren();
        status.textContent = "";
        clear.hidden = save.hidden = true;
        save.onclick = null;
    }
    clear.onclick = () => {
        reset();
        file.focus();
    };
    file.onchange = async () => {
        const current = active();
        const source = file.files?.[0];
        if (!source || !current)
            return;
        reset(true);
        clear.hidden = false;
        const id = sequence;
        if (!source.size || source.size > cap) {
            status.textContent = "Choose a Link Check JSON file up to 64 KiB.";
            return;
        }
        try {
            const text = await source.text();
            if (id !== sequence || active() !== current)
                return;
            const data = compareSnapshot(text, current);
            const count = data.changes.length;
            status.textContent =
                count === 0
                    ? "No differences in the " + data.compared + " items compared."
                    : count === 1
                        ? "1 difference across " + data.compared + " items."
                        : count + " of " + data.compared + " items differ.";
            function line(text, tag = "p") {
                const element = document.createElement(tag);
                element.textContent = text;
                return element;
            }
            const date = (v) => new Date(v).toLocaleString();
            result.append(line("Saved · " + date(data.saved.checkedAt)), line("Current · " + date(data.current.checkedAt)));
            if (data.saved.sourceSha !== data.current.sourceSha)
                result.append(line("The inspector version changed between reports. Check results can change even if the page stays the same.", "small"));
            for (const i of data.images)
                result.append(line(i.kind + " · " + i.result));
            for (const item of data.changes) {
                const row = document.createElement("div");
                row.append(line(item.group + " · " + item.label, "strong"));
                for (const [title, values] of [
                    ["Saved", item.saved],
                    ["Current", item.current],
                ]) {
                    const cell = document.createElement("div");
                    cell.append(line(title, "small"));
                    if (!values.length)
                        cell.append(line("Not recorded"));
                    for (const v of values)
                        cell.append(line(v || "(empty)", "bdi"));
                    row.append(cell);
                }
                result.append(row);
            }
            save.hidden = false;
            save.onclick = () => {
                const link = document.createElement("a");
                const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2) + "\n"], {
                    type: "application/json",
                }));
                link.href = url;
                link.download = "linkcheck-comparison.json";
                link.click();
                setTimeout(() => URL.revokeObjectURL(url), 1000);
            };
        }
        catch (error) {
            if (id === sequence)
                status.textContent = error instanceof Error ? error.message : invalid;
        }
    };
    return () => {
        reset();
        panel.open = false;
    };
}
