# Accessibility audit

Baseline `ad5864db5af242b003a904c61e9e1746ba76087b`; independent snapshot, 29 November 2026. These results do not certify the later integrated application.

Scope: four role/page surfaces, resource details and preparation dialog; source inspection plus Chromium DOM, computed tokens and keyboard events. No axe package was available in the existing dependency set, and no screen-reader session was performed. This is not WCAG certification.

- Keyboard: preparation dialog receives focus;30 Tab events stay inside; Escape closes and restores initiating focus. Existing useDialogFocus handles nested stack and body scroll. Browse-file alternative and named module Move up/down actions exist. All other dialogs need individual assistive-technology checks.
- Semantics: visible-control scan found no unnamed controls on sampled pages. Heading labels, explicit search labels, expanded-state buttons and status/error roles exist. This heuristic does not validate every accessible-name computation or reading order.
- Computed styling: Manrope loaded; powder#b3cce0, ink#2f3b4b, canvas#f4f4f4 and mist#ddebf7 were measured in the browser. Token contrast alone does not establish every rendered/composited text pair. Full computed contrast across hover/focus/disabled states remains unverified.
- Responsive: all four pages passed document-width checks at320,360,390,430,768,820,1024,1280,1366,1440,1920 and844x390. Passport320 and root-font200% at640px had no horizontal overflow. The latter is not true browser text-resize certification.
- Targets: Jump to Week14 and Expand all measure about20.14px high at320px. Treat as ergonomic P2 concern; spacing exceptions must be evaluated before declaring an AA failure. Checkbox input14px alone is not its label's full hit area.
- Learning media: unsupported previews and missing-local-blob error states exist; seeded transcript text does not establish actual document accessibility. Tagged-PDF reading order, actual captions, alternative-format accuracy and screen-reader output remain unverified.
- Mobile on-screen keyboard, iOS input zoom, forced colors,200% browser zoom, focus obscuration across every overlay and touch devices remain explicit gaps.

Relevant references accessed29 November2026: [WCAG target size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) uses24px or applicable exceptions; [reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) describes320CSSpx equivalent; [text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) requires4.5:1 normal text and3:1 qualifying large text. Keep these separate from design targets of comfortable44px controls.

Evidence: evidence/advanced/advanced-results.json, screenshots and shared focus source. Remaining checks prevent an AA conformance verdict.
