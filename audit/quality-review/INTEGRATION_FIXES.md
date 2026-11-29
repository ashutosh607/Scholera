# Prioritized integration backlog

All items below use baseline `ad5864db5af242b003a904c61e9e1746ba76087b`. Evidence: `tests/quality-results.txt`, reproduced 29 November 2026. No production patch is applied to the shared application. Proposed fixes below are reviewable implementation specifications, not claims of completed repair.

## Verified bugs

| ID / priority | Feature / reproduction | Expected vs observed | Proposed scoped fix / affected files | Antigravity conflict and regression gate |
|---|---|---|---|---|
| QR-D01 P0 | Uploaded file: force localStorage quota; delete resource. | Failed save retains metadata **and bytes**; observed bytes deleted. | Commit metadata first; delete blob only after successful commit, with orphan cleanup retry. Apply analogous ordering to module delete/reset. `store/CourseFlowContext.jsx`, `services/fileStorage.js`. | High: shared store under active work. Added QR-D01 must pass; real IndexedDB, refresh, delete-module and reset quota variants required. |
| QR-D02 P0 | Replacement: persist original, fail metadata commit after selecting new file. | Failure leaves original/version intact; observed old version serves new bytes. | Stage blob under unique version key, commit metadata pointer, then clean old blob. On failure remove staging blob only. Avoid rollback as sole guarantee since rollback can fail. `ReplaceFileModal.jsx`, store, fileStorage, file readers. | Very high: exact revision files owned by Antigravity. Coordinate schema/pointer design; byte comparisons and old/new revision tests required. |
| QR-D03 P1 | Require a globally optional resource within a prep pack. | Both roles count one target; professor counts zero. | Let class selector accept explicit required target IDs/context; module/course callers prefilter global required resources, pack callers use pack required IDs. Do not globally remove `r.required` filtering without updating module callers. `utils/progress.js`, `ModulesPage.jsx`, `ClassReadinessDrawer.jsx`. | Medium/high: readiness may be extended by repair work. Test globally optional/pack-required and converse, module/course, announcement readiness, zero targets. |
| QR-D04 P1 | Load parseable v3 state with resources null. | Recovery warning and untouched raw state; observed accepted invalid shape. | Validate required collections, record shapes, ID uniqueness and supported versions before migration/use. Preserve raw state, block mutation, provide recover/export path. `CourseFlowContext.jsx`. | High: v4 migration underway. Test old versions, malformed JSON, null collections, future schema, quota, migration failure with no data reset. |
| QR-D07 P1 | Change a published prep date using pack editor. | Correction history/revision and notice; observed direct overwrite at revision1. | Separate initial/draft fact editing from published corrections; route published date changes through explicit correction preview/transaction. `PrepPackEditorModal.jsx`, `saveOrPublishPrepPack`. | High: shared correction/store logic. Test student notice, old announcement wording, historical facts, cancellation and no-op. |
| QR-D06 P2 | Save pack with Lab7, edit to remove Lab7. | Inherited deadline association removed; observed lingering fact link. | Track/recompute inherited links on pack edits, preserve pack-owned prep/submission facts and explicit independent links. Same audit needed for announcement edits. `saveOrPublishPrepPack` / factLinks. | High: shared store. Test multiple resources sharing fact, removal/readdition, own pack fact retention and accurate impact counts. |
| QR-D05 P2 | Call pack save with February31. | Reject invalid calendar date; observed accepted. | Reuse strict ISO date/calendar round-trip validation used by addResourceFact/publishFactCorrection. `saveOrPublishPrepPack`. | High store, low logical conflict. Test leap day, impossible month/day, empty optional date, valid dates. |

## Unverified concerns — not mandatory confirmed bugs

- Blob fallback durability and IndexedDB transaction abort handling; reproduce in real browser before severity assignment.
- Future schema, malformed peer arrays, duplicate roster IDs and same-millisecond IDs need adversarial fixtures.
- External URL rendering should apply HTTP(S) allowlist even for persisted state. No exploit executed.
- Unpublish/delete may leave historical references; distinguish purposeful history from misleading current links.

## Optional improvements

- Version-keyed immutable blobs enable reliable replacement failure recovery and optional future version retrieval; do not add a full version-history product UI solely for this audit.
- A shared validated date helper reduces divergent rules; keep the patch small and covered.
- Document retention rules for activity and difficulties before real enrollment or server sync.

## Pending integration

Revision-specific reviews, difficulty grouping/privacy, shared clarification, personal revision queue and student follow-up are unfinished in the baseline. Use scenarios in `TEST_COVERAGE_REPORT.md`; do not report absence as a regression. After Antigravity finishes, take a fresh isolated snapshot, identify its commit, run all existing plus added tests, then browser regressions. No merge, push or deployment is authorized by this backlog.

VERDICT: FAIL — known baseline defects require integration fixes and fresh validation.
