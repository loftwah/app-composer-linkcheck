// Generated from checked TypeScript; edit src/browser or src/publisher.mts. MIT.
// MIT. UI data contracts shared by rendering, export and tab-history recovery.
import { imageSha256, publicUrl } from "./public-url.js";
export { compareShareImage, compareShareImageBytes } from "./public-url.js";
const object = (value) => !!value && typeof value === "object" && !Array.isArray(value);
const https = (value) => {
    if (typeof value !== "string")
        return false;
    try {
        const url = new URL(value);
        return url.protocol === "https:" && !url.username && !url.password;
    }
    catch {
        return false;
    }
};
const optionalText = (value, keys) => keys.every((key) => value[key] === undefined || typeof value[key] === "string");
const optionalNumber = (value, keys) => keys.every((key) => value[key] === undefined ||
    (typeof value[key] === "number" &&
        Number.isFinite(value[key]) &&
        value[key] >= 0));
function image(value) {
    return (object(value) &&
        typeof value.kind === "string" &&
        typeof value.status === "string" &&
        optionalText(value, ["message", "type"]) &&
        optionalNumber(value, ["width", "height", "bytes"]) &&
        (value.sha256 === undefined || Boolean(imageSha256(value.sha256))) &&
        (value.url === undefined || https(value.url)) &&
        (value.status !== "verified" || https(value.url)));
}
// This checks renderer shapes, not the smaller history quota. Large valid reports
// remain usable/exportable even when they cannot be retained for Back navigation.
export function inspectionReport(value) {
    if (!object(value) ||
        value.contract !== 1 ||
        value.kind !== "page-inspection" ||
        !https(value.url) ||
        typeof value.sourceSha !== "string" ||
        !/^[a-f0-9]{40}$/.test(value.sourceSha) ||
        typeof value.checkedAt !== "string" ||
        typeof value.title !== "string" ||
        typeof value.description !== "string" ||
        !object(value.tags) ||
        !Object.values(value.tags).every((values) => Array.isArray(values) &&
            values.every((item) => typeof item === "string")) ||
        !Array.isArray(value.images) ||
        !value.images.every(image) ||
        !Array.isArray(value.findings) ||
        !value.findings.every((f) => object(f) &&
            typeof f.status === "string" &&
            ["pass", "fix", "review"].includes(f.status) &&
            typeof f.label === "string" &&
            typeof f.detail === "string" &&
            optionalText(f, ["category", "priority", "why", "action"]) &&
            (f.source === undefined || https(f.source))))
        throw Error("The inspection response could not be read. Inspect the page again.");
    if (value.canonical !== undefined && typeof value.canonical !== "string")
        throw Error("The inspection canonical evidence could not be read.");
    if (value.identity !== undefined &&
        (!object(value.identity) ||
            !Array.isArray(value.identity.icons) ||
            !value.identity.icons.every(image) ||
            !object(value.identity.manifest) ||
            typeof value.identity.manifest.status !== "string" ||
            !optionalText(value.identity.manifest, ["name"])))
        throw Error("The inspection identity evidence could not be read.");
    if (value.headings !== undefined &&
        (!Array.isArray(value.headings) ||
            !value.headings.every((h) => object(h) &&
                typeof h.level === "number" &&
                typeof h.text === "string")))
        throw Error("The inspection outline could not be read.");
    for (const [key, fields] of [
        ["textLengths", ["title", "description"]],
        ["contentImages", ["total"]],
    ]) {
        if (value[key] !== undefined &&
            (!object(value[key]) || !optionalNumber(value[key], [...fields])))
            throw Error("The inspection inventory could not be read.");
    }
    if (!optionalNumber(value, ["htmlBytes"]) ||
        (value.imageDeclarations !== undefined &&
            (!Array.isArray(value.imageDeclarations) ||
                !value.imageDeclarations.every((i) => object(i) && optionalText(i, ["alt"])))) ||
        (value.discovery !== undefined &&
            (!object(value.discovery) || !optionalText(value.discovery, ["status"]))))
        throw Error("The inspection evidence could not be read.");
    return value;
}
// Compare only successful inspections of the same original request. Keep the
// prior report, including its metadata and addresses, out of the new export.
export function imageRecheck(before, after) {
    const request = (r) => r.requestedUrl ?? r.url;
    const address = (value) => {
        if (typeof value !== "string")
            return;
        try {
            return publicUrl(value).href;
        }
        catch {
            return;
        }
    };
    const original = address(request(before));
    if (!original ||
        original !== address(request(after)) ||
        !Number.isFinite(Date.parse(before.checkedAt)))
        return;
    const images = ["Open Graph", "X / Twitter"].map((kind) => {
        const observation = (r) => {
            const img = r.images.find((i) => i.kind === kind);
            if (img?.status !== "verified")
                return {};
            return {
                url: address(img.url),
                declared: address(img.declared),
                sha256: imageSha256(img.sha256),
            };
        };
        const prior = observation(before);
        const current = observation(after);
        const sameUrl = prior.url && current.url ? prior.url === current.url : null;
        const sameBytes = prior.sha256 && current.sha256 ? prior.sha256 === current.sha256 : null;
        const content = sameUrl === null || sameBytes === null
            ? "Both checks need a verified image URL and fingerprint to compare."
            : sameUrl
                ? sameBytes
                    ? "Same image URL and bytes."
                    : "New bytes at the same URL. A versioned image URL can help distinguish the replacement."
                : sameBytes
                    ? "New image URL, identical bytes."
                    : "Both the image URL and bytes changed.";
        const declaredChanged = prior.declared && current.declared
            ? prior.declared !== current.declared
            : null;
        const fallback = (r) => kind === "X / Twitter" && !r.tags["twitter:image"]?.[0];
        const result = [
            content,
            declaredChanged && sameUrl
                ? "The declared URL changed but resolves to the same address."
                : "",
            fallback(after) && current.url
                ? "Using the Open Graph fallback."
                : fallback(before) && prior.url && !fallback(after) && current.url
                    ? "An explicit X image replaced the Open Graph fallback."
                    : "",
        ]
            .filter(Boolean)
            .join(" ");
        return {
            kind,
            declaredChanged,
            sameUrl,
            sameBytes,
            result,
            previousSha256: prior.sha256,
            currentSha256: current.sha256,
        };
    });
    return {
        previousCheck: new Date(before.checkedAt).toISOString(),
        finalPageChanged: before.url !== after.url,
        images,
    };
}
// Only offer addresses the URL form can use. A partial report can still show
// its final page, but never treat an unverified intermediate hop as a target.
export function reportRoute(report) {
    let final;
    try {
        final = publicUrl(report.url).href;
    }
    catch {
        return [];
    }
    if (typeof report.requestedUrl !== "string")
        return [final];
    try {
        const first = publicUrl(report.requestedUrl).href;
        const redirects = report.redirects;
        if (!Array.isArray(redirects) || !redirects.length || redirects.length > 3)
            return [final];
        const hops = redirects.map((hop) => publicUrl(hop).href);
        return hops.at(-1) === final ? [first, ...hops] : [final];
    }
    catch {
        return [final];
    }
}
