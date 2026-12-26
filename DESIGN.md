# Design

Reviewed 13 October 2026; artwork and recovery reviewed 17 October 2026. Link Check is an Operate surface within App Composer’s existing visual identity: charcoal, neutral white and grey, signal orange, self-hosted Space Grotesk headings and native sans controls. Preserve native forms, predictable keyboard focus, saved themes and useful density.

The public social card uses a cyan field and enlarges the page, magnifying glass and bolt from Link Check's own mark. Its 1200 × 630 JPEG lives at `/brand/linkcheck-share-inspection-20261201.jpg`. The headline and mark stay in frame at a 16:9 centre crop. Keep the canonical homepage and use a new image filename whenever the pixels change.

The orbital illustration is the current in-app hero. Its source is `public/brand/linkcheck-art-v4-master.png` and the 480/960 WebP variants occupy a reserved square. `public/brand/mark.svg` is the authored mark.

The display font is preloaded from `/space.woff2`, which is the declared source of the one bundled face that headings ask for, so the early request is consumed rather than wasted.

Inspect one public URL, then present site identity and actual share-image preview together before the detailed findings. Fixes and reviews stay visible; passed checks collapse. Optional platform guidance is progressive disclosure. Image failures remain visible and exported. Phone layout follows the same information order in one column; no sticky or hidden inner scroll panels.

Findings and recovery, reviewed 17 October 2026. Every failed inspection states what to do next — a wrong address, a temporary origin error, an oversized or non-HTML response and an unreachable host each name their own step — and the message carries the weight of the form that produced it. A new or failed run clears the previous report from the document so stale numbers can never be read as current, while a filter that hides everything says what it hid instead of showing an empty list.

Follow App Composer’s UNSLOP.md minimum standard. Inspect both themes at phone and desktop sizes and real controls before claiming acceptance.
