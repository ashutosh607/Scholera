# PHASE_STATUS.md — Scholera CourseFlow

**Historical baseline log.** Note: Visual design authority was superseded on 29 Nov 2026 by **`DESIGN.md` (Revision 4 — Soft Academic)**. See [`UI_REFINEMENT_STATUS.md`](./UI_REFINEMENT_STATUS.md) for current refinement status, before/after verification, and updated acceptance results.

**Original Phase 0–7 Specification:** `DESIGN (1).md` (Revision 3 — superseded)  
**Product Specification:** `Scholera_CourseFlow_Master_Blueprint_v2_Freshness.md`  
**Sequencing:** `IMPLEMENTATION_PHASES.md`  
**Completed Phases:** Phase 0 through Phase 7 (followed by Revision 4 Soft Academic refinement A–H)

---

## Phase Completion Summary

| Phase | Scope | Status | Key Files |
|---|---|---|---|
| **0** | Audit, baseline, research evidence & acceptance map | **Completed** | `PHASE_STATUS.md` |
| **1** | Academic Blue tokens, shared shell, `v2` storage migration, Week 14 Graph Algorithms + Lab 7 seed & real PDF sizes | **Completed** | `frontend/index.html`, `frontend/src/index.css`, `frontend/src/data/seed.js`, `frontend/src/utils/samplePdf.js`, `frontend/src/utils/format.js`, `frontend/src/store/CourseFlowContext.jsx`, `frontend/src/store/useCourseFlow.js`, `frontend/src/components/layout/AppShell.jsx`, `frontend/src/components/ui/button.jsx`, `frontend/src/components/common/FileTile.jsx`, `frontend/src/components/common/AcademicIllustrations.jsx` |
| **2** | Student Modules, ranked multi-token search, type grouping, Jump to Week 14, Resource Passport, unavailable-resource fallback & mobile 320/390px targets | **Completed** | `frontend/src/utils/search.js`, `frontend/src/pages/ModulesPage.jsx`, `frontend/src/components/resources/ResourceRow.jsx`, `frontend/src/components/resources/ResourcePassport.jsx` |
| **3** | Professor Modules, Edit/Move resource modal, external link validation, IndexedDB multi-file queue with simulated failure/retry/exclude, replace file version & draft isolation | **Completed** | `frontend/src/components/modules/ModuleFormModal.jsx`, `frontend/src/components/modules/UploadWorkspaceModal.jsx`, `frontend/src/components/modules/ResourceEditModal.jsx`, `frontend/src/components/modules/ReplaceFileModal.jsx` |
| **4** | Student & Professor Announcements, before/during/after publication to 200 demo students, failure/retry preserving draft, Connected Prep Packs | **Completed** | `frontend/src/pages/AnnouncementsPage.jsx`, `frontend/src/components/announcements/AnnouncementItem.jsx`, `frontend/src/components/announcements/AnnouncementComposerModal.jsx`, `frontend/src/components/modules/PrepPackPanel.jsx`, `frontend/src/components/modules/PrepPackDrawer.jsx` |
| **5** | Freshness Layer end-to-end (`CourseFact`, `FactLink`, `FactChange`, `AccessRecord`, `ImpactPreview`, `CorrectionEditorModal`, `FreshnessNotice` row/slip/historical variants, atomic commit & deduplication) | **Completed** | `frontend/src/components/freshness/CorrectionEditorModal.jsx`, `frontend/src/components/freshness/FreshnessNotice.jsx`, `frontend/src/components/freshness/ImpactPreview.jsx` |
| **6** | Visual polish, eliminated all `oxlint` warnings (`0` warnings, `0` errors), reduced-motion scrolling, keyed modal state, Academic Blue consistency | **Completed** | All UI components & pages |
| **7** | Vitest integration & acceptance suite (`8/8` passing), updated `/design-rationale` research & AI disclosure, root `README.md` | **Completed (Local)** | `frontend/src/test/courseflow.test.jsx`, `frontend/src/test/setup.js`, `frontend/vite.config.js`, `frontend/src/pages/DesignRationalePage.jsx`, `README.md` |

---

## Final Verification Results (28 Nov 2026)

| Check | Command | Outcome | Details |
|---|---|---|---|
| **Integration & Acceptance Tests** | `cd frontend; npm test` | **Passed (`8/8`, exit 0)** | Tested seed counts (`15` modules, `120` published, `2` drafts, empty `CS305`), real 2-page `Lab 7` PDF (`30 Nov 2026`), timezone-safe date parsing, universal search (`Lab 7`, `Lecture_17.pdf`, `rotations`, `BFS`, `Week 8`, `exam preparation`) + draft isolation, Freshness Layer preview/cancel/atomic publish/historical preservation/independent Week 14 prep fact/refresh persistence, professor draft module creation, announcement composer failure recovery to 200 demo students, and professor `More actions` menu unpublish/draft isolation |
| **Linter** | `cd frontend; npm run lint` | **Passed (`0` errors, `0` warnings)** | `oxlint` across `38` files |
| **Production Build** | `cd frontend; npm run build` | **Passed (`exit 0`, `1.55s`)** | Built `dist/assets/index-CirOKXPJ.js` (`498.18 kB`) and `index-CwkZpZi4.css` (`35.36 kB`) |
| **Headless Chrome UI & Overflow Audit** | Chrome CDP (`vite preview`) | **Passed (`0` console errors, `0` overflow)** | Inspected rendered screenshots across `1440×900` (Student Modules, Professor Modules, Correction Editor, Resource Passport, Student Announcements), `390×844` (`sw=390`), and `320×700` (`sw=320`) |
| **Public Deployment** | Hosting CLI | **Not deployed / Blocked** | No hosting credentials/URL configured in workspace; build artifacts ready in `frontend/dist` |

---

## Remaining Limitations & Scope Cuts
- **Device-local persistence**: `localStorage` + `IndexedDB`; no backend auth, real concurrent multi-user sync, or real email notification delivery.
- **Simulated demo elements**: 200-student audience, demo role switch, upload/announcement failure simulation toggles, and seeded prior-download record.
- **Deferred stretch features**: Cohort readership analytics, semantic/OCR PDF search, ZIP bundles, automatic accessible-format conversion, and room/time fact editors beyond deadline MVP.
