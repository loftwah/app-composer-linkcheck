# Inspect a link in light, dark or Solid

[Open Link Check](https://share.loftwah.com/) · [Live identity](https://share.loftwah.com/build.json) · [Interaction recording](inspection.webm) · [Issue #60](https://github.com/loftwah/app-composer-linkcheck/issues/60)

The release on 20 December 2026 made Solid available before the first inspection. Its setting stays in sync with the report and survives a reload when storage is available. A connection failure leaves the last completed report available with its original date and URL.

| Screen | Before 68ac130 | After 23dd803 |
| --- | --- | --- |
| Chromium 1440 × 844, dark | [Entry](baseline-1440-dark.jpg) | [Entry](live-1440-dark.jpg) |
| WebKit 390 × 844, light | [Preview](baseline-390-light-preview.jpg) | [Preview](live-390-light-preview.jpg) |

[Solid](solid.jpg) · [Missing image fixture](missing.png) · [Earlier measurements](baseline.json) · [Released measurements](live.json) · [Contrast and recheck](contrast.json)

The first part of the 11-second recording uses the public redirect at https://share.loftwah.com/index.html. The second request pauses in a browser fixture so the operator can cancel it. The final page with a missing image is fictional. Nothing was posted to a sharing service.

## Current surface inventory

Link Check is a standalone public inspector. The Maestro catalogue opens the same URL. There is no separate mounted UI or authenticated editor. The batch operator uses a command line.

| Surface | Material and checked behaviour |
| --- | --- |
| Root, index.html redirect and #preview handoff | Brand, Source, keyboard skip, theme, Apps with search, filters, scrolling results, no matches, Close and Escape. Wait for the dialog’s close event and collapsed state before typing. The menu uses a near-opaque background over moving content. |
| Entry and empty state | Public URL, Inspect page, optional robots and sitemap checks, limits, Solid, Woodhouse example, Composer review and illustration with video controls. A malformed URL stays in the form. A shared comparison populates fields without requesting the supplied image. |
| Pending and failed checks | Focus moves to Cancel. Pointer cancellation and Escape recover. Missing preview, refusal, timeout, interrupted connection and late responses preserve the last valid result or return to the example. A new edit keeps focus. Warnings have an opaque background. |
| Result and addresses | Heading, counts, preview and checks shortcuts, Edit URL, address trail, selectable long addresses and Use URL. Choosing the final address restored it without another inspection. No floating toolbar covers the result. |
| Identity and preview | Icon, title, description, canonical, metadata, four preview shapes, dimensions, verification and missing image. Opaque content separates text from the image. The preview select measured 23 px in WebKit before and 48 px after. |
| Comparison and recheck | Expected image URL, local original, fingerprint, include checkbox, jump to comparison and recheck. The empty file was refused. The published original matched both Open Graph and X bytes. Rechecking preserved both matches. The file stayed local. |
| Prior report | Compare saved JSON, changed redirects and image path, save comparison and clear. An older title containing markup stayed text. |
| Findings and evidence | Show and area filters, empty results, explanation and pass disclosures, inventory, outline, discovery text, raw metadata, agent review and platform guidance. Opaque source panels stay outside the glass controls. |
| Report and footer actions | Copy review, exact manual selection on clipboard refusal, Markdown, JSON, review link, Solid, public page link and native share when available. A cancelled share stub received only the public URL. |

## Evidence

Released [23dd803](https://github.com/loftwah/app-composer-linkcheck/commit/23dd8031e2bb4c444b2e9e38724bf0a65b332767) on Worker 16ead213-b061-49e4-991e-988a48a79638. The guard passed 163 checks and verified live source and sharing. All 24 focused inspection tests passed. An independent browser driver used fresh Chromium 1440 and WebKit 390 sessions, switched Solid, inspected the public redirect, changed the preview and both filters, reopened the exported JSON and verified the source and path. Neither viewport overflowed.

The design review used Woodhouse guidance and Impeccable 4.8.0 on the existing product and design files. It caught the small WebKit picker and the missing entry control. The repeat used the same browser builds and content. The three 49-interval scroll samples per viewport had median frame intervals of 16.7 ms in Chromium and 15 ms in WebKit, before and after. No sampled interval exceeded 34 ms. These short runs cannot establish physical device performance.

The browser supplied the computed foreground colour. The test hid glyph fill, sampled actual pixels from the same label box and compared relative luminance. The Inspect button measured 5.61 to 1. Changing the rendered preview image to all white and then all black left the hostname at or above 5.56 to 1. The Apps heading over the image and scrolled menu stayed at or above 6.12 to 1. These are sampled controls. No text was drawn directly over the image.

Chromium showed blur on eligible groups. WebKit in this run used the opaque fallback. Forced colours, increased contrast, reduced transparency, reduced motion, 200% root text, 195 px reflow, touch, focus restoration and accessible names were checked. These checks use browser emulation and the accessibility tree. Physical phones, a spoken screen-reader session, native share sheets and native social previews remain unverified.

Run the following from the repository with Playwright available or PLAYWRIGHT_MODULE set to an installed entry point. The browser tests supply controlled responses for failure cases.

```sh
pnpm check
pnpm test:inspection
node tests/glass.browser.mjs https://share.loftwah.com
node tests/inspection-focus.browser.mjs https://share.loftwah.com
node tests/review-copy.browser.mjs https://share.loftwah.com
```
