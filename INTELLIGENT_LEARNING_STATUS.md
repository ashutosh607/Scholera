# Intelligent Student Learning Experience — Implementation Checklist

## Phase 1 — Learning Foundation (`seed.js`, `learningSeed.js`, `learningEngine.js`, `CourseFlowContext.jsx`)
- [x] Extend `seed.js` & `learningSeed.js` with concepts, DAG dependencies, material/question concept links, 4-stage progressive hints, and deterministic learning attempt histories
- [x] Build `frontend/src/utils/learningEngine.js` (Understanding Layer 3 metrics & concept statuses, Confidence Calibration, Next Best Action ranking, Prerequisite Rescue DAG + cycle validator, Spaced Retention Queue, Study Plan scheduler + Freshness deadline recalculation, Confusion Radar aggregation with min-sample privacy, Knowledge Freshness conceptual correction impact, Professor Learning Insights aggregates)
- [x] Add additive `localStorage` migration (`version: 6`) and all student/professor learning domain actions in `CourseFlowContext.jsx`

## Phase 2 — Student Workspaces (`MyLearningPage.jsx`, `StudyPlanPage.jsx`)
- [x] Create `MyLearningPage.jsx` (`/my-learning`) with 4 tabs: Overview, Concept Map, Practice & Recall, Mistake Notebook
- [x] Create `StudyPlanPage.jsx` (`/study-plan`) with preferences, Freshness deadline-shift rescheduling banner, task completion/locking/reordering, and mobile day-by-day agenda

## Phase 3 — Existing Student Surface Extensions
- [x] Extend `LearningProgressCard.jsx` & `CourseOverview.jsx` with 3-indicator Understanding Layer, Next Best Action card, and Daily Recall entry
- [x] Extend `ResourceLearningRepairPanel.jsx` with Confusion Radar inline prompt, Think-First 4-stage hint ladder, Confidence Calibration rating, and Knowledge Freshness recheck notice
- [x] Extend `AnnouncementsPage.jsx` & `AnnouncementItem.jsx` with Personal Impact Inbox relevance categories

## Phase 4 — Professor Feedback Loop & Navigation
- [x] Create `LearningInsightsPage.jsx` (`/learning-insights`) with 4 summary cards, Completion vs Understanding, Confusion Radar (min-sample suppression), Teaching Actions & Intervention Tracking, and Concept & Hint Management
- [x] Extend `CorrectionEditorModal.jsx` with correction classification (`formatting`, `administrative`, `clarification`, `conceptual`)
- [x] Update `App.jsx` and `AppShell.jsx` navigation for both Student and Professor views

## Phase 5 — Verification & Quality Gate
- [x] Add Vitest integration tests (`frontend/src/test/intelligent-learning.test.jsx`)
- [x] `npm run lint` (0 warnings, 0 errors) & `npm run build` (clean)
- [x] Verify full `npm test` pass (16/16 files, 71/71 tests) + headless Chrome CDP responsive & reduced-motion audit (32/32 checks, 0 overflow, 0 runtime exceptions)
