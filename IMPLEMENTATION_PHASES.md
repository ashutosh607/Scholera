# Scholera CourseFlow — Astra implementation prompts

**Revision 3: Academic Blue / white-first.** Use with the new `DESIGN.md` and original `Scholera_CourseFlow_Master_Blueprint_v2_Freshness.md` (the attached copy may be named with `(1)`). The brief takes precedence; DESIGN controls visuals, Blueprint controls features/data, this document controls implementation order. Old green/terracotta mockups and Stitch prompts are obsolete for colors/fonts. Do not rebuild a working app merely to restyle it.

## How to use

Keep the three documents in the project root. Paste the common contract into Astra first, then ONE phase prompt at a time. Read the reported tests and inspect the UI yourself before moving forward. If a phase is already implemented, audit and repair it rather than rewriting it. The prompts assume an agent with repository and terminal access, not a static screenshot generator. If tooling is unavailable, report the limitation and give reproducible manual steps. Never fabricate a test, screenshot, deployment or successful upload. Do not expose credentials or send real notifications. No destructive repository resets or overwriting user changes.

### Planned scope and order

| Phase | Work | Budget (hours) | Exit gate |
|---|---|---:|---|
| 0 | Repository audit, research capture and plan | 0.75 | Working baseline and scope inventory |
| 1 | White-blue design foundation, shared shell and state | 1.00 | Role/course switch, seed and tokens work |
| 2 | Student Modules, search, resource access | 1.50 | Find/open Lab 7 on mobile, real files |
| 3 | Professor Modules, actual upload and recovery | 1.75 | Create, upload, retry, draft, publish, refresh |
| 4 | Both Announcements views + linked Prep Packs | 1.50 | Standalone and connected publishing to demo 200 |
| 5 | Freshness Layer end-to-end | 2.50 | One correction everywhere, original unchanged |
| 6 | Visual refinement, accessibility, secondary convenience | 1.25 | Readable, consistent, responsive, no visual regressions |
| 7 | Integration tests, research deliverable, deployment | 1.75 | Tested core journey, documented limits, deployed link |
| Total | Assignment target | 12.00 | |

These are aggressive planning budgets for the entire assignment, not runtime guarantees. Existing implementation may save effort; if the baseline is missing or broken, cut stretch work. Do not spend the whole budget polishing one page. Core gates are mandatory; record honestly any incomplete state. Defer advanced analytics, smart upload suggestions, semantic search, additional fact types, full roadmap/semester-aware ranking, automatic conversion, ZIP bundles, real notifications/auth/backend/concurrent synchronization. Keep lightweight Prep Packs, current facts, Resource Passport and changelog in the core. Saved/recent, advanced versions, self-marked completion and extra filters are important but can be simplified if needed. No fake action placeholders.

## Common contract — paste first

```text
You are the implementation agent for my Scholera UI/UX Design Intern take-home assignment. Work in my existing project folder. Read the new DESIGN.md, Scholera_CourseFlow_Master_Blueprint_v2_Freshness.md and IMPLEMENTATION_PHASES.md fully. If attachments have (1) suffixes, identify the actual files. The original internship brief overrides all specifications. DESIGN.md Revision 3 Academic Blue supersedes every old green, terracotta, warm cream, Source Serif and Stitch palette instruction. The blueprint remains authoritative for functionality, shared data and Freshness Layer. This is a visual redesign, not a request to remove functionality.

Create an excellent WHITE-FIRST academic product. Main background #FFFFFF; sidebar/secondary surfaces #F6F8FC; primary #2455C3; selected #EAF0FC; navy #172B4D; secondary text #526176; border #DFE5EF; strong control border #7B8BA4; correction #87591B on #FFF2D9; green success #276749. Use Inter throughout. Large enough readable text, compact grouped lists, purposeful 16–24px gaps, consistent 4–8px radii (12px featured only), restrained shadows. Most surfaces remain white. Use custom lightweight matte isometric books, paper stacks or course diagrams selectively, with solid fills and small shadows, not heavy 3D. Search comes before art; professor views have no large decorative hero. No dark mode or toggle, gradients, neon, glassmorphism, frosted panels, glow, AI badge, chatbot, magic icons, glossy 3D, pointless metrics, giant cards, decorative dashboards or unrelated pages.

Keep /modules and /announcements as two functional routes with Student and Professor views; /design-rationale is optional reviewer support. Shared course selector and clearly labelled demo role switch. CS201 Data Structures & Algorithms, Week 14 of 15, 15 modules, 120 published materials, 200 simulated enrolled students; CS305 Computer Networks truly empty. Keep counts derived from state. Lab 7 belongs to Week 8 with an original deadline of 30 Nov 2026; the reviewer changes it to 3 Dec, not pre-published by default. Use stable resource and fact IDs. Actual selected file bytes survive refresh. Local demo audience and simulation must be honest. Never claim real email delivery or production authorization. Preserve original PDF and historical announcement wording.

Inspect existing stack/routes/state/storage/styles/tests before changes. Reuse existing working code and avoid dependencies unless justified. If greenfield, prefer React + Vite + TypeScript with simple state and existing Tailwind/CSS conventions, IndexedDB for files, a single persisted metadata transaction/key for related changes. Do not change stack gratuitously. Keep source assets and user edits. No destructive git operations. Do not hard-code a second data model for another role. Use semantic HTML and accessibility throughout, including labels, focus, keyboard, mobile reflow and reduced motion.

Implement only the phase I request. For every phase: inspect current code, identify exact files and dependencies, make changes, run available lint/typecheck/test/build and relevant task checks, and report real results. When browser tools are available inspect actual desktop/mobile UI and capture screenshots; otherwise state that visual checks are manual/unverified. Update a concise PHASE_STATUS.md with completed work, changed files, test commands and outcomes, remaining limitations, next dependencies. Do not mark a test as passed unless executed. Ask only for genuine blockers (e.g. deployment credentials); otherwise make bounded reasonable defaults. Stop at the phase gate and report; do not automatically implement future phases.
```

## Phase 0 — audit, baseline, research and acceptance map

Goal: know what exists and what is missing before edits. Research screenshots are an assignment deliverable, not generated inspiration art.

```text
Execute Phase 0 only. Read the specifications and inspect repository structure, package scripts, git status, existing routes, state model, persistence, real sample assets, styles, role views, responsive behavior and test setup. Run the existing application/build using documented scripts where possible. Record baseline errors without claiming success. Identify old palette tokens, mixed visual themes, broken links, missing required states and fake controls; distinguish actual code findings from assumptions.

Create PHASE_STATUS.md with an inventory mapping each assignment requirement and Blueprint V2 feature to existing / partial / missing / deferred, and prioritize fixes. Capture baseline screenshots of four main role views at desktop and Student Modules at 390px if a browser is available; otherwise list manual inspection steps. Determine where state and uploaded blobs live and whether existing storage needs migration. Preserve user data; do not reset seeded or uploaded data without explicit consent. Plan a versioned migration or safe fallback if schema changes.

Prepare research notes for the required 1–2 pages or a few slides: Canvas compact collapsible modules, Moodle contextual upload, Blackboard readership/announcement review. Collect actual official screenshots or documented UI examples with source URL and access date, annotate one task-specific insight per platform, and one observed conventional separation of resource distribution and communication we avoid. Verify the exact screenshots and sources before making claims; no fabricated screenshots or claims that no competitor has equivalent behavior. Use prior blueprint links as starting points; report inaccessible sources. Note that Scholera's public product context is verified separately from private LMS features, and the blue palette is proposed rather than confirmed brand tokens.

Deliver baseline audit, phase plan, research evidence inventory and scope cuts. Do not redesign yet. If existing app cannot run, isolate blocking error and propose smallest repair for Phase 1.
```

Gate: baseline status known; no unsupported claim; core workflow matrix and actual evidence inventory recorded.

## Phase 1 — design tokens, shell and shared data foundation

```text
Execute Phase 1 only. Implement or refactor one central Academic Blue design token system from DESIGN.md. Remove legacy green/terracotta brand styling, serif headings, dark theme controls and prohibited visual effects from active UI. Keep semantic green for success and muted contextual file colors. Use Inter or readable system fallback, white workspace, light cloud sidebar, restrained radius, visible focus and functional shadows. Do not merely overlay a new stylesheet while leaving conflicting themes. Set color-scheme: light and test dark OS preference without disabling accessibility overrides.

Build/reuse AppShell, course selector, role switch, route navigation, Button, SearchField, Tabs, Dialog/Drawer, Status, EmptyState, FileTypeTile, ModuleAccordion and ResourceRow primitives as needed. Use consistent keyboard semantics, accessible names and mobile navigation. No dead pages. Routes /modules and /announcements and existing valid detail navigation should remain; / redirects to Modules. Use real current route/role/course state and preserve context where safe.

Establish normalized, course-scoped entities and selectors for Course, Module, Resource, file versions, Announcement, PrepPack, CourseFact, FactLink, FactChange, AccessRecord and student activity. Use stable IDs and one shared source of truth. Keep actual blobs in IndexedDB or existing durable file store; metadata commits must be atomic where related records change. Implement versioned storage/migration without silently losing previous user data. Seed only on first use, not on refresh. Handle corrupt/quota errors visibly. Validate visibility selectors: student cannot see draft resources, modules or announcements; role switch is a local demo, not real auth.

Seed meaningful academic content: CS201 Week 14, 15 modules, 8 published resources each (120), 200 demo students; optional draft examples additional; CS305 empty. Follow Blueprint V2 module topics. Give sample records stable IDs, titles, original filenames, metadata, types, sizes and tags. Use original or licensed sample content. Build genuine small sample files, including a two-page Lab 7 PDF with the old 30 Nov deadline on page 2; core records must open and download. Prefer all downloadable seed records to resolve valid files; use links only where real, and explicitly explain unavailable media rather than fake playback. Use actual blob sizes rather than decorative values. Fix date-only rendering to avoid timezone shifts. Seed Lab 7 fact at 30 Nov, linked historical messages and Prep Pack, independent prep date, and clearly labelled example prior access if useful; no correction published yet. The current Week 14 prep is Graph Algorithms. Do not hardcode counts in UI.

Acceptance: both routes render with a shared shell, roles and courses switch correctly, CS201 counts and CS305 empty state work, drafts stay hidden, refresh does not reseed, central tokens dominate, mobile shell has no overflow. Run baseline checks and report. No full feature implementation beyond foundations in this phase.
```

## Phase 2 — Student Modules, Resource Discovery and Resource Passport

```text
Execute Phase 2 only. Build the Student Modules route as the primary student experience. Use Academic Blue, not old reference colors. At 1440px show compact sidebar, breadcrumbs/course identity, readable 28–32px heading, actual module/resource counts and prominent full-width search before decorative content. One small upcoming Graph Algorithms preparation panel (or no panel when none exists), white/pale blue surface, modest matte paper/books/graph illustration, one blue CTA. No giant hero. Tabs By module / All resources / What's new; optional saved/recent quick views using same records. At small width, remove nonessential right rail and art from search mode.

Implement all 15 collapsible modules in order; compact counts, status, expand/collapse all or clear current-week jump, optional Start Here objectives and recommended sequence. Keep every module reachable, no pagination trap or carousel. Resource rows: labeled file tile, title, type, actual size, module context when needed, required/optional, current linked fact, version/change status, direct Open/Download and optional Bookmark. Use data-derived current facts via selector now, so Phase 5 doesn't need a UI rewrite. Separate action buttons from accordion toggles; ensure keyboard works.

Universal course search covers title, original filename, tags, description, module and published announcement text; group results by type and show context, real result count, clear input, type/module filters and clear-filters state. Include Lab 7, rotations, Lecture_17.pdf, BFS, Week 8 and exam preparation test cases. No claim of semantic/full PDF text search unless implemented. Use case-insensitive token matching/ranking, exact title/filename matches first. Avoid search delay and unneeded hero/rail when results present. Saved and recent views share IDs and role visibility; implement if straightforward, else defer cleanly.

Resource Passport opens via stable resource link from any view: title, original filename, module, format/actual size, required/optional, current fact, file version, instructions, available related resources/announcement, accessible formats only when present, on-demand PDF preview or direct download fallback. Show placeholder only while actual loading, not a fabricated document. Record open and downloadRequested separately, with file version and fact revisions. Keep an accessible alternative to embedded viewer, keyboard focus and back navigation. No autoplay. For unsupported format/unavailable resource show explanation, not broken preview. Prepare shared FreshnessNotice slots above preview and before download; actual corrections come Phase 5.

Implement primary 390px and 320px mobile layout now: course header, search, compact urgent/prep content, tabs/filter panel and list; 44px preferred targets, 16px inputs, wrap long filenames; no horizontal overflow, no hover dependence. Student empty course/no results/empty saved states are functional and calm. Use actual local progress only; skip invented counts or progress charts.

Acceptance: find Lab 7 without opening modules; topic and filename search succeed; open and download real Lab 7 PDF (old date before correction); navigate all 15 modules; verify 120 published resources; empty course works; keyboard, 390 and 320px search flow tested; state remains after refresh. Report measured timing only if actually tested, target within 15s not a claimed result.
```

## Phase 3 — Professor Modules, upload and publication recovery

```text
Execute Phase 3 only. Build/refine Professor Modules with same shell, typography and tokens. White dense workspace, no large hero, compact title and counts, secondary Add module, blue Upload materials, contextual search and All modules / All resources / Drafts. Module rows show count, visibility and Add material plus named overflow. Create/edit title, sequence, optional objective/description and draft/published status. Support rename, move/reorder with accessible Up/Down or destination selector, publish/unpublish and destructive confirmation. Show empty course with Create first module, not decorative empty dashboard.

Implement actual file chooser and drag/drop (Browse always present) with selected destination and multi-file upload queue. Store selected file blobs durably in IndexedDB or existing file service; actual name, MIME, bytes and size. Use genuine local processing status or clearly labelled deterministic demo transfer states, including at least one mid-upload and one failed file with retry. Provide a reachable demo failure mechanism (e.g. clearly named developer/reviewer scenario toggle, not a random failure). Retry only failed file; preserve successful uploads. Allow cancel/remove/exclude, explain if original must be reselected after refresh; do not falsely claim failed bytes stored if not. File ready != published. Optional metadata uses sensible filename default, description, topic tags, required/optional, supplied time. Support single upload without a wizard, multiple files in one queue. External link only if usable, validate URL.

Implement save draft and publish materials-only end-to-end; stage publish-and-announce review for Phase 4, no inactive fake control. Validate selection ready, no empty publication, no dangling resource links. Save drafts persistently, keep unpublished content hidden from student, explicit exclude failed items. Pending state prevents repeated submission; success links to student view; failures preserve draft. File replacement keeps resource ID and increments file version only when new file is successfully stored/published; keep existing links valid. Fact correction is a separate action implemented in Phase 5; don't confuse the two. If time limited, simplify advanced version history and reorder but preserve core creation/upload/publish.

Test empty course creates module, uploads actual small files, simulates one failure, retries, publishes, switches student and opens/downloads exact bytes; refresh after upload and after publishing; preserve other files if one fails. Test cancellation and draft visibility. Check controls and progress announcements with keyboard/mobile. Report actual storage limitations and any unfinished optional functions.
```

## Phase 4 — Announcements for both roles and Connected Prep Packs

```text
Execute Phase 4 only. Build both Announcements views with existing shell and blue-white system. Student: compact chronological noticeboard, search, All/Unread/Important/Corrections filters, pinned important update, author/date/category/read status, direct resource links and optional acknowledgement. Keep old message snapshot intact; reserve separate current-fact notice from shared selectors. Mark read/unread and acknowledgement are separate, not proof of learning. Empty and no-results states. Mobile single column; no card-heavy social feed.

Professor: Published/Drafts/Corrections list, search, title/type/date/status/audience, New announcement. Reuse a single accessible composer from standalone announcements, module publication and future correction flow. Required title/body; optional category, priority/pin, linked resources, acknowledgement. Use structured data for linked facts, preserve authored prose. Save draft and student preview. Validate all links belong to selected course and are visible or part of same publication.

Implement before/during/after announcement publication for 200 simulated students: preview exact title/body/resources/audience, pending state with disabled duplicate submit and useful status, success showing publication to demo course / 200 students with access and view link. Add recoverable failure scenario with preserved draft. Audience is derived from course not hardcoded; no fake emails delivered, opens or learning statistics. Do not dispatch external notifications. Use atomic metadata update and operation ID for retry/deduplication.

Connect professor's upload review to Publish materials and announce, with lightweight optional Prep Pack. Select existing/new ready resources by stable ID, instructions, required/optional, optional supplied preparation time and separate preparation date. One commit publishes materials + companion announcement + pack reference; no duplicate file bytes. A simple materials-only publish remains available. Students can access same pack from Modules and Announcements, open each linked file; optional voluntary checklist only if state-derived. Layered academic paper cover is small, white/pale-blue, not a decorative poster. Publish groups into one event; use minimal event feed for What's new now, expand correction details in Phase 5.

Test standalone draft/preview/publish/failure/retry, linked publication after upload, switch student, read announcement and open exact actual file, refresh persists, draft never visible, audience matches course, duplicate submit no extra records. Capture actual before/during/after states (explicit simulation if no network). Keep detailed cohort analytics deferred.
```

## Phase 5 — Freshness Layer, the single flagship

```text
Execute Phase 5 only. Read Blueprint V2 section 27 carefully. Implement the deadline-only Freshness Layer end-to-end, not a decorative badge. Use normalized CourseFact, FactLink, FactChange and AccessRecord scoped to course; one fact ID for Lab 7 due date linked to resource, module, Prep Pack and two historical announcements as applicable. Derive current display from selectors. Keep separate preparation deadline and resource file version. Initial date 30 Nov 2026; actual reviewer action changes it to 3 Dec 2026; date-only safe representation. Original real Lab 7 PDF page 2 still says 30 Nov. Historical text stays exactly as originally published.

Professor action from Lab 7 resource: Correct course information. Open focused drawer with title, current date, new date input, page-specific correction note (required or strongly prompted for known PDF conflict), optional reason. Show validation for unchanged/invalid date, cross-course link, missing required note. No change on draft, preview or cancel. Calculate impact from actual relationships, deduplicate linked entities and identify render surfaces (module row, search, saved/recent, preview, What's new); distinguish audience from delivery. Do not hard-code 1 pack/2 messages if actual data differs. Show 200 demo audience from course. Generate companion template announcement with labelled previous/current dates, linked resource and editable explanation. Label “Drafted from your change”; no AI feature. Preview as student, then Publish correction and announcement.

Commit fact revision, immutable change event and companion announcement atomically in one persisted application state update or transaction. Stable operation ID prevents duplicate records; failure must leave old published fact and preserve draft. Pending state and recovery. In local prototype make transaction/failure behavior explicit; no external notification claim. Cancel leaves all student views unchanged. Do not increment file version for fact-only change. Resource replacement stays separate. Keep the prior access snapshot and use only relevant revisions to calculate warning.

Student: use shared FreshnessNotice variants on module rows, all resources/search results, saved/recent if enabled, Resource Passport and preview, linked Prep Packs, new correction announcement, separate live-value notices on historical announcements and grouped personal changelog. Compact row says “Corrected · Due 3 Dec (previously 30 Nov)”. Detail academic amber slip shows labels, current date emphasized, professor, date/note/page and original-PDF-unchanged statement. Display before preview and download. Keep correction visible after changelog dismissed. Prior download warning only for recorded request before correction; identify seeded history as illustrative; distinguish open from download and no claim of completed transfer or remotely modifying external copies. Show correction history; do not rewrite old text or PDF. Do not propagate to unrelated prep deadline, course or unlinked prose.

Acceptance tests: seed original value and valid PDF; preview/cancel -> no change; publish -> exactly one fact revision/event/announcement; verify module row, search, Resource Passport, actual PDF, Prep Pack, old and new announcements and What's new all reflect intended values; old text/PDF bytes unchanged; independent fact unaffected; prior-access warning accurately conditional; refresh persists; duplicate operation no extra event; forced failed write no partial state; retry works; 320/390 mobile correction readable. Test using a 300-student demo audience only if easy to vary; state this proves relationship design, not concurrent delivery. Report exact tests and limitations. No new fact types, PDF rewriting, AI parsing or full backend.
```

## Phase 6 — visual polish, engagement, responsive and accessibility review

```text
Execute Phase 6 only. Inspect actual existing UI and references, then refine without breaking functions or changing the product model. The goal is a more WHITE, professional blue-and-white Scholera experience with premium tactile depth, not an AI template. Apply DESIGN.md Revision 3 consistently to all four role views, drawers, dialogs, empty states, mobile, errors and corrections. Use white main surfaces and cloud sidebar, blue accent only, navy text. Remove old cream/terracotta/green brand styling, serif headings, glow/gradients, excessive nested cards, decorative badges, giant banners and fake stats. Keep semantic status colors. Make labels readable and short, consistent left alignment, 16–24px group spacing, good hierarchy. Use 4–8px radii and one modest raised Prep Pack/overlay where useful. Do not enlarge rows so much that 15 modules become endless scrolling. Avoid squeezing content into narrow three columns. Search and primary actions above decoration.

Add only a few lightweight custom matte SVG illustrations: Graph Algorithms / academic book stack for the upcoming preparation feature, layered paper cover for Prep Pack, optional small empty-course illustration. Use solid navy/blue/pale blue/white/ochre colors and restrained solid shadows, no gradient, no gloss, no random 3D floating objects. Keep illustrations aria-hidden if decorative, tiny on phone, absent in search mode. No Three.js or heavy dependency. Resource-type tiles consistent and text-labeled. Use CSS motion 120–240ms for hover/press, accordion, drawer, progress and save confirmation; reduced motion disables nonessential movement. Keep real state feedback and no fake progress. Optional recently opened/saved/voluntary checklist only if already viable; no compulsory gamification, confetti, unrelated roadmap, metrics or invented reading positions.

Polish key screens individually: Student Modules desktop, Student Announcements desktop, Professor Modules desktop, Professor Announcements desktop, search results, Resource Passport/correction slip, Prep Pack, upload queue ready/mid/failed, announcement review/pending/success/failure, correction editor/impact/review, CS305 empty course both roles. All share components. Mobile prioritize Student Modules, search results, corrected preview and announcements; professor forms must reflow too. Test widths 320, 390, 768, 1024, 1440 and optionally 1920, at 200% text zoom, with dark OS. Keep sticky header/footer from hiding content/focus, no horizontal page scroll. Large touch targets ~44px; avoid hover-only actions. Use keyboard-only navigation, skip link, focus visible, dialog focus trap/return, Escape, semantic landmarks, labels/errors, aria-live progress/status, non-drag alternatives, color-independent corrections. Test contrast against actual backgrounds; target WCAG 2.2 AA, do not claim full compliance. Run automated accessibility check if available and manual task checks.

If browser tools exist, capture actual before/after screenshot comparisons at desktop and mobile and inspect them for clipping, small text, crowded rows and inconsistent alignment. If unavailable, report that and give manual checklist. Preserve actual file access, data, correction state and all Phase 2–5 tests; do not make visual fixtures separate app states. Only mark polished after checking actual renders. Do not add features that jeopardize final testing/deployment.
```

## Phase 7 — end-to-end QA, submission, deployment

```text
Execute Phase 7 only. Do a final acceptance pass against original assignment, DESIGN.md and Blueprint V2. Run available build/lint/typecheck/unit/integration tests and record exact commands, outputs, skipped cases and unresolved issues in PHASE_STATUS.md and README. Fix important regressions with minimal changes; do not start stretch features. Verify fresh browser initial seed, 15 modules/120 published resources, empty CS305, shared role/course context, real actual downloads, upload mid/fail/retry, draft and publish, announcement before/during/after demo 200, persistent data/blob after refresh, all Freshness acceptance tests including cancellation, duplicate/failure atomicity, original PDF and historical prose unchanged. Verify mobile and keyboard tasks, readable contrast, no forbidden visual styles. Use actual browser screenshots if accessible. Never fabricate test results or participant feedback.

Prepare concise reviewer-facing research artifact (1–2 pages or few slides, or equivalent concise rationale view linked in deployed app) with actual annotated screenshots from Canvas, Moodle and Blackboard and source URLs. For each include one task-specific thing borrowed and why, one shared observed workflow we deliberately avoid, then Freshness differentiation phrased as bounded documentation observation. Do not use generated UI references as competitor evidence. Explain why mobile Student Modules was chosen (student finding exact reading 20 minutes before class), our white-blue visual direction, accessibility decisions and what we cut deliberately. Include prototype limitations: local storage/device scope, simulated enrollment and publication/transfer states where relevant, no real email/backend/auth/concurrency, no external PDF rewriting, no claim full WCAG certification. Explain scalability: shared fact/event/resource references, per-user activity only if necessary, production transactions/permissions/concurrency/notification queue required. Include truthful AI usage disclosure: design decisions reviewed by applicant, AI used for research synthesis/implementation support/design iteration as actually performed; do not invent claims of independent work. Explain one flagship in interview terms.

README: how to install/run/build, demo steps, actual stack, data model, initial values and reset instructions if implemented, known limitations, test results, research sources, and link to rationale. Make reviewer walkthrough short: professor creates module/uploads files and recovers one failure, publishes with linked announcement to demo 200; student on phone searches Lab 7, opens real resource; professor corrects deadline once, student sees it across linked surfaces; refresh; empty course. If seed activity used, label clearly. Preserve user's data; reset only explicit demo reset.

Deploy using existing configured hosting or Vercel/Netlify if authorized credentials and user permission are available. Validate public URL in fresh browser, direct route reload/fallback, static asset paths and sample file links, no environment secrets. Do not claim deployment when no access; provide exact build/deploy steps and request only necessary access. The brief requires deployed link; mark it blocked if not actually deployed. Final report: what works, evidence, what was cut, remaining limitations and actual deployed URL or blocker. Do not claim all 48 old Stitch mockups must exist as pages.
```

## Optional repair prompt — use between phases when a gate fails

```text
Do not proceed to the next phase. Review the current PHASE_STATUS.md, actual failing test/console output, screenshot or described issue. Reproduce the problem, identify its root cause and repair the smallest relevant component/service while preserving existing user data, role visibility, file persistence and the Academic Blue design system. Add regression coverage if practical. Rerun relevant checks and report exact results. Do not replace the entire app, delete stored data, add unnecessary dependencies, or claim the issue is fixed without verification. If blocked, explain the blocker and a reproducible manual check.
```

## Optional final UI critique prompt — after Phase 6, only if time remains

```text
Review the actual rendered four main interfaces and essential dialogs as a senior university product designer. Compare desktop 1440 and phone 390/320 screens with DESIGN.md and the original brief. Identify the five highest-impact usability/visual defects with concrete locations and fixes, prioritizing readability, whitespace, resource discovery, compact semester density, keyboard accessibility and consistency. Fix only these defects without altering working workflows. White first, blue accent, matte academic depth; no neon, gradients, glass, AI aesthetic, glossy 3D, excess cards or unrelated page. Test after each change. Report actual screenshots/checks and remaining issues, not generic praise.
```

## Final reviewer acceptance checklist

- [ ] Research: actual annotated Canvas, Moodle, Blackboard evidence; one thing borrowed each, one observed common pattern deliberately avoided.
- [ ] Four role-based interfaces, two functional routes; no unrelated screens.
- [ ] Populated 15-module / 120-published-material course and genuinely empty course.
- [ ] Student can search by known file and topic, open/download real resource, read linked announcement, see What's new.
- [ ] Professor creates module, adds actual materials, sees mid-upload/fail/retry/ready, publishes or saves draft.
- [ ] Announcement preview/pending/success to 200 demo students, recoverable failure, no duplicate.
- [ ] Connected Prep Pack links same resources, normal upload remains easy.
- [ ] Freshness single deadline update, calculated impact, template draft, all linked current views, original PDF and historical prose intact, prior-copy warning conditional.
- [ ] Refresh persistence for data and actual blobs; draft visibility and course isolation.
- [ ] White-first blue tokens, accessible text, compact lists, purposeful matte depth, no forbidden UI motifs.
- [ ] Phone Student Modules (320/390), keyboard, focus, reduced motion, error states tested.
- [ ] Actual evidence, honest simulation and limitations, cuts, AI disclosure, public deployed link or documented blocker.

The assignment is not a test of how many features or pages you can generate. It is a test of whether the chosen design solves the professor and student tasks clearly, survives refresh, handles errors and can be explained by the applicant. Finish the core before polishing optional ideas.
