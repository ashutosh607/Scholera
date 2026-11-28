# DESIGN.md — Scholera CourseFlow | Academic Blue

**Revision 3 — selected visual direction.** White-first, blue-accented, light-only university software. Replaces all prior green / Modern Campus and terracotta / Creative Academia visual instructions, including legacy screenshot colors and section 15 of the V2 product blueprint. Product principle: **Publish once. Find instantly. Stay correct.**

## 0. Authority and instructions for Astra

Read this file and `Scholera_CourseFlow_Master_Blueprint_v2_Freshness.md` before changing code. The original internship brief is highest authority. The blueprint governs product behavior, workflows, normalized data, required states and scope. This file governs visuals and component interaction. `IMPLEMENTATION_PHASES.md` governs sequencing and acceptance gates. Old Stitch prompts, generated mockups and screenshots are layout inspiration only: their colors/fonts are obsolete. Do not blend palettes. This is a proposed Scholera-inspired palette, not a verified internal brand guide. Use actual supplied official assets if available; otherwise use plain Scholera text, not a fabricated official logo.

Inspect the repository first; preserve working behavior and existing user changes. Use the existing stack and reusable components when practical. Do not rebuild the app just to reskin it. Centralize tokens, keep data-derived UI and never hard-code inconsistent deadlines, resource counts or fabricated metrics. All visible primary actions must work; defer unimplemented secondary features rather than show dead buttons. Keep the two core routes and four role views; no unrelated LMS pages. Treat local role switching and enrollment counts as demo behavior, not security or real delivery.

## 1. Design identity — Academic Blue

Bright, quiet, crisp, friendly, contemporary. White is the dominant surface, with blue used to communicate interaction, not to paint every panel. Navy establishes hierarchy. Light cool-gray surfaces and borders separate navigation and secondary content. A small number of tactile matte academic illustrations, layered paper covers and restrained shadows introduce depth. The visual goal is an efficient academic workspace with a little personality, not a landing page, a marketing dashboard or a generic AI app.

Borrow the precision of Linear, the file scanning patterns of Google Drive, the organization of Canvas, the direct upload behavior of Moodle, the readability of university noticeboards, and the voluntary preparation feedback of Khan Academy. Scholera's public site emphasizes connected course experiences and distinct role workspaces: https://www.scholera-inc.com/ (reviewed 28 Nov 2026). Its authenticated LMS and official color tokens were not verified. Do not imitate its marketing animations or AI features.

Student interface: inviting, clear, immediate resource search and preparation, selective subject-specific illustrations. Professor interface: denser, faster, more neutral, no large hero. Same design system, different information priorities.

## 2. Hard constraints

- Light theme only, even when the operating system uses dark mode. No theme toggle. Respect browser accessibility overrides.
- No gradients of any kind, neon, purple-blue gradients, glassmorphism, backdrop blur, frosted translucent cards, glow, sparkles, wands, AI badges, AI chatbot bubbles, glossy 3D assets, particles or animated mascots.
- No oversize greeting/marketing banners, decorative KPI dashboards, irrelevant charts, gratuitous cards, excessive pill shapes, scroll hijacking or parallax.
- No compulsory gamification, points, streak pressure or invented progress. Engagement comes from successful task completion, continuity and useful feedback.
- Never sacrifice text contrast, keyboard support or data correctness for appearance. Never hide important actions in hover-only controls.

## 3. Design tokens

| Token | Value | Role |
|---|---|---|
| `--primary` | `#2455C3` | Primary buttons, links, selected navigation |
| `--primary-hover` | `#1D439D` | Hover and pressed states |
| `--on-primary` | `#FFFFFF` | Primary button text |
| `--canvas` | `#FFFFFF` | Main page background |
| `--surface` | `#FFFFFF` | Content and forms |
| `--sidebar` | `#F6F8FC` | Light navigation |
| `--surface-muted` | `#F6F8FC` | Secondary group surfaces |
| `--selected` | `#EAF0FC` | Selected row, preparation accent |
| `--blue-mid` | `#8CA9E7` | Decorative illustration midtone only |
| `--blue-light` | `#C5D5F8` | Decorative illustration highlight |
| `--ink` | `#172B4D` | Navy text and headings |
| `--muted` | `#526176` | Metadata and supporting text |
| `--border` | `#DFE5EF` | Decorative dividers |
| `--border-control` | `#7B8BA4` | Essential control boundaries |
| `--focus` | `#2455C3` | Visible focus ring |
| `--correction` | `#87591B` | Correction text and icon |
| `--correction-bg` | `#FFF2D9` | Academic correction slip |
| `--correction-border` | `#E2C68C` | Decorative amber edge |
| `--success` | `#276749` | Success and voluntary progress |
| `--success-bg` | `#E5F1EA` | Success surface |
| `--error` | `#B42318` | Error and destructive controls |
| `--error-bg` | `#FCE8E5` | Failure surface |
| `--ochre` | `#D9B66F` | Illustration accent only |

Suggested visual balance: 75% white, 15% neutral light surfaces, 7% blue and 3% contextual accent. Not a quota. Avoid enormous blue cards, a dark sidebar or saturated background. Amber signifies correction; red signifies actual failure/destruction; green signifies success or voluntary preparation. Use labels and icons as well as color.

### Contrast checks (computed WCAG relative luminance)

| Pair | Ratio |
|---|---:|
| Blue / white | 6.64:1 |
| Blue / selected pale blue | 5.81:1 |
| Blue / cloud | 6.25:1 |
| Navy / white | 14.10:1 |
| Slate / white | 6.31:1 |
| Slate / cloud | 5.93:1 |
| Amber / correction background | 5.45:1 |
| Green / success background | 5.80:1 |
| Control border / white | 3.46:1 |

These tested pairs are not a complete accessibility audit. Keep small text opaque. Check other combinations and non-text control contrast (3:1 where applicable). The decorative border is not an adequate sole indicator for an input boundary.

### CSS starting point

Map to the existing Tailwind or CSS token system rather than creating competing themes.

```css
:root {
  color-scheme: light;
  --primary: #2455C3;
  --primary-hover: #1D439D;
  --on-primary: #FFFFFF;
  --canvas: #FFFFFF;
  --surface: #FFFFFF;
  --sidebar: #F6F8FC;
  --surface-muted: #F6F8FC;
  --selected: #EAF0FC;
  --blue-mid: #8CA9E7;
  --blue-light: #C5D5F8;
  --ink: #172B4D;
  --muted: #526176;
  --border: #DFE5EF;
  --border-control: #7B8BA4;
  --focus: #2455C3;
  --correction: #87591B;
  --correction-bg: #FFF2D9;
  --correction-border: #E2C68C;
  --success: #276749;
  --success-bg: #E5F1EA;
  --error: #B42318;
  --error-bg: #FCE8E5;
  --ochre: #D9B66F;
  --font-ui: Inter, system-ui, -apple-system, BlinkMacSystemFont, sans-serif;
  --radius-sm: 4px;
  --radius-md: 8px;
  --radius-feature: 12px;
  --shadow-feature: 0 2px 8px rgba(23,43,77,.06), 0 1px 2px rgba(23,43,77,.05);
  --shadow-overlay: 0 12px 32px rgba(23,43,77,.14), 0 2px 8px rgba(23,43,77,.06);
  --duration-fast: 120ms;
  --duration-normal: 180ms;
  --duration-panel: 240ms;
}
body { margin: 0; font-family: var(--font-ui); color: var(--ink); background: var(--canvas); }
:focus-visible { outline: 2px solid var(--focus); outline-offset: 3px; }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: .01ms !important; transition-duration: .01ms !important; scroll-behavior: auto !important; }
}
```

## 4. Typography, spacing and layout

Use Inter throughout (system sans fallback). Remove legacy editorial serif and mono font requirements. One family increases consistency and reduces dependencies. Use sentence case, 500–650 weight for hierarchy and tabular numerals for counts/dates where helpful. Avoid tiny uppercase text, excessive letter spacing and marketing slogans.

| Style | Size / line-height | Weight |
|---|---|---|
| Course / page title | 28–32px / 1.2–1.3 | 600–650 |
| Panel heading | 20–22px / 1.35 | 600 |
| Section heading | 17–18px / 1.4 | 600 |
| Resource title | 15–16px / 1.45 | 500–600 |
| Body and controls | 15–16px / 1.5 | 400–500 |
| Metadata | 13–14px / 1.45 | 400 |
| Compact label | 12–13px / 1.4 | 500–600 |

Use 16px mobile inputs; allow wrapping, no essential text only in tooltips. Mobile headings 24–28px. Spacing scale 4, 8, 12, 16, 20, 24, 32, 40, 48px. Desktop main content padding 24–32px; mobile 16px. Sidebar 224–240px; optional rail 260–300px at wide widths only. Use one main content scroll area, avoid multiple competing nested scroll regions. Keep line lengths in prose reasonable. Module rows min 52–64px; resource rows min 56–72px, grow with content. Use dividers/group borders rather than nested cards. Button height 40–44px, prefer 44x44 touch targets. Radius 4px small controls/tiles, 6–8px panels, 12px selected feature surfaces. Round avatars, not every status.

Desktop 1440px design reference, fluid at 1024/1280/1440/1920. Collapse rail below content or hide nonessential rail at smaller widths; do not shrink text. Under about 768px use single column with accessible compact navigation. Test 320 and 390 CSS px. No horizontal overflow in core workflows. Preserve essential labels in mobile actions; keep optional controls in a clearly named More menu.

## 5. Visual depth and illustrations

Create a tactile 2.5D academic style with lightweight original SVG, solid fills, visible paper edges, stacked sheets and limited matte shadows. Use one modest 110–180px illustration in the upcoming preparation panel on desktop and smaller or no art on phone/search mode. Use subject-specific graph nodes, books, folders and document covers. Use navy, blue, pale blue, white and occasional ochre; no gradients, glossy objects, heavy 3D runtime, random floating shapes or animated mascots. Decorative SVG uses aria-hidden; meaningful diagrams get an accessible alternative. Avoid image-loading dependencies for core content.

Layered Prep Pack cover is a visual cue for a collection; never mistake it for actual document preview. Resource Passport preview must show actual file content if supported; otherwise download fallback. Use small elevation for featured panels and overlays only, not every file row. No giant hero; search always above decoration. Professor pages have no promotional hero. Motion is 120–240ms functional feedback (hover, expansion, drawer, progress, bookmark), no looping decoration, respect reduced motion.

## 6. Shared application shell and seed contract

Only `/modules` and `/announcements` as core routes with Student/Professor variants; `/design-rationale` is a reviewer aid. Redirect `/` to Modules. All resources, What's new, saved/recent, drafts, Prep Packs, previews and correction editor are tabs/filters/details/drawers, not separate LMS pages. Shared course selector, clearly labelled demo role switch, consistent course context, Modules and Announcements links. Student saved/recent links; professor drafts/student preview. White main area; light cloud sidebar with pale blue selected row and blue leading indicator. No dead navigation. On phone use concise navigation with visible labels and reachable course/role selector; bottom nav must not obscure focus/content.

Default demo is Week 14 of 15, CS201 Data Structures & Algorithms, Prof. Sharma, 200 simulated enrolled students, 15 modules and 120 **published** resources. Optional draft examples are additional; all counts reflect actual role-visible data. CS305 Computer Networks is truly empty. Current preparation is Week 14 Graph Algorithms (or newly published next-week preparation), while Lab 7 belongs to Week 8; old material can receive a late-semester correction. Use a stable explicit demo date context (28 Nov 2026) instead of mixing current week labels and device clock. Initial Lab 7 fact: 30 Nov 2026, unchanged real PDF page 2. Reviewer publishes new date 3 Dec 2026. Never seed the correction as already completed in the default demo. Include an independent preparation deadline to prove no unintended update. Seed linked old announcements, Prep Pack, and explicitly labelled illustrative prior-download record as described in blueprint section 27. Provide a confirmed demo reset only if needed; never reset automatically.

## 7. Four core interfaces and supporting states

### 7.1 Student Modules — primary mobile and desktop experience

Desktop hierarchy: compact breadcrumbs/course context → page title and accurate counts → prominent course search → small preparation panel (pale blue or white with one illustration) → By module / All resources / What's new tabs → compact module list with optional right rail. Search mode suppresses nonessential prep art/rail and emphasizes results. Offer filename, title, topic, description, module and published announcement search, result count and filters (type, module, required/optional; extras only if time). Search results include module context, file type/size, actual current fact, Open and Download; bookmark where implemented. Show no-results with clear filters. Keep all 15 modules accessible; collapse all / expand relevant module, no random color for each module number. Optional current-week jump. Start Here objective, suggested sequence, required vs optional grouping without forcing traversal. Compact What's new grouped by publication event and persistent seen state. Saved and recently opened are views of the same resource IDs. Right rail only when wide; use actual voluntary preparation completion, not invented progress.

Resource Passport: accessible detail drawer/full screen on phone; resource title, filename, module, size/type, required/optional, file version, current linked fact, note, related announcement, open/download, previous/next if implemented, alternative formats/transcripts only if available. Corrected notice above preview and before download. PDF on demand, no autoplay. Unsupported preview and unavailable resource states must be clear. Record open and download requests separately; do not claim download completion. Reading position only if tracked.

### 7.2 Student Announcements — academic noticeboard

Same course shell. Heading, unread count, search, All/Unread/Important/Corrections (action-required if supported). Compact chronological feed with pinned important items, title, author/date, category, read/unread state, clear links to materials and Prep Packs. Use white surfaces and dividers; amber only for corrections. Detail shows original message and relevant action. Historical wording is immutable; separate live current-value notice for linked facts. Opening is not acknowledgement or learning; explicit acknowledgement only when requested. Empty state and search no-results. On mobile a single column, direct actions and readable dates.

### 7.3 Professor Modules — efficient management

Same shell and tokens, denser layout, no hero. Heading, actual counts, Add module (outlined), Upload materials (blue), search and All modules / All resources / Drafts. Compact accordion rows with counts, status, contextual Add file and named overflow. Create/edit module: required title, suggested sequence, optional objective/description, draft/published visibility. Reorder/move with keyboard-friendly buttons or destination selector; edit metadata, add external link, replace version, correct information, publish/unpublish/delete with linked-impact confirmation. Drafts hidden from Student. Empty professor course clear Create first module action; empty student course explains lack of available material.

Upload drawer/workspace: destination selector, Browse files + drag/drop, per-file name/type/actual size, progress/pending, ready, failed, retry, remove/exclude. Persist real file blobs. A simulated transfer failure/progress control must be explicitly labelled demo; do not claim real network activity. Preserve successful files and retry only failed. Metadata optional, sensible filename-based title defaults. Choose draft, publish materials only or publish and announce (optional Prep Pack). Review selected ready files/visibility and audience. Avoid dangling links; prevent duplicate submit. Confirmation links to student view; failure preserves drafts. Excluded failed files are not published; keep retryable draft/queue data where feasible and explain any reselect requirement.

### 7.4 Professor Announcements — communication workspace

Heading, New announcement, search, Published/Drafts/Corrections, compact list with title/type/date/status and audience. Reuse one composer for standalone, publish-from-Modules and correction draft. Required title and message; optional category, pin/priority, linked resources and acknowledgement. Preview and audience review; only eligible published or atomically publishing resources may be linked. Before/during/after states, pending prevents repeat submits, success shows published to demo course / 200 students with access, not "200 emails delivered". Failure retains draft and offers retry. Basic local read/ack tracking if implemented; detailed cohort analytics postponed. Student preview uses same records.

## 8. Freshness Layer — flagship design and data behavior

Keep one shared fact, one correction event and one companion announcement, not independent deadline strings. The existing V2 section 27 is authoritative for data and behavior. Separate fact revision from file version. Deadline fully implemented; room/class time schema extensible but optional. Stable resource IDs and course-scoped links. Editing or previewing is not publishing; cancel leaves live data unchanged. Commit fact, event and announcement atomically with stable operation ID. Failure retains draft/old fact; prevent duplicate publication. Do not overwrite unrelated facts or historical prose. Store actual linked impact counts, not hardcoded screen strings.

Professor editor: Lab 7 / Week 8 → current date → new date → page-specific note for known PDF conflict → optional reason → calculated impact preview (resource/module, Prep Pack, linked past announcements, affected search/saved/preview/What's new surfaces and demo audience) → editable template announcement labelled **Drafted from your change** → preview → publish correction and announcement. Date-only values avoid timezone shift; if actual time is provided label timezone explicitly. Validate changed value and course scope. Show pending, success and failure.

Student correction is an academic errata slip: white/amber surface, thin amber edge, small file-pen/info icon, labelled Previous and Current dates, current date emphasized in navy or blue, explicit note that original PDF remains unchanged. The original handout still says 30 Nov on page 2; show current 3 Dec above it. Show a prior-download-request warning only when an earlier relevant access record exists; label seeded example history as demo and distinguish opens from downloads. Never claim external copies were tracked or remotely changed. Keep notice visible after changelog dismissal. Compact row format: `Corrected · Due 3 Dec (previously 30 Nov)`; readable without color or strikethrough. Historical announcements retain text; linked current-value notice separate. Prep deadline may be distinct. Show correction history and grouped changelog. No AI labels or decorative magic effects.

## 9. Connected Prep Packs, engagement and resource identity

Optional linked academic collection: instructions, required/optional readings, supplied estimated time, optional preparation deadline, direct open/download. Reuse stable resource IDs and fact links. One publication from Modules can create a related announcement. No duplicate files, no forced pack for single upload. Layered paper cover for prep feature only. Voluntary checklist derived from real state if implemented; never infer learning from opening. Continue reading means recently opened unless actual position tracked. Optional semester navigation uses 15 labeled real actions; do not build decorative slider or duplicate full roadmap. Total file size optional if accurate. Defer ZIP/offline sync.

| Type | Icon | Tile / ink |
|---|---|---|
| PDF | FileText | `#FCE8E5` / `#B42318` (file tile only, not error status) |
| Slides | Presentation | `#FFF2D9` / `#87591B` |
| Video | Video | `#EAF0FC` / `#2455C3` |
| Code | CodeXml | `#E5F1EA` / `#276749` |
| Lab | FlaskConical | `#F0E9E4` / `#784C38` |
| Reference | Link | `#F6F8FC` / `#526176` |

Use 32–40px file tiles, 18–20px Lucide functional icons, consistent stroke width, text labels and accessible icon-button names. Never use file color alone to imply status. Do not show unavailable media as playable.

## 10. Component contract

| Component | Required behavior |
|---|---|
| Button | Solid blue primary, outlined neutral secondary, text tertiary; pending/disabled/focus states |
| SearchField | Actual labelled input, clear, result count, visible border; optional slash shortcut outside text inputs |
| Tabs | Underline/selected state; accessible semantics and keyboard operation |
| ModuleAccordion | Real expansion, counts, aria-expanded; separate action buttons |
| ResourceRow | Context, type/size, current fact, open/download, wrap |
| ResourcePassport | On-demand real preview, correction before preview, accessible detail |
| PrepPack | References stable resources, optional art/checklist |
| FreshnessNotice | Shared row/full/history variants derived from fact state |
| ImpactPreview | Actual dependency counts and scope, audience clearly demo |
| AnnouncementItem | Author/date/category/read status and direct link |
| UploadQueue | Individual progress, failure, retry, remove/exclude |
| Dialog / Drawer | White, labelled, visible close, Escape, focus trap/restore when modal; mobile full-width |
| EmptyState | Short explanation, useful action, optional small illustration |
| Status / Toast | Text/icon, live-region feedback; durable inline error and success, not transient-only |

## 11. Accessibility and responsive gates

Target relevant WCAG 2.2 AA, not untested compliance. Semantic headings/landmarks, skip link, form labels and field errors, descriptive links, visible focus not obscured, keyboard navigation, status/progress announcements, accessible dialogs/disclosures, non-drag alternatives, color-independent status, reduced motion. Aim 44x44px tap areas (preferred target, not universal AA minimum). Test 200% text resizing and 320px reflow, 390px phone, 768/1024/1440 widths, OS dark preference. Search first on mobile; no sticky elements swallowing viewport. Keep file sizes visible and direct downloads; lazy preview, no autoplay. Support existing transcripts/captions/alternative formats only. Accessible shell does not fix inaccessible documents; do not promise automatic conversion. Manual keyboard and real-device or browser checks complement automated audit.

## 12. Required states and quality gates

Required: empty course, populated course 15 modules/120 published materials, both roles, phone Student Modules, file mid-upload/failed/ready, announcement before/during/after to demo audience 200. Also cover empty module, no-results, empty saved/announcements, draft hidden, partial batch, unsupported preview, removed resource, corrected and prior-copy states, replace version, historical announcement, pending/failed correction, cancelled preview, post-refresh. Implement variants of reusable components rather than new pages.

- [ ] No old terracotta/green brand palette or serif headings left in active UI; semantic green success remains allowed.
- [ ] White-first layout, readable search above art, compact course list and no hero on professor pages.
- [ ] Both role views share actual state; counts are derived, drafts hidden.
- [ ] Real files persist and reopen after refresh; error recovery preserves successful uploads.
- [ ] Announcements show before/during/after plus recoverable error and accurate demo audience.
- [ ] Freshness changes one linked fact, all affected live views agree, unchanged PDF and old message preserved.
- [ ] Correction preview/cancel changes nothing; failed write and duplicate submission do not partially commit.
- [ ] Mobile 320/390, keyboard/focus/contrast/reduced-motion checked, no false claims about accessibility.
- [ ] No fake controls, delivery, metrics or preview; no prohibited effects.
- [ ] Research, rationale, public deployment and limitations included; test results reported truthfully.

## 13. Scope, implementation and rationale

Use `IMPLEMENTATION_PHASES.md` in order; stop and test each gate. Preserve stack if existing, otherwise React/Vite/TypeScript, simple shared state, IndexedDB for real blobs, atomic metadata commit in one store/key/transaction. Avoid unnecessary dependencies. Prioritize assignment requirements and one complete deadline correction. Defer advanced analytics, smart categorization, extra correction types, automated conversion, real multi-user notification/backend, semantic search, semester ranking, ZIP packs and full offline sync. Saved/recent and voluntary preparation are secondary if time short. Explain cuts rather than pretend finished.

The rationale: white workspace improves visual clarity in daylight/projection; blue indicates action, amber indicates correction, green indicates success. Compact lists handle Week 14; illustrations are small and useful rather than ornamental. Students search and open quickly; professors publish with clear feedback. The Freshness Layer makes the correct information visible at the point of access without modifying original documents. This is a prototype design choice, not verified official Scholera branding or measured usability performance.
