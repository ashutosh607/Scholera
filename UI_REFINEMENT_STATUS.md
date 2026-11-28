# Soft Academic UI Refinement & Regression Status

**Updated:** 29 November 2026  
**Visual Authority:** [`DESIGN.md`](./DESIGN.md) (Revision 4 — Soft Academic; synced from [`DESIGN (2).md`](./DESIGN%20(2).md))  
**Product Authority:** [`Scholera_CourseFlow_Master_Blueprint_v2_Freshness.md`](./Scholera_CourseFlow_Master_Blueprint_v2_Freshness.md)  
**Overall Status:** Phases A–H implemented, visually inspected across desktop/tablet/mobile renders, and verified against `oxlint`, Vite production build, Vitest (`15/15`), and isolated headless Chrome CDP checks (`26/26`, `0` console/network errors).

---

## Stage Checklist (Phases A–H)

- [x] **Phase A — Baseline & Preservation Audit:** Baseline documented (`audit/phase-0/`, `audit/ui-refinement/before-student-1440.jpg`, `student-320.jpg`, `student-768.jpg`, `upload-partial-failure.jpg`). Identified royal-blue tokens, missing link `#365D7C` color, broken `Filters (N)` border/padding, sparse right-rail prep card, centered `ActionDisclosure` dropdown items, `.docx` misclassified as `"pdf"`, missing unchanged-PDF statement on `open`-only errata slips, `1920px` sidebar left gutter, mobile `Updates` badge overlap, and non-stacked upload rows on phones.
- [x] **Phase B — Global Theme, Typography, Shell & Primitives:** Root [`DESIGN.md`](./DESIGN.md) synced to Revision 4. Verified computed palette (`#B3CCE0` powder sidebar, `#FFFFFF` white reading surface, `#F4F4F4` canvas, `#DDEBF7` mist prep panel, `#2F3B4B` primary/ink buttons, `#365D7C` link blue on white/mist, dark navy on powder) and local `Manrope` variable font (`@fontsource-variable/manrope`, `manropeLoaded: true`, `32px` desktop `h1`). Fixed `1920px` sidebar flush left alignment (`app-frame flex w-full`), sidebar divider/hover tokens (`--sidebar-text`), mobile `<option>` contrast, and mobile bottom nav `Updates` badge alignment.
- [x] **Phase C — Student Modules, Discovery, Prep Pack & Passport:** Restored rounded/bordered `p-4` styling and mobile `fixed inset-x-3 top-20` positioning on `Filters (N)` popover; upgraded section heading (`Course content`) to `20px`, resource titles (`ResourceRow.jsx`) to `16px`, and right-rail panel headings (`Your preparation` / `Recent changes`) to `17px` inside clean bordered cards with interactive Week 14 checklist links; compacted mobile header breadcrumb (`Week 14 of 15` stays inline at `320px`); adjusted tab padding (`px-2 text-[13.5px]`) so tabs sit cleanly at `320px`; applied `--link` `#365D7C` across white/mist interactive links.
- [x] **Phase D — Student Announcements, Professor Modules & Announcements:** Updated breadcrumb layout on `/announcements`; stacked upload queue rows on mobile (`flex-col gap-2 sm:flex-row`) in `UploadWorkspaceModal.jsx`; left-aligned `ActionDisclosure` menu items (`w-full justify-start`) in `ModulesPage.jsx`; fixed `inferFileTypeFromName('reading.docx')` -> `"reference"` in `utils/format.js`. Preserved `CS305` empty states, 200-student simulation disclosure, draft/published isolation, failure/retry/exclude controls, and `IndexedDB` persistence.
- [x] **Phase E — Freshness Layer & Overlay Polish:** Updated `FreshnessNotice.jsx` so `"The original PDF file remains unchanged; please follow the current deadline above."` ALWAYS appears on the amber `Professor's correction` slip even when `staleInfo` is absent or cleared by re-downloading; verified `30 Nov 2026` -> `3 Dec 2026` across all linked surfaces, Page 2 original PDF immutability, historical announcement wording preservation + separate `Current-value notice`, Week 14 `29 Nov` independence, Cancel safety, and atomic failure recovery.
- [x] **Phase F — Responsive Widths & Overlays:** Verified `overflow: false` (`scrollWidth === clientWidth`, `0` offenders) across `320x568`, `360x800`, `390x844`, `430x932`, `768x1024`, `820x1180`, `1024x768`, `1280x720`, `1366x768`, `1440x900`, `1920x1080`, `844x390` (phone landscape), plus `200%` desktop text resize and `125%` mobile text scale; verified `h-[320px] sm:h-[440px]` PDF preview responsiveness.
- [x] **Phase G — Accessibility & Visual Consistency:** Verified OS dark mode (`prefers-color-scheme: dark`) + `prefers-reduced-motion: reduce` remain light-only (`rgb(255, 255, 255)`); verified keyboard `Escape` focus restoration and dismissal in automated Vitest tests (`useDialogFocus` + `Filters (N)`), skip link, aria landmarks, and non-color-only Freshness labels. *(Note: automated contrast & focus behavior do not constitute formal WCAG 2.2 AA certification without full screen-reader audit.)*
- [x] **Phase H — Final Regression, Documentation & Completion Review:** Updated [`README.md`](./README.md), [`PHASE_STATUS.md`](./PHASE_STATUS.md), [`UI_REFINEMENT_STATUS.md`](./UI_REFINEMENT_STATUS.md), and added targeted unit/integration tests in [`courseflow.test.jsx`](./frontend/src/test/courseflow.test.jsx).

---

## Changed Files in Revision 4 Completion Pass

- Root docs & visual authority: `DESIGN.md` (synced from `DESIGN (2).md`), `README.md`, `PHASE_STATUS.md`, `UI_REFINEMENT_STATUS.md`
- Styles & utilities: `frontend/src/index.css`, `frontend/src/utils/format.js`, `frontend/src/components/common/AcademicIllustrations.jsx`, `frontend/src/components/common/Tabs.jsx`
- Layout & pages: `frontend/src/components/layout/AppShell.jsx`, `frontend/src/pages/ModulesPage.jsx`, `frontend/src/pages/AnnouncementsPage.jsx`, `frontend/src/pages/DesignRationalePage.jsx`
- Components & Freshness Layer: `frontend/src/components/resources/ResourceRow.jsx`, `frontend/src/components/resources/ResourcePassport.jsx`, `frontend/src/components/freshness/FreshnessNotice.jsx`, `frontend/src/components/modules/UploadWorkspaceModal.jsx`
- Verification & QA assets: `frontend/src/test/courseflow.test.jsx`, `audit/ui-refinement/run-full-audit.mjs`, and `audit/ui-refinement/after-*.jpg`

---

## Before & After Screenshot Evidence (`audit/`)

- **Before baselines:** `audit/phase-0/student-modules-1440.jpg`, `audit/phase-0/professor-modules-1440.jpg`, `audit/phase-0/student-announcements-1440.jpg`, `audit/phase-0/professor-announcements-1440.jpg`, `audit/ui-refinement/before-student-1440.jpg`
- **After captures (verified visually):**
  - `audit/ui-refinement/after-student-modules-1440.jpg` (`Student` · `/modules` · `1440x900`)
  - `audit/ui-refinement/after-student-modules-1366.jpg` (`Student` · `/modules` · `1366x768`)
  - `audit/ui-refinement/after-student-modules-1920.jpg` (`Student` · `/modules` · `1920x1080`)
  - `audit/ui-refinement/after-student-modules-768.jpg` (`Student` · `/modules` · `768x1024`)
  - `audit/ui-refinement/after-student-modules-390.jpg` (`Student` · `/modules` · `390x844`)
  - `audit/ui-refinement/after-student-modules-320.jpg` (`Student` · `/modules` · `320x568`)
  - `audit/ui-refinement/after-student-filters-320.jpg` (`Student` · `/modules` Filters popover · `320x568`)
  - `audit/ui-refinement/after-student-announcements-1440.jpg` (`Student` · `/announcements` · `1440x900`)
  - `audit/ui-refinement/after-student-announcements-390.jpg` (`Student` · `/announcements` · `390x844`)
  - `audit/ui-refinement/after-professor-modules-1440.jpg` (`Professor` · `/modules` · `1440x900`)
  - `audit/ui-refinement/after-professor-announcements-1440.jpg` (`Professor` · `/announcements` · `1440x900`)
  - `audit/ui-refinement/after-professor-upload-partial-1440.jpg` (`Professor` · Upload failure + ready state · `1440x900`)
  - `audit/ui-refinement/after-professor-correction-1440.jpg` (`Professor` · Correction Editor · `1440x900`)
  - `audit/ui-refinement/after-student-passport-corrected-1440.jpg` (`Student` · Corrected Lab 7 Passport · `1440x900`)
  - `audit/ui-refinement/after-student-passport-corrected-390.jpg` (`Student` · Corrected Lab 7 Passport · `390x844`)
  - `audit/ui-refinement/after-student-cs305-empty-1440.jpg` (`Student` · `CS305` empty course · `1440x900`)
  - `audit/ui-refinement/after-design-rationale-1440.jpg` (`/design-rationale` · `1440x900`)

---

## Commands & Verification Results

| Command | Outcome | Notes |
|---|---|---|
| `npm run lint` (`oxlint`, `D:\Scholera\frontend`) | **Passed (`0` errors, `0` warnings)** | 41 files, 104 rules (run after final edit) |
| `npm run build` (`vite build`, `D:\Scholera\frontend`) | **Passed (`1.86s`)** | 2,245 modules, Manrope `.woff2` (`24.83 kB`), CSS (`38.27 kB`), JS (`508.80 kB`) |
| `npm test` (`vitest run`, `D:\Scholera\frontend`) | **Passed (`2` files, `15/15` tests, `32.12s`)** | `persistence.test.jsx` (`3/3`) + `courseflow.test.jsx` (`12/12`); expected jsdom anchor-download log note only |
| `node D:\Scholera\audit\ui-refinement\run-full-audit.mjs` (Chrome CDP via `vite preview --port 4175 --bypass-lock`) | **Passed (`26/26`, `0` console errors, `0` failed requests)** | Verified Manrope font, exact RGB tokens, OS dark mode light-only retention, `6` module rows above fold at `1440x900`, `0` overflow across `320`..`1920` + `844x390` + `200%` text resize, partial upload retry + reload persistence, and Lab 7 `3 Dec` Freshness propagation |

---

## Remaining Submission Items / Known Limitations

1. **Applicant-supplied competitor screenshots:** Per [`DESIGN.md`](./DESIGN.md) §11, annotated external Canvas, Moodle, and Blackboard screenshot images are not shipped or fabricated in this repo; place real screenshots in `frontend/public/research/` before final PDF/link submission.
2. **Hosting / Deployment:** Application is verified locally via production `vite preview`; no remote deployment was triggered.
3. **Standalone `audit/phase-0/baseline-checks.mjs`:** Imports `@/utils` using Vite alias syntax (runs under Vitest/Vite, not bare Node ESM without loader); equivalent assertions run cleanly in `vitest`.
