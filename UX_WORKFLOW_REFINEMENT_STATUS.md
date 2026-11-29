# Scholera CourseFlow — UX Discoverability, Workflow & Functionality Refinement Log

**Started:** 29 November 2026  
**Visual Authority:** [`DESIGN.md`](./DESIGN.md) (Revision 4 — Soft Academic)  
**Product Authority:** [`Scholera_CourseFlow_Master_Blueprint_v2_Freshness.md`](./Scholera_CourseFlow_Master_Blueprint_v2_Freshness.md)  
**Current Phase:** Initial Audit & Core Extensions (`In Progress`)

---

## Tracking Every Original User Doubt

| # | Original User Doubt | Existing Findings (Verified in Source) | Solution Plan & Implementation Status |
| --- | --- | --- | --- |
| 1 | **What does the progress chart mean?** | `LearningProgressCard.jsx` renders `"2% complete"` without explaining self-reported completion or that opening does not complete an item. | *Planned:* Add clear helper `"Based on published required materials you have marked complete"`, relabel categories (`Marked complete`, `Opened, not completed`, `Not yet opened`), clarify self-reported preparation in Drawer. |
| 2 | **What is module completion?** | `StudentProgressDrawer.jsx` labels section `"Modules breakdown (15)"` rather than `"Module completion"`. | *Planned:* Rename to `Module completion` with clickable navigation and clear `X of Y required materials complete` labels. |
| 3 | **What is class preparation & how does a Prep Pack differ from a Module?** | `PrepPackPanel.jsx` says `"Prepare for next class"` without explaining why curated Prep Packs exist separately from Modules. | *Planned:* Rename `"Prepare for your next class"`, explain professor-curated lecture selection vs complete Module repository in panel and drawer, streamline CTA (`View preparation` / `Continue preparation`). |
| 4 | **What does the checklist do?** | Button `"View checklist"` and drawer heading lacked brief explanation of required/optional separation & unfinished time behavior. | *Planned:* Use `"Preparation checklist"` wording cleanly, clarify incomplete duration estimates, keep Mark complete/incomplete and `"Continue preparation"`. |
| 5 | **How does a professor create/edit a preparation pack?** | Only embedded inside `UploadWorkspaceModal` (`Publish & announce`); NO standalone create/edit Prep Pack workflow from Professor Modules or Drawer. | *Planned:* Create `PrepPackEditorModal.jsx` + `saveOrPublishPrepPack` in `CourseFlowContext.jsx`; add entry points from expanded Professor modules and `PrepPackDrawer`, supporting draft/publish, preview, duration, required/optional resources, and target date. |
| 6 | **What changed recently (`Recent changes` vs `What's new`)?** | Both views share underlying events, but `Recent changes` lacks brief explanatory context and structured answers (`What changed`, `When`, `By whom`, `Next`). | *Planned:* Rename right-rail `"Recent course changes"`, refine changelog items with structured event descriptions while preserving authoritative Freshness notices on dismissal. |
| 7 | **How do I drag and drop files & upload on mobile?** | `UploadWorkspaceModal.jsx` works visually, but lacks format list, explicit distinction from reordering, and batch destination shortcuts. | *Planned:* Improve dropzone wording, show supported formats without fabricating limits, clarify device picker support, add `"Apply destination to all"`. |
| 8 | **Where are uploaded files placed?** | Destination selector exists, and `suggestModuleForFilename` checks keyword overlap, missing week/module number parsing or ambiguity handling. | *Planned:* Enhance `suggestModuleForFilename` for week/module numbers + multi-match selection while preserving professor control. |
| 9 | **How do file categories (`format` vs `academic purpose`) work?** | `inferFileTypeFromName` conflated `.pdf` with `"lab"` and missed `.docx`/`.xlsx`/`.mp3`/`.png`; no editable Academic Purpose field existed. | *Planned:* Separate `detectFileFormat` (MIME + extension) from `suggestAcademicPurpose` (editable suggestion on upload & ResourceEditModal). |
| 10 | **How can students browse a module by type?** | `Group by type` existed only during Search; expanded modules lacked `"Learning order"` vs `"Group by type"`. | *Planned:* Add subtle `"Learning order"` / `"Group by type"` view toggle inside expanded modules without altering canonical `order` or duplicating records. |
| 11 | **What does Replace File do?** | `ReplaceFileModal.jsx` did not contrast file replacement (`v2` bytes) vs adding new material or changing deadlines (Freshness Layer). | *Planned:* Add clear inline guidance contrasting `Replace file` vs `Correct course information`, preview replacement detected format, preserve completion (`Updated since you completed this material`). |
| 12 | **How can I add a submission deadline to an uploaded resource?** | `CorrectionEditorModal` said `"Deadline facts are currently linked to Lab 7"` — NO way to create a new structured Course Fact on uploaded resources! | *Planned (P0):* Implement `addResourceFact` + `updateDraftFact` in `CourseFlowContext.jsx`, inline `"Add deadline / course information"` in `CorrectionEditorModal`, `ResourceEditModal`, and Professor `ResourcePassport`. |
| 13 | **How can I change a published deadline (and use Freshness Layer beyond Lab 7)?** | Button said `"Correct course info"` only when a seeded fact existed; editor partially assumed deadlines only (`YYYY-MM-DD`). | *Planned (P0):* Support universal structured facts (`deadline`, `prep_date`, `class_date`, `time`, `location`), discoverable `"Edit deadline"` / `"Correct course information"` across Row/Passport/Edit, accurate Impact Preview (`Only content linked to this course fact will be updated`), editable announcement & page reference. |
| 14 | **What happens after a correction & how do announcements work?** | Stale download warnings, `"I've seen this correction"`, and announcement filters lacked brief plain-language explanations and resource search inside Composer. | *Planned:* Clarify announcement filter meanings, add resource filter inside Composer & optional linked Prep Pack selector, verify conditional stale warning and revision-scoped acknowledgements. |
| 15 | **How does the professor see student progress & limitations?** | Working Class Readiness & Roster exist cleanly, but prototype simulation limitations (`200` simulated peers, self-reported completion, non-auth role switch) can be clearer inside UI. | *Planned:* Clarify labels (`All required preparation marked complete`, etc.) and add concise transparent prototype note in `ClassReadinessDrawer` + `"How to explore"` section on `/design-rationale`. |

---

## Iteration Log & Files Changed

- Initialized audit against live codebase (`29 Nov 2026`).
- Next action: Implement Phase 4/6 core helpers (`utils/format.js`, `CourseFlowContext.jsx` actions for `addResourceFact`, `updateDraftFact`, `saveOrPublishPrepPack`, `linkFactToEntity`, universal `publishFactCorrection`).
