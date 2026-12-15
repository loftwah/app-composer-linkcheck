# Reaching an inspection by keyboard

[Open Link Check](https://share.loftwah.com/) · [Issue #60](https://github.com/loftwah/app-composer-linkcheck/issues/60) · [Browser check](../../tests/inspection-focus.browser.mjs)

Enter a public page URL and press Enter. While the request runs, press Escape on Cancel inspection to stop it. A completed check moves focus to the hostname and announces the summary through the heading description. If you start editing another URL, focus stays with your edit.

The first link after the heading takes you to [the share preview](share-preview.jpg). The next two reach the page checks and URL field. Solid keeps the same layout.

| Browser at 844px height | Before | After |
| --- | --- | --- |
| Chrome 320px with 200% root text | [Before](before-320.jpg) | [After](after-320.jpg) |
| WebKit touch 390px | [Before](before-390.jpg) | [After](after-390.jpg) |

The captures use the Link Check homepage redirect. Before is production 0b79007. After is local, using the same recorded inspection at 320px and a fresh inspection at 390px. The share preview approximates the public metadata.

With Playwright installed, run `node tests/inspection-focus.browser.mjs https://share.loftwah.com`. Set PLAYWRIGHT_MODULE for an external installation. This replay intercepts inspection requests with a fictional page. It checks a long redirect, missing image, focus, cancellation, refusal, export and an edit during a delayed response. Check the public page separately to verify the real image.
