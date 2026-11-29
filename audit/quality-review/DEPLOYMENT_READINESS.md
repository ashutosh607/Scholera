# Deployment readiness — independent baseline

Baseline `ad5864db5af242b003a904c61e9e1746ba76087b`; reviewed 29 November 2026. **Not ready to certify for submission.** The production bundle builds, but added integrity regressions fail, competitor screenshot requirements have gaps, and Antigravity changes need final integration testing. No push, deployment, hosting change or external publication was performed.

| Gate | Observed evidence | Status / next action |
|---|---|---|
| Production build | `evidence/baseline-build.txt`: Vite completed in 2.85s | Pass for archived baseline |
| Bundle budget | JS 646.84 kB / 175.32 kB gzip, CSS 47.50 kB / 9.65 kB gzip, Manrope 24.83 kB | Warning; measure slower device/network before selecting a targeted split |
| Original tests | `evidence/baseline-tests.txt`: 34/34 | Pass; jsdom warns navigation to another Document is unimplemented |
| Added regression requirements | `tests/quality-results.txt` | Fail; see QR-D01–D07 and fresh latest count in coverage report |
| Local browser happy paths | U 16/16, P 26/26; no recorded console/network errors | Pass for those scripts only; full-audit script initially aborted on stale selector |
| Routes | `App.jsx`: `/`, `/modules`, `/announcements`, `/design-rationale`, fallback to modules | Implemented; actual host must rewrite supported deep paths to index.html |
| Asset paths | `index.html` root-relative favicon and module entry; build outputs assets | Root hosting expected; subdirectory hosting/base URL not tested |
| Fonts | Manrope WOFF2 emitted in build; local package import | No Google-font network dependency needed; computed loaded font checked separately |
| Seed initialization | T counts and empty course; U/P fresh isolated origin | Pass for tested seed; invalid-schema recovery fails QR-D04 |
| Refresh | P preserves correction, preparation and completion | Pass for tested local origin; actual hosted deep-link refresh unverified |
| File persistence | U selects real files; IndexedDB service implements blobs | Metadata/blob failure coordination not safe in added tests; P1 |
| Reviewer exploration | Role/course selector, empty course and Design Rationale exist; U/P exercise relevant controls | Partial; rehearsal required on final candidate |
| Browser restart | Not established by unit remount or Page.reload | Test closing/reopening same isolated profile |
| Unsupported preview | T tests honest fallback/deleted attachment notice | Pass in jsdom; validate common real files on deployed browser |
| External links | Research workstream verifies selected official sources | Not all in-app links independently HTTP-checked; do not infer from build |
| Environment configuration | Frontend uses browser-local storage; optional backend scaffold not needed for demo | No frontend credentials required in inspected architecture; backend readiness not claimed |
| Repository state | Initial status records pre-existing edits and untracked repair work | Deliberately not clean; do not discard other agent changes; integrate intentionally |
| Research package | See research deliverable/provenance | Canvas/Moodle acquisition blocked at report time; final annotated outputs required |
| Privacy/authentication | Demo role switch and simulated cohort disclosed | Appropriate prototype disclosure, not secure multi-user permissions |

## Release-candidate procedure

1. Coordinate an explicit integration point with Antigravity, record the final commit, and preserve a new isolated snapshot. Apply reviewed fixes intentionally; this audit does not merge them.
2. Run production build, lint, the original suite, and all new requirement tests. Retain failing assertions until the behavior is repaired. Ensure intended source and configuration changes are reviewable.
3. In a fresh isolated browser: open `/modules`; verify 15/120/200 and CS305; switch both roles; browse/search/open/download; upload actual test files, publish, view as Student; complete preparation; correct a newly uploaded resource; replace it; refresh and close/reopen. Hash expected versus stored/downloaded bytes.
4. Inject storage errors only in the isolated profile. Verify failed delete/replacement preserves both metadata and bytes; malformed stored data remains recoverable; prepare-pack edits retain correct links and revision history.
5. Exercise the integrated revision/report/clarification/follow-up workflow and privacy boundaries. Check mobile, keyboard, screen-reader semantics and all supporting dialogs. Record remaining limitations honestly.
6. Complete and review the concise competitor research package, sources, annotations, design rationale, AI disclosure and demonstration script.
7. With deployment authorization, configure static hosting for the frontend build output and SPA fallback. Do not deploy the optional backend or expose credentials merely to demonstrate local workflows.
8. On the actual deployment origin, rerun fresh-browser seed, supported deep-route refresh, fonts/assets, real upload/download, correction, persistence, error console and phone checks. Browser-local data is origin-specific: changing localhost to the hosting domain starts independent storage.

No public URL or deployment-success claim can be supplied from this session. A successful local build is necessary but does not establish host route handling, accessibility conformance, real-user performance, notification delivery, production authorization or educational effectiveness.

## Prototype privacy statement suitable for reviewers

This demo stores course records and selected file blobs in the current browser. The Student/Professor switch demonstrates interfaces and is not a login or permission boundary. The cohort is simulated; there is no synchronization across real accounts and no mass email delivery. Do not enter real student personal information. Production would require authenticated enrollment, server-side course/role authorization, restricted access to individual activity and difficulty reports, consent/retention rules, audited storage operations and deletion, and a transactional publication service. Completion records describe voluntary actions, not ability, attendance or a ranking.
