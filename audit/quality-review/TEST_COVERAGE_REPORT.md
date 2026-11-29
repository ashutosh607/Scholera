# Test coverage and integration plan

Baseline `ad5864db5af242b003a904c61e9e1746ba76087b`; 29 November 2026. Tests target the isolated archive under `baseline/`. No main application source was changed.

## Existing coverage inspected

The seven existing suites cover search/draft visibility and seed counts; correction atomicity/history/invalid dates; course overview; deterministic material format grouping; progress denominator/completion separation/cohort aggregation; progress UI; upload metadata and prep-authoring UX. Existing jsdom tests do not prove actual browser IndexedDB persistence, browser downloads, screen-reader behavior, network performance or multi-user security. See root audit build/test evidence for fresh baseline full-suite totals.

## Added executable tests

Run `powershell -File D:/Scholera/audit/quality-review/tests/run-quality.ps1` after dependencies are present in the archived frontend. The runner copies the canonical `tests/quality.test.jsx` into the archive's `src/test/quality-audit.test.jsx` and uses its existing Vite/Vitest configuration. Windows Vite failed to resolve the earlier outside-root setup path; the isolated-copy runner is the working method. It intentionally exits nonzero until defects are fixed. Do not weaken assertions to obtain a green run.

Latest actual result: **11 tests; 7 failed; 4 passed**, Vitest 5.1.2, jsdom. Raw output: `tests/quality-results.txt`. Failure IDs map to `INTEGRATION_FIXES.md`.

Passing additions:

1. Valid synthetic 200-student records retain unique identities and readiness categories sum to 200.
2. Valid synthetic 300-student records retain unique identities and readiness categories sum to 300.
3. New uploaded metadata (not seeded Lab 7) receives deadline correction and persists it without changing Lab 7.
4. Duplicate correction operation, repeat acknowledgement and no-op correction handling preserve unique history.

The synthetic cases also record 50 local selector-calculation iterations in `tests/synthetic-200.json` and `tests/synthetic-300.json`. They use replicated fake peer records with unique IDs. These measurements exclude render/layout/network/storage and are not multi-user capacity claims.

## Remaining edge-case coverage

| Area | Status / next executable check |
|---|---|
| Failed deletion and replacement | Reproduced in file-service memory fallback; repeat with real IndexedDB and compare bytes after restart. |
| New-file complete Freshness journey | Store fact creation/correction passes. Browser upload/bookmark/pack/announcement/previous-download warnings must be exercised together. |
| Correction cancel, invalid/no-op, retry, duplicate clicks | Existing/additional store coverage for invalid/no-op/retry; cancellation and actual rapid UI clicks need browser tests. |
| Draft/unpublished/deleted material visibility | Existing selectors tested; test stale bookmark/pack links after delete/unpublish in browser. |
| Missing blobs and unsupported previews | Error/fallback code inspected; delete only isolated test blob and verify honest error and download fallback. |
| Persistence lifecycle | Existing remount coverage; browser close/reopen and schema-v1/v2 fixtures need explicit fresh-browser tests. |
| Invalid schema | Added test fails; add arrays, duplicate IDs, orphan references and unsupported future-version cases after schema fix. |
| Duplicate/long/special filenames | Grouping existing coverage does not establish all UX cases; use two same-name files with different bytes and 240-character names. |
| Failed/cancelled multi-upload | Existing failure demo is simulated; test actual quota/transaction errors and cleanup of orphan blobs. |
| Announcement duplicate submission | Operation IDs implemented; include two-click and restart-retry browser scenario. |
| 200/300 students | Selectors executed on synthetic local state; no server load or concurrent edits. |
| Revision Delta / difficulty / clarification | Pending integration; no baseline failure classification. |

## Prepared repair-system regression scenarios

Use synthetic student IDs only and start each scenario from a dedicated isolated profile/seed. For every case record integrated commit and screenshot/state evidence.

- Complete v1 → replace with v2 and professor-specified sections → old completion remains v1; v2 review is separate; review v2 → replace v3 → v2 acknowledgement must not satisfy v3 review.
- Student submits difficulty from resource/version/section → another course and another resource do not inherit it → repeated reports preserve unique student counts.
- Professor groups two related reports → publishes shared clarification with valid resources → student sees response linked to original context, not an unrelated report's private note.
- Student marks resolved/partial/still needs help → instructor counts reflect latest follow-up once; completed material and acknowledgement remain unchanged.
- Unpublish/delete referenced material → queue gives a useful unavailable state, no dead links; old reports retain traceable historical context.
- Inject storage failure before response/review commit → no success toast, durable data unchanged, retry creates one record.
- Role switching must remain explicitly demo-only; it cannot validate real authorization or report privacy.

VERDICT: FAIL — added suite exposes seven unresolved defects; browser and integrated repair coverage remain incomplete.
