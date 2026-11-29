# Data integrity and privacy audit

Baseline: `ad5864db5af242b003a904c61e9e1746ba76087b`. Reviewed 29 November 2026. Only the independent archived baseline was executed. Antigravity's uncommitted repair implementation is pending integration, not classified as defective.

## Evidence and scope

Fresh execution: `tests/quality-results.txt` — 11 additional tests, **7 fail, 4 pass**. These tests assert desired behavior; failing assertions were retained. Blob checks compare every byte with FileReader. jsdom has no IndexedDB, so the actual application file service uses its memory fallback: this proves application ordering and replacement behavior, but does not certify browser IndexedDB transactions. No user's browser state was read, cleared, or corrupted.

## Relationships

Resources have stable IDs and module/course IDs. Bookmarks and completion records reference resource IDs; replacement retains the ID. Facts have separate IDs and revision numbers, `factLinks` relates resources/modules/packs/announcements, and `factChanges` records corrections. Access records distinguish open/download requests and capture file version and fact revision. Completion metadata captures completed version separately from current file version. LocalStorage stores JSON metadata; IndexedDB stores current file blobs keyed by resource ID. Prior file binaries are explicitly not archived.

The normal correction transaction writes serialized state before updating React state. Existing persistence tests cover failed correction writes, immutable historical messages, unchanged generated PDF bytes, independent facts, duplicate operation IDs, invalid dates, and unreadable JSON preservation. The added test verifies a newly uploaded metadata record receives a fresh fact and correction independently of seeded Lab 7; this is a store test, not evidence of real-file browser upload. Repeated correction retry and acknowledgement remain unique in the added test.

## Verified baseline defects

| ID | Severity | Actual reproduction result | Consequence |
|---|---|---|---|
| QR-D01 | P0 | Save original bytes; make localStorage writes throw; delete resource. Metadata stays, `getFileBlob` returns null. | Failed delete can irreversibly lose the only uploaded bytes. |
| QR-D02 | P0 | Save original bytes; submit replacement; fail metadata write. Resource remains v1 but stored bytes equal `REPLACEMENT`, not `ORIGINAL`. | Failed operation changes the document without its version/history changing. |
| QR-D03 | P1 | Make a globally optional material required in a preparation pack. Student denominator is 1; professor readiness returns zero target rows. | Different roles receive contradictory readiness information. |
| QR-D04 | P1 | Persist parseable `{version:3,courses:[],modules:[],resources:null}`. Provider reports no recovery warning. | Only two array fields are validated; malformed records enter normal operation. Full-page crash not separately executed. |
| QR-D05 | P2 | Save pack with `2026-02-31`. Store accepts it. | Store invariant is weaker than correction date validation; normal native date input may prevent this input. |
| QR-D06 | P2 | Add Lab 7 to pack then remove it. Its inherited deadline fact link remains. | Impact preview and correction notices can keep referencing a material no longer in the pack. |
| QR-D07 | P1 | Edit published Week 14 preparation date through pack save. Value changes, revision remains 1. | Published academic fact bypasses correction history and notification workflow. |

Exact reproduction code and proposed fixes are in `tests/quality.test.jsx` and `INTEGRATION_FIXES.md`. P0 refers to local prototype data integrity under a storage-failure condition, not a claim of production impact.

## Additional code concerns requiring runtime confirmation

- `deleteModule` and `resetDemoData` also delete/clear blobs before the metadata write succeeds; similar cross-store failure risk, not independently reproduced here.
- `getCourseStudents` filters and caps peers but does not deduplicate peer IDs, always includes the demo user even for an enrolled target of zero, and assumes peer completion arrays exist. Standard 200 and synthetic 300 valid records pass; malformed rosters need separate validation.
- Unknown future schema versions are accepted. Validate full shape and supported version, preserve raw data, offer explicit recovery/export, and never silently seed over data.
- Deletion leaves historical access/completion metadata or pack references in some paths. Retaining historical records can be intentional; define tombstones and visible unavailable-material behavior rather than deleting history indiscriminately.
- Fact links added by announcement editing are additive. Removing a linked material should distinguish inherited versus explicit historical fact links before pruning.
- ID generation often relies on `Date.now()` only. Same-millisecond creation is a collision risk; not reproduced as a reachable interactive scenario.
- IndexedDB connections are opened per call without close, and transactions lack an explicit `onabort` rejection. Real browser abort and quota tests remain required.
- Blob service silently uses memory if IndexedDB is absent. That fallback is not durable across reload and should be communicated or publication disabled when durability is required.

## Security and privacy findings

Static review found ordinary React text rendering for titles/messages and no `dangerouslySetInnerHTML` in the baseline source search. Upload link creation restricts protocols to HTTP(S). Rendering existing `externalUrl` values trusts stored data; add the same protocol allowlist at render/store boundaries for malformed or migrated records. This is defense-in-depth advice, not a proven exploit.

Demo role switching is not authentication. All local records are available to the browser user, and simulated roster/readiness is not real multi-user telemetry. Production requires authenticated enrollment, server-side authorization on every course/resource/report action, instructor-limited activity access, report privacy rules, minimized retention, audited changes and protected file access. No real student information was introduced. Learning difficulty privacy and revision review permissions await integrated repair features.

## Required final validation

Use a fresh browser profile and a separate origin. Compare SHA-256 or byte arrays before/after upload/download, failed replacement, failed deletion, successful replacement, and structured correction. Inject localStorage quota after blob operations; inject IndexedDB open/transaction abort; restart the browser; confirm stored bytes and metadata agree. Run these checks after fixes and again on the final integrated commit. Do not declare submission readiness from this earlier baseline.

VERDICT: FAIL — seven reproduced baseline integrity/progress defects remain unresolved.

## Browser confirmation update
QR-D02 independently reproduced in real Chromium IndexedDB: original QA text replaced with replacement bytes while version remains1 and error says unchanged. See evidence/advanced/advanced-results.json and replacement-quota-failure.jpg. Original upload bytes survived refresh before failure injection. QR-D01 real-browser deletion remains pending.
