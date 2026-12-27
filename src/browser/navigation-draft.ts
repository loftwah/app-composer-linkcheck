import {
  inspectionReport,
  type InspectionReport,
} from "./inspection-report.js";
import { publicUrl } from "./public-url.js";
// MIT. Tab-history recovery for public inspection data. No HTML snapshots,
// credentials, persistent browser storage, network retries or background work.
type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
const property = "composerLinkcheckDraft";
const record = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value);
const text = (value: unknown, max = 8192): value is string =>
  typeof value === "string" && value.length <= max;
function publicURL(value: unknown): value is string {
  if (!text(value, 2048)) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
}
// Incomplete and cleared drafts are inert form text, not fetch targets. Never
// retain URL user-info, including a partially typed credential-bearing URL.
function draftText(value: unknown): string | null {
  if (!text(value, 2048) || /^[a-z][a-z0-9+.-]*:\/\/[^/?#]*@/i.test(value))
    return null;
  try {
    const parsed = new URL(value);
    if (parsed.username || parsed.password) return null;
    try {
      return publicUrl(value).href;
    } catch {
      return null;
    }
  } catch {
    /* Partial draft. */
  }
  return value;
}
function jsonData(value: unknown, depth = 0): value is Json {
  if (depth > 10) return false;
  if (value === null || typeof value === "boolean") return true;
  if (typeof value === "number") return Number.isFinite(value);
  if (typeof value === "string") return value.length <= 65536;
  if (Array.isArray(value))
    return (
      value.length <= 1000 && value.every((item) => jsonData(item, depth + 1))
    );
  return (
    record(value) &&
    Object.keys(value).length <= 256 &&
    Object.entries(value).every(
      ([key, item]) =>
        key !== "__proto__" &&
        key !== "constructor" &&
        key !== "prototype" &&
        jsonData(item, depth + 1),
    )
  );
}
// Validate every shape/URL the existing renderer reads as a control or image.
// Other bounded evidence remains inert JSON displayed with textContent.
export function validatedReport(value: unknown): InspectionReport | null {
  try {
    if (
      new TextEncoder().encode(JSON.stringify(value)).length > 256 * 1024 ||
      !record(value) ||
      !jsonData(value)
    )
      return null;
    if (
      value.contract !== 1 ||
      value.kind !== "page-inspection" ||
      !publicURL(value.url) ||
      !text(value.checkedAt, 64) ||
      !Number.isFinite(Date.parse(value.checkedAt)) ||
      !text(value.sourceSha, 40) ||
      !/^[a-f0-9]{40}$/.test(value.sourceSha) ||
      !text(value.title) ||
      !text(value.description) ||
      !record(value.tags) ||
      !Array.isArray(value.findings) ||
      value.findings.length > 80 ||
      !Array.isArray(value.images) ||
      value.images.length > 80
    )
      return null;
    if (value.canonical && !publicURL(value.canonical)) return null;
    if (
      !Object.values(value.tags).every(
        (values) => Array.isArray(values) && values.every((item) => text(item)),
      )
    )
      return null;
    if (
      !value.findings.every(
        (finding) =>
          record(finding) &&
          typeof finding.status === "string" &&
          ["pass", "fix", "review"].includes(finding.status) &&
          text(finding.label) &&
          text(finding.detail) &&
          ["category", "priority", "why", "action"].every(
            (key) => finding[key] === undefined || text(finding[key]),
          ) &&
          (finding.source === undefined || publicURL(finding.source)),
      )
    )
      return null;
    const image = (item: unknown) =>
      record(item) &&
      text(item.kind, 200) &&
      text(item.status, 80) &&
      (item.message === undefined || text(item.message)) &&
      (item.url === undefined || publicURL(item.url)) &&
      ["width", "height", "bytes"].every(
        (key) =>
          item[key] === undefined ||
          (typeof item[key] === "number" &&
            Number.isFinite(item[key]) &&
            item[key] >= 0),
      ) &&
      (item.type === undefined || text(item.type, 200));
    if (!value.images.every(image)) return null;
    if (
      value.identity !== undefined &&
      (!record(value.identity) ||
        !Array.isArray(value.identity.icons) ||
        !value.identity.icons.every(image) ||
        !record(value.identity.manifest) ||
        !text(value.identity.manifest.status, 80) ||
        (value.identity.manifest.name !== undefined &&
          !text(value.identity.manifest.name)))
    )
      return null;
    if (
      value.headings !== undefined &&
      (!Array.isArray(value.headings) ||
        !value.headings.every(
          (heading) =>
            record(heading) &&
            typeof heading.level === "number" &&
            text(heading.text),
        ))
    )
      return null;
    return inspectionReport(JSON.parse(JSON.stringify(value)));
  } catch {
    return null;
  }
}
function entry(): Record<string, unknown> | null {
  try {
    const state: unknown = history.state;
    return record(state) && record(state[property]) ? state[property] : null;
  } catch {
    return null;
  }
}
function update(patch: Record<string, unknown>) {
  try {
    const state: unknown = history.state;
    history.replaceState(
      {
        ...(record(state) ? state : {}),
        [property]: { ...(entry() ?? {}), version: 1, ...patch },
      },
      "",
    );
    return true;
  } catch {
    /* History capacity/permission failure cannot interrupt inspection. */
    return false;
  }
}
export function rememberReport(report: unknown): boolean {
  const safe = validatedReport(report);
  const stored = update({ report: safe, pending: false });
  return safe !== null && stored;
}
// A pending or refused replacement must not discard the last good report.
// Keeping it in the tab entry lets an interrupted or failed attempt still
// restore the earlier, truthfully dated inspection and its export.
export function rememberPending(pending: boolean) {
  update({ pending });
}
let restoredDraft = false;
export function restoredInspection(): {
  restoredDraft: boolean;
  report: InspectionReport | null;
  pending: boolean;
  draftOmitted: boolean;
} {
  const saved = entry();
  return {
    restoredDraft,
    report: saved?.version === 1 ? validatedReport(saved.report) : null,
    pending: saved?.version === 1 && saved.pending === true,
    draftOmitted: saved?.version === 1 && saved.draftOmitted === true,
  };
}
(() => {
  if (typeof document === "undefined") return;
  const url = document.querySelector<HTMLInputElement>("#url");
  const discovery = document.querySelector<HTMLInputElement>("#discovery");
  if (!url || !discovery) return;
  const saved = entry();
  if (
    saved?.version === 1 &&
    draftText(saved.url) !== null &&
    typeof saved.discovery === "boolean"
  ) {
    restoredDraft = true;
    url.value = String(saved.url);
    discovery.checked = saved.discovery;
  }
  function remember() {
    if (!url || !discovery) return;
    const draft = draftText(url.value);
    update({
      url: draft ?? "",
      discovery: discovery.checked,
      draftOmitted: draft === null,
    });
  }
  url.addEventListener("input", remember);
  discovery.addEventListener("change", remember);
  window.addEventListener("pagehide", remember);
})();
