from pathlib import Path
r=Path('D:/Scholera/audit/quality-review')
common='Baseline `ad5864db5af242b003a904c61e9e1746ba76087b`; independent snapshot, 29 November 2026. These results do not certify the later integrated application.\n\n'
files={
'USABILITY_FINDINGS.md':'''# Expert walkthrough findings
This is an expert review, not observed-user research. No participant timings or learning outcomes were measured.

| ID | Role / goal / steps | Observed versus expected | Priority / evidence / improvement |
|---|---|---|---|
| QR-D02 | Professor; safely replace file. Upload QA_integrity_original.txt, publish, open Replace file, select replacement, inject localStorage QuotaExceededError, submit. | Error says published data unchanged, but IndexedDB now contains replacement bytes and metadata stays v1. Expected original bytes/version on failure. | P0; evidence/advanced/advanced-results.json and replacement-quota-failure.jpg. Stage versioned bytes before atomic metadata pointer update. |
| QR-D01 | Professor; safely delete file under storage quota failure. | Unit byte comparison loses original although metadata remains. Expected rollback-safe failure. | P0; tests/quality-results.txt. Real-browser deletion variant pending; commit metadata before blob deletion. |
| QR-D03 | Professor/student; agree on preparation readiness. Require a globally optional resource in pack. | Student denominator1, professor target rows0. Expected pack-specific requirements honored. | P1; same test evidence. Explicit context-specific target IDs. |
| QR-D07 | Professor; change published preparation date. | Fact value changes without revision/history. Expected correction preview and traceability. | P1; same test evidence. Route published dates through correction flow. |
| QR-U01 | First-time student; find a known PDF through browsing. Expand Week08 then PDF documents then file. | Two hierarchy disclosures precede file action; search provides a direct alternative. This is observed structure, not evidence of task failure. | P2 optional; student-sections-collapsed-1440.jpg in evidence/ux-refinement. Test discoverability with students before changing defaults. |
| QR-U02 | Phone student; identify course. At320px read header. | Course name truncates while complete title remains in page heading. Expected selectable full name remains available. | P3; evidence/advanced/student-modules-320.jpg. Keep full names in course chooser; no global redesign. |
| QR-U03 | Student using enlarged text on short viewport. | Sticky header/footer consume large portion of available height in root-font200% probe. No horizontal overflow, but little reading space. | P2 concern; evidence/advanced/text-resize-200.jpg. Validate actual browser text zoom; reduce nonessential sticky chrome if confirmed. |

Plain-language glossary: Resource Passport → Resource details; Prep Pack → Preparation checklist; Module distribution → Materials by module; Class readiness → Required preparation completed; Revision Delta → What changed; Learning Repair Loop → Ask for clarification; Correct course information → Correct deadline or course details. Preserve branded names in rationale. Do not call voluntary completion understanding or a download request a successful download.

Student and professor workflow coverage and remaining edge cases are enumerated in MASTER_FEATURE_AUDIT and TEST_COVERAGE_REPORT. Verified UX browser16/16 and progress26/26 cover discovery, upload organization, preparation editing, universal deadline correction, linked announcement selection and cohort views. The earlier full-audit script stopped at a stale selector; it is not a passing result.
''',
'ACCESSIBILITY_AUDIT.md':'''# Accessibility audit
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
''',
'PERFORMANCE_REPORT.md':'''# Performance investigation
Fresh production build:646.84kB JavaScript,175.32kB gzip;47.50kB CSS,9.65kB gzip; self-hosted Manrope24.83kB. Vite warns that the main chunk exceeds500kB. Build passed; warning is not a measured usability failure. Consider lazy-loading rationale and heavyweight professor overlays only after profiling.

Single Chromium local cold-navigation probe with cache disabled,4x CPU,150ms simulated latency,200,000B/s download:DOMContentLoaded1350.3ms,load1350.9ms,FCP1808ms. Navigation transfer832B is HTML only, not total bundle transfer. One sample is not a benchmark or Lighthouse score; machine contention and local hosting limit generalization.

Synthetic selector tests use15 modules/120 published materials,59 required target resources and200/300 simulated students. Exact timings are in tests/synthetic-200.json and synthetic-300.json. Both unique-identity and exhaustive cohort category tests pass. These are in-process Node/jsdom calculations with replicated peer records, not browser rendering or multi-user server throughput.

Source inspection: SVG charts avoid a chart dependency; object URLs in ResourcePassport are revoked; blobs load on demand. Unused source assets do not necessarily ship in dist. Course state JSON serializes synchronously; larger histories may increase write cost. No measured memory-leak or render flamegraph supports a broad optimization. IndexedDB connection/abort concerns are in DATA_INTEGRITY_REPORT.

Unmeasured:large supported file memory use,long-history edits,real mobile CPU/network,300-student roster browser interaction,offline reload and sustained multi-user concurrency. Avoid claiming production scale.
''',
'RESPONSIVE_AUDIT.md':'''# Responsive visual audit
Four interfaces ×11 widths =44 fresh rendered width checks, plus landscape844x390 for all four. Every checked document had scrollWidth<=clientWidth. Additional Passport320 and root-font200% probes passed that narrow invariant. The browser was Chrome158.0.8127.88; operating environment Windows, local isolated preview4187, separate QA profile.

All44 viewport screenshots are in evidence/advanced. Inspected captures: student-modules-320.jpg,professor-announcements-390.jpg,text-resize-200.jpg; prior workflow captures show grouped resources and dialogs. The320px student page preserves readable resource-search entry and stacked preparation actions; course header truncates. The390px announcement page preserves visible publication control and readable notice content. Text expansion on a short viewport leaves little reading area between sticky header/footer. Findings QR-U02/U03 document these limits.

Width tests do not prove absence of vertical overlap, clipping inside every scroll container, focus obstruction or comfortable on-screen keyboard behavior. Not all screenshots received pixel-by-pixel review. Native PDF viewer contents,very long filenames and browser-specific mobile keyboards remain pending. Preserve baseline Soft Academic colours and Manrope; a later unrelated redesign must be audited against its own snapshot.
''',
'ASTRA_AUDIT_STATUS.md':'''# Independent audit status
**Not submission-ready.** Independent evidence collection and a prioritized backlog are available; seven added regression requirements fail. The final integrated application has not been certified.

Evidence: original34/34 tests pass; UX browser16/16 and progress26/26 pass; advanced browser58pass/1fail. Added integrity11tests:4pass/7fail. Build passes with chunk-size warning. The failed advanced check confirms QR-D02 using actual IndexedDB bytes. The older full-browser script aborts at a stale selector and is excluded from pass totals.

Deliverables: MASTER_FEATURE_AUDIT,USABILITY_FINDINGS,ACCESSIBILITY_AUDIT,DATA_INTEGRITY_REPORT,PERFORMANCE_REPORT,RESPONSIVE_AUDIT,TEST_COVERAGE_REPORT,INTEGRATION_FIXES,INTERVIEW_DEMO_SCRIPT,DEPLOYMENT_READINESS. Research and rationale are in research/COMPETITOR_RESEARCH.md and research/DESIGN_RATIONALE.md, with extended scholarly/task notes and ANNOTATED_COMPETITORS.html.

Blackboard genuine annotated screenshot obtained. Canvas/Moodle screenshot downloads returned403; source URLs and annotation targets are documented. Original internship brief not identifiable in repository; matrix uses the supplied requirement list. No fabricated competitor account use or student testing.

Safety: git archive baseline isolation; no main application source writes, merges,pushes,deployments or user browser storage changes. Dependencies copied locally after junction creation denied. Gravitas installed skill used; CLI absent, no native hook-owned verification claimed. Later task adds motion implementation under audit/motion-refinement using a newer working-tree snapshot; do not mix its evidence with this baseline.

Remaining integration gates: fix QR-D01/02 cross-store failure ordering, reconcile pack requirements/history/schema, rerun exact reproductions and all workflows on a fresh integrated commit, complete screen-reader/contrast/real text-resize gaps and missing competitor captures. Repair features were pending in this old baseline; their presence later does not retroactively validate them.

VERDICT: FAIL — known integrity defects and incomplete final integration verification.
'''
}
for name,body in files.items():
 (r/name).write_text(body.split('\n',1)[0]+'\n\n'+common+body.split('\n',1)[1],encoding='utf-8')
p=r/'DATA_INTEGRITY_REPORT.md';p.write_text(p.read_text()+'\n## Browser confirmation update\nQR-D02 independently reproduced in real Chromium IndexedDB: original QA text replaced with replacement bytes while version remains1 and error says unchanged. See evidence/advanced/advanced-results.json and replacement-quota-failure.jpg. Original upload bytes survived refresh before failure injection. QR-D01 real-browser deletion remains pending.\n')
