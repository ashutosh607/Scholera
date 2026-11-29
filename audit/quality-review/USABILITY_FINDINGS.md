# Expert walkthrough findings

Baseline `ad5864db5af242b003a904c61e9e1746ba76087b`; independent snapshot, 29 November 2026. These results do not certify the later integrated application.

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
