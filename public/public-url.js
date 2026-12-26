// Generated from checked TypeScript; edit src/browser or src/publisher.mts. MIT.
// MIT. URL syntax policy shared by the hosted inspector and report consumers.
// This is not a DNS or network check; fetching also requires public egress.
export function publicUrl(input) {
    if (typeof input !== "string" ||
        input.length > 2048 ||
        /[\u0000-\u0020\\]/.test(input))
        throw Error("Enter a complete public HTTPS URL without spaces or credentials.");
    let url;
    try {
        url = new URL(input);
    }
    catch {
        throw Error("Enter a complete HTTPS URL.");
    }
    url.hash = "";
    url.hostname = url.hostname.replace(/\.$/, "");
    const host = url.hostname;
    if (url.protocol !== "https:" ||
        url.port ||
        url.username ||
        url.password ||
        !host.includes(".") ||
        host.length > 253 ||
        /^[\d.]+$/.test(host) ||
        host.includes(":") ||
        host
            .split(".")
            .some((label) => !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label)) ||
        /(?:^|\.)(?:localhost|local|internal|invalid|test|example|onion|home|lan|corp|intranet|arpa)$/.test(host))
        throw Error("Use a public HTTPS hostname. Local addresses, IP addresses, credentials and custom ports are not supported.");
    let path = url.pathname;
    try {
        for (let depth = 0; depth < 3 && /%[a-f0-9]{2}/i.test(path); depth++)
            path = decodeURIComponent(path);
    }
    catch {
        throw Error("The URL contains an invalid encoded path.");
    }
    if (/%[a-f0-9]{2}/i.test(path) ||
        /[\u0000-\u001f\\]/.test(path) ||
        /\/(?:_emdash|api|admin|studio|owner|private)(?:\/|$)/i.test(path))
        throw Error("Choose a public page rather than a private, administrative or API path.");
    for (const key of url.searchParams.keys()) {
        const normalized = key.replace(/[^a-z0-9]/gi, "").toLowerCase();
        if (/(?:token|password|passwd|passphrase|secret|signature|credentials?|apikey|sessionid)$/.test(normalized) ||
            /^(?:auth|authorization|session|key|code|sig|pwd)$/.test(normalized) ||
            /(?:^|[_-])(?:token|secret|password|passphrase|auth|authorization|session|signature|credential|apikey|api-key|key|code|sig)(?:$|[_-])/i.test(key))
            throw Error("Remove credentials, access tokens and signed/private query parameters before inspecting a page.");
    }
    return url;
}
/** A public preview handoff only pre-fills the existing inspection. */
export function previewHandoff(fragment) {
    const prefix = "#preview?";
    if (!fragment.startsWith(prefix) || fragment.length > 16_384)
        return null;
    const params = new URLSearchParams(fragment.slice(prefix.length));
    const pages = params.getAll("page");
    const images = params.getAll("image");
    if (pages.length !== 1 || images.length !== 1)
        return null;
    try {
        const fingerprints = params.getAll("sha256");
        const sha256 = imageSha256(fingerprints[0]);
        if (fingerprints.length > 1 || (fingerprints.length && !sha256))
            return null;
        return {
            page: publicUrl(pages[0]).href,
            image: publicUrl(images[0]).href,
            ...(sha256 ? { sha256 } : {}),
        };
    }
    catch {
        return null;
    }
}
function imageAddress(value) {
    if (typeof value !== "string")
        return undefined;
    try {
        return publicUrl(value.trim()).href;
    }
    catch {
        return undefined;
    }
}
export function compareShareImage(report, input) {
    const expected = imageAddress(input);
    if (!expected)
        return null;
    const images = ["Open Graph", "X / Twitter"].map((kind) => {
        const image = report.images.find((entry) => entry.kind === kind);
        const declared = imageAddress(image?.declared);
        const resolved = image?.status === "verified" ? imageAddress(image.url) : undefined;
        const fallback = kind === "X / Twitter" && !report.tags["twitter:image"]?.[0];
        const status = !resolved
            ? "unobserved"
            : resolved === expected
                ? "match"
                : declared === expected
                    ? "redirected"
                    : "mismatch";
        const result = {
            unobserved: "Image could not be verified",
            match: "Matches expected URL",
            redirected: "Expected URL redirects to a different image address",
            mismatch: "Different image URL",
        }[status];
        return {
            label: fallback ? kind + " (Open Graph fallback)" : kind,
            status,
            result,
            declared,
            resolved,
        };
    });
    return { expected, images };
}
export function imageSha256(value) {
    if (typeof value !== "string")
        return undefined;
    const digest = value.trim();
    return /^[a-f0-9]{64}$/i.test(digest) ? digest.toLowerCase() : undefined;
}
export function compareShareImageBytes(report, input) {
    const expected = imageSha256(input);
    if (!expected)
        return null;
    return {
        expected,
        images: ["Open Graph", "X / Twitter"].map((kind) => {
            const image = report.images.find((entry) => entry.kind === kind);
            const observed = image?.status === "verified" ? imageSha256(image.sha256) : undefined;
            return {
                kind,
                result: !observed
                    ? "Image fingerprint unavailable"
                    : observed === expected
                        ? "Image bytes match"
                        : "Image bytes differ",
            };
        }),
    };
}
// Hash only the selected bytes. No decoding, object URLs, network or file metadata.
export async function originalFingerprint(file) {
    if (!file.size || file.size > 16 * 1024 * 1024)
        return null;
    const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
    return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}
