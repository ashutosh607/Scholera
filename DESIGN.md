# DESIGN.md — Scholera CourseFlow | Soft Academic

**Revision 4 — FINAL visual authority.** Selected by the user from the supplied Wordly-style education workspace reference (28 Nov 2026). Powder blue, slate navy, soft gray and mist blue; spacious, tactile, readable, light-only university software. This replaces Academic Blue Revision 3, Modern Campus, Creative Academia, and all older styling instructions. Product principle: **Publish once. Find instantly. Stay correct.**

## 0. Read first: authority, scope and preservation

- The original Scholera internship brief is highest authority. This file controls visual design, accessibility and responsive component presentation. The Master Blueprint V2 Freshness controls product architecture and intended behavior. The latest Complete Product & Feature Guide (if present, e.g. `Pasted markdown(7).md`) is the inventory of documented existing functionality, not independent test evidence. Inspect actual code and app. `IMPLEMENTATION_PHASES.md` still provides context, but its old colors, font, and stop-after-each-phase instruction are superseded for the current UI refinement by this file and `ANTIGRAVITY_UI_LOOP_PROMPT.md`.
- Do not rebuild a functioning app, change stack, reset data, or reimplement business logic merely for a new look. Keep all working features, stable IDs, course-specific facts, routes, browser storage keys and file blobs. Existing working stretch features must not be removed merely because an earlier plan deferred them. Fix genuine regressions, not scope creep.
- User-provided inspiration screenshot is an aesthetic reference, not an instruction to copy Wordly branding, calendar, course dashboard, metrics, device frames, poster layout, dark cards, or decorative background gradients. Use the four exact requested colors as anchors. Additional contrast and semantic tokens below are supporting colors, not an additional theme. This is a proposed project identity, not Scholera's verified internal brand guide.
- Use actual approved Scholera assets if present; otherwise use existing text branding. Do not invent an official logo or create unrelated LMS pages. No dead controls or fake metrics. Keep working student and professor interactions.

## 1. Design identity: Soft Academic

Reference qualities: dusty powder-blue navigation, calm dark slate text, rounded but restrained geometry, mostly paper-white content, soft neutral canvas, matte line-art academic illustrations and visible layered paper depth. Translate those qualities into a university resource workspace rather than a decorative portfolio concept.

Student UI should feel like an organized personal study desk: approachable, uncluttered, comfortable, useful. Professor UI should feel like an efficient publishing studio: same typography, palette and components; slightly denser, no promotional hero. The two should clearly belong to the same product.

White remains dominant in reading areas. Use powder blue on a desktop sidebar and small academic objects; use mist blue for preparation or selected surfaces. Use slate navy for functional primary actions, not big dark blocks. Prefer whitespace, typography and consistent alignment over repeated borders. Do not create multiple competing hero cards, KPI widgets, floating tiles or empty decorative areas.

### Non-negotiable assignment restrictions

Light theme only, including on OS dark preference; no theme toggle. No neon, gradients (even subtle ones), glassmorphism, frosted/translucent cards, backdrop blur, glowing borders, purple-to-blue effects, sparkles, magic wands, AI badges, floating chatbot, glossy 3D, animated mascots, parallax, confetti or decorative charts. No fake learning progress, streak pressure or delivery analytics. Avoid dark-filled panels that resemble dark mode. Respect user accessibility overrides, reduced motion and browser zoom.

## 2. Color system — exact requested palette and functional tokens

| Token | Hex | Use |
|---|---|---|
| `--powder` | `#B3CCE0` | Main sidebar or its inset, academic illustration faces, small visual accents |
| `--ink` / `--primary` | `#2F3B4B` | Text, solid primary actions, dark illustration outlines |
| `--canvas` | `#F4F4F4` | App frame / outer background |
| `--mist` / `--selected` | `#DDEBF7` | Preparation surface, selected row on white, contextual emphasis |
| `--surface` | `#FFFFFF` | Main content, module list, resource reading, dialog |
| `--surface-expanded` | `#F6F9FC` | Expanded nested module body surface inside parent card |
| `--sidebar` | `#B3CCE0` | Desktop navigation; full pale-blue surface, not a dark rail |
| `--surface-muted` | `#F4F4F4` | Neutral grouping, recessed controls |
| `--primary-hover` | `#24303E` | Solid button hover |
| `--on-primary` | `#FFFFFF` | Text on navy button |
| `--link` | `#365D7C` | Links on white, gray or mist only; underline in prose |
| `--muted` | `#526176` | Metadata on white/gray/mist; not on powder |
| `--sidebar-text` | `#2F3B4B` | All sidebar text, including supporting metadata |
| `--border` | `#DFE4E9` | Decorative dividers; not sufficient for critical control outlines |
| `--border-control` | `#718397` | Control boundaries on white/gray/mist; use navy on powder |
| `--focus` | `#2F3B4B` | Visible focus outline on light backgrounds |
| `--correction` | `#87591B` | Correction text and icon |
| `--correction-bg` | `#FFF2D9` | Errata slip / current-value notice |
| `--correction-border` | `#E2C68C` | Decorative edge |
| `--success` | `#276749` | Completion/success text |
| `--success-bg` | `#E5F1EA` | Success surface |
| `--error` | `#B42318` | Errors/destructive controls |
| `--error-bg` | `#FCE8E5` | Failure surface |

Suggested surface balance: predominantly white reading surface plus soft gray app frame, powder sidebar and smaller mist-blue sections. Do not attempt a strict percentage quota. Navy fills are reserved mainly for primary buttons, not full page or large cards. Selected navigation on powder should use white inset with navy text, a subtle navy indicator and an icon; no bright blue text. In main content use mist selected background and navy text. Use semantic colors with labels and icons. Do not replace amber corrections with decorative blue.

### Verified contrast pairs (WCAG relative luminance, rounded)

| Foreground / background | Ratio |
|---|---:|
| Slate navy / white | 11.36:1 |
| Slate navy / powder | 6.83:1 |
| Slate navy / mist | 9.36:1 |
| Slate navy / soft gray | 10.33:1 |
| Muted slate / white | 6.31:1 |
| Muted slate / mist | 5.20:1 |
| Muted slate / powder | 3.79:1 — **do not use for normal text** |
| Link blue / white | 6.97:1 |
| Link blue / mist | 5.74:1 |
| Link blue / powder | 4.19:1 — **use navy instead** |
| Control outline / white | 3.89:1 |
| Control outline / soft gray | 3.54:1 |
| Amber / pale amber | 5.45:1 |
| Green / pale green | 5.80:1 |
| Red / pale red | 5.58:1 |

Check actual composited colors, focus, icons and boundaries in final UI; these token checks alone do not establish WCAG compliance. Do not use white text on powder or mist. Use dark outline on powder, and two-tone focus ring where a dark control needs contrast. No opacity-based tiny faded text.

### CSS token starting point

Map these variables into existing theme/Tailwind tokens rather than creating parallel styling systems. Update charts/progress/icon fills, SVGs, all hover/focus variants and old hard-coded hex values. Preserve semantic colors and intentional document contents.

```css
:root {
  color-scheme: light;
  --powder: #B3CCE0;
  --mist: #DDEBF7;
  --canvas: #F4F4F4;
  --surface: #FFFFFF;
  --sidebar: #B3CCE0;
  --surface-muted: #F4F4F4;
  --selected: #DDEBF7;
  --ink: #2F3B4B;
  --primary: #2F3B4B;
  --primary-hover: #24303E;
  --on-primary: #FFFFFF;
  --link: #365D7C;
  --muted: #526176;
  --sidebar-text: #2F3B4B;
  --border: #DFE4E9;
  --border-control: #718397;
  --focus: #2F3B4B;
  --correction: #87591B;
  --correction-bg: #FFF2D9;
  --correction-border: #E2C68C;
  --success: #276749;
  --success-bg: #E5F1EA;
  --error: #B42318;
  --error-bg: #FCE8E5;
  --font-ui: Manrope, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  --radius-sm: 6px;
  --radius-md: 10px;
  --radius-feature: 14px;
  --radius-shell: 20px;
  --shadow-feature: 0 2px 3px rgb(47 59 75 / 0.04), 0 6px 16px rgb(47 59 75 / 0.07);
  --shadow-overlay: 0 12px 32px rgb(47 59 75 / 0.15), 0 2px 8px rgb(47 59 75 / 0.08);
  --duration-fast: 120ms;
  --duration-normal: 180ms;
  --duration-panel: 220ms;
}
body { margin: 0; font-family: var(--font-ui); color: var(--ink); background: var(--canvas); font-size: 1rem; line-height: 1.55; }
:focus-visible { outline: 2px solid var(--focus); outline-offset: 3px; }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: .01ms !important; transition-duration: .01ms !important; scroll-behavior: auto !important; }
}
```

## 3. Typography — Manrope

Use Manrope as the single interface family for headings, controls and body. Its softer geometric shapes give personality without sacrificing readability. Use existing licensed local font assets if available; otherwise add a licensed variable font using project-approved packaging/self-hosting, with `font-display: swap`, and test fallback. Do not depend on a remote font request for core rendering. If unavailable, use system fallback and document it rather than pretending Manrope loaded. No multiple decorative typefaces, unnecessary mono labels, excessive uppercase, heavy all-bold screens, tightly tracked text or extreme light weights.

| Role | Desktop size / line-height | Weight | Mobile |
|---|---|---|---|
| Course/page title | 32px / 1.22 | 650–700 | 24–28px, wraps |
| Featured prep title | 22–24px / 1.3 | 650–700 | 20px |
| Section heading | 20px / 1.4 | 650 | 18–20px |
| Panel heading | 17–18px / 1.4 | 650 | 17–18px |
| Module/resource title | 16px / 1.45 | 600 | 16px |
| Body copy | 15–16px / 1.55 | 400–500 | 16px |
| Navigation/buttons | 14–15px / 1.45 | 600 | 14–15px |
| Metadata / label | 13–14px / 1.5 | 400–550 | 13–14px |
| Inputs | 15–16px / 1.5 | 400–500 | >=16px |

Use rem-based tokens and natural wrapping. Limit line length in long announcement prose to around 65–75 characters. No permanent ellipses for essential names or corrections. Use sentence case, tabular numerals for dates/counts where supported. Avoid repeating course name, week and count in every panel. Don't shrink text to fix overflow. Keep zoom enabled.

## 4. Spacing and shell — spacious, not wasteful

Use spacing steps 4, 8, 12, 16, 20, 24, 32, 40, 48px; consistent 24–32px between major sections and 12–16px within sections. Keep module list compact enough for a long semester. A 1440x900 desktop at default zoom should show title, search, preparation summary and several module rows (target at least four collapsed rows with a typical default dataset; check actual height, not a rigid clipping rule).

- Desktop shell: full-height soft-gray canvas; powder-blue sidebar 232–248px, white content surface. Can use one 16–20px outer corner treatment on main workspace at wide widths only, not an artificial device frame; keep gutters 0–16px. Main padding 24–32px, width flexible, avoid 100vw inside parent. Center content max ~1500px within main if needed on ultrawide, not a narrow marketing column. Sidebar is independently scrollable only when necessary; one primary page scroll, avoid competing nested scrollbars.
- Sidebar: 20px internal padding; small existing brand mark and text; course selector in white or pale inset with full wrapping name and clear chevron; course metadata 13px navy, navigation with 20px consistent stroke icons. Active white inset with navy leading marker; hover pale mist. Group Modules/Announcements separately from Saved/Recently opened or Drafts/Student preview. Role switch compact, clearly labelled demo; Design rationale and Reset accessible at footer (Reset confirmation). No logout/login fake action. Avoid truncating course name or forcing footer off short screen.
- Main: breadcrumb or small course context, heading and concise metadata; Week 14 chip only if not duplicative. Search full main width or aligned with resource region. Content grid only where enough room: `minmax(0,1fr) minmax(240px, 280px)` plus 24px gap. Main resource column should have at least ~580px for desktop rows. Right rail optional based on actual container width, not screen width alone; avoid leaving an empty column during search.
- Panels: main list uses one white surface or flat rows with subtle dividers. Rounded 10px on groups and drawers, 12–14px on a featured preparation panel, 6–8px on buttons/file tiles. Do not round every piece or nest cards in cards. Borders only where needed; slight surface variation is sufficient elsewhere. Feature shadow only on one or two key surfaces and overlays. No fake frame or floating dashboard stack.
- Module header min-height 56–64px, padding 12–16px, natural height with wrapping. Resource rows min-height 60–72px. Buttons 42–44px, mobile targets ~44x44px. Use white space at group boundaries rather than 20px between every row. Keep a clear primary action and contextual secondaries.

## 5. Visual depth — matte paper and academic objects

Create original lightweight SVG assets or use existing approved assets, in navy, powder, mist, white and neutral gray. Draw books with visible spine and pages, layered worksheets, offset document covers, simple outlines, graph/algorithm diagram and soft contact shadows. Borrow the reference's hand-drawn/outlined academic object feeling, not its art or branding. No gradients, shiny surfaces, random blobs, decorative floating code or heavy 3D runtime. Use one well-balanced 130–190px academic illustration in the desktop prep feature and a small useful empty-state illustration. Hide art first on small screens or search. No unnecessary art on professor management pages. Decorative SVG `aria-hidden`; meaningful educational diagrams have text equivalents. Do not substitute art for actual document preview. Avoid external image dependency for core workflows.

Interaction polish: hover/focus surface change, accordion expansion, 120–220ms drawer and tab transition, bookmark confirmation, upload progress, success/error feedback, optional completion progress. Respect reduced motion. No motion that delays opening files or changes layout unexpectedly. No hover-only essential controls.

## 6. Page-by-page composition and feature preservation

### 6.1 Student Modules (primary design)

At 1440 desktop: sidebar | white workspace. Header (course code/name/counts) → labeled search → compact mist-blue preparation panel (~124–156px typical, flexible) → tabs and toolbar → organized course list with optional small contextual right rail. Search is immediately visible and above artwork. Do not create a greeting hero. Prep includes actual Week 14 Graph Algorithms, target date, required count and estimated minutes, navy View preparation action, balanced subject-specific illustration. No duplication of the same two readings in a giant second card: right rail can show compact progress/checklist or recent changes and should complement, not duplicate, featured panel. When search active, hide nonessential prep/rail and use full result width; show matching announcements and resource results as implemented.

Use underline tabs By module / All resources / What's new with data-derived counts where meaningful. Saved and Recently opened remain in library shortcuts or existing equivalent mobile tabs. Single visible `Filters (N)` popover with type, module, required, sort/group controls; clear filters and selected count. Existing search `/` shortcut only when working and outside text entry. Search result count and no-results message. Preserve search across title, filename, tags, module, descriptions and published announcements; keep ranking/grouping behavior. Never reduce features merely to hide clutter.

Module accordion: consistent number tile, title, resource count, current week and correction indicator only when relevant. Keep all 15 modules accessible, Jump to Week 14, Expand all/Collapse all (secondary controls may be grouped under clearly named view options). Start here objective, linked Prep Pack, required/optional grouping. Expanded rows with type icon, title, metadata, current deadline and correction, Open as obvious primary affordance; Download/Save accessible via named icon buttons or secondary menu. Grouped white list and hairline dividers, no individual floating card per resource. All resources supports 120 published files; don't force a grid. Saved/recent and changelog are views of shared records. Changelog dismissal does not remove underlying facts or resources.

### 6.2 Resource Passport and previews

Use roomy detail drawer (desktop ~480–620px, wider reading view for document if present), full screen or sheet on mobile. Title, file/type/size, version, required status, estimate, original filename, module, Why it matters, description, available formats, related announcement, previous/next, Save, Mark complete. Divide into clear sections, not card nesting. Keep correction above **both** download and preview; stale request warning only when applicable. Actual PDF, wider reading view and open in new tab if supported; transcript if available; unsupported preview direct download. Maintain actual open/download request tracking separately. Do not claim downloaded bytes are changed or download completed. Keep file access fast and do not autoplay or preload heavy previews.

### 6.3 Connected Prep Packs and What's new

One cover illustration of layered lecture pages, not a new main page. Title, instructions, prep target distinct from graded deadlines, estimated total, required and optional materials, actual completion count/checklist (voluntary). Direct open resource, stable links and current fact. Changelog grouped by actual publication event, with corrected facts and version notes, resource links, dismiss behavior. No fabricated progress or gamification.

### 6.4 Student Announcements

Academic noticeboard: title, search, unread count, filters (All, Unread, Important, Corrections, Action needed), pinned notice where applicable and chronological feed. Simple white rows or grouped blocks with separator; title, author/date, category and unread status. Long text readable, linked resources/Prep Packs open directly. Mark read/unread distinct from acknowledge. Historical messages untouched; current-value notices visually distinct, always labelled. Deleted/unavailable link shows a useful fallback. Preserve all category/filter behaviors and empty/no-results states. Mobile one column.

### 6.5 Professor Modules

Same shell, more compact; no prep hero. Heading, real counts, Add module (secondary), Upload materials (navy primary), search, tabs, grouped expandable management list. Module rows with count, status, context Add and More actions. Preserve accessible reorder, edit, delete impact warning, draft/published visibility and student preview. Resource actions: edit/move, replace file and version note, correct course info, required/optional, publish/unpublish, delete with linked impact. Do not bury Freshness Layer or Add in hover-only controls. Empty course shows Create first module.

Upload drawer or wide workspace: destination, Browse files + drag/drop, external links, optional existing rule-based suggestions, queue with actual names/sizes, visible per-file progress, ready, failed, retry individual/bulk, exclude/remove. Successful files preserved. Demo simulated failure/progress clearly labeled, actual file blobs retained. Organize optional metadata, draft/publish/publish & announce, optional connected Prep Pack, review, confirmation. No fake network claims. Responsive file rows; pending prevents duplicate operations. Save draft and error recovery remain accessible. Do not hide the simulation control entirely; group it under clearly labeled Demo scenario if visual density is an issue.

### 6.6 Professor Announcements

Same shell, heading, New announcement, search, Published/Drafts/Corrections, compact list with title, category, date, status and audience. Shared composer with editable title/message, category, pin, acknowledgement, linked resources and preview. Audience review explicitly says 200 students with access (demo simulation). Before/during/after and failed publish with draft retention, retry, duplicate prevention and direct student link. Only link eligible published/atomically publishing items. No fabricated email delivery. Preserve draft editing and existing local read/ack behavior; no new analytics.

### 6.7 Freshness Layer — do not dilute flagship

Keep shared normalized facts, stable resource IDs, fact revisions independent of file versions, linked impact counts, template announcement, correction history and atomic commit. Original PDF bytes and historical announcement prose untouched. Correction editor on Week 8 Lab 7: current 30 Nov 2026, new 3 Dec 2026, page-specific note, impact preview derived from real relationships (initial demo 1 resource, 1 module row, 1 prep pack, 2 past announcements; 200 simulated students), editable announcement labelled Drafted from your change, student preview, publish/cancel/failure recovery. Preserve course scope, validation and prevention of partial updates; unrelated Week 14 prep date 29 Nov unchanged. Never hardcode updated values per component. Preserve exact current code semantics for date/time (label IST if present) and actual demo data. No real multi-user claims.

Student errata: pale amber slip with thin amber edge and file-pen icon, explicit Previous and Current labels; current date navy semibold, old value readable even with strikethrough; page note and original-file-unchanged statement. Row variant `Corrected · Due 3 Dec (previously 30 Nov)` when data warrants. Show across module row, search, All resources, saved/recent, prep pack, Passport, changelog, current-value notices and new announcement. History collapsible. Stale download warning only from earlier downloadRequested revision; open does not trigger it. Requesting a new download clears the earlier-request warning but never clears the correction notice or implies the PDF itself has changed. Seeded 20 Nov record explicitly labelled example. Failure/cancel leaves student views unchanged; publication atomic. Mobile correction must appear before preview and download, not below fold as a footnote.

### 6.8 Design rationale

Use same neutral white reading surface and typography, short sections, captions and source links. Preserve existing research, technical notes, trade-offs and AI disclosure. Actual annotated competitor screenshots if available; never fabricate them. Do not add marketing page or decorative charts. Distinguish research evidence from design hypotheses. Existing project feature guide is documentation, not test proof.

## 7. Component system

| Component | Visual/interaction contract |
|---|---|
| Button | Solid navy primary; white secondary with accessible border; text tertiary; loading/disabled/focus; one main action per section |
| Search/input | White, ~44px high, readable label, visible focus, clear affordance, inline field error; no giant outlines |
| Filter popover | White, organized labels, accessible select/checkboxes, applied count, clear/apply, escape/outside behavior, mobile sheet if needed |
| Tabs | Simple selected underline/inset, no oversized segmented pills, correct semantics and keyboard behavior |
| Module accordion | Separated 12px rounded outer cards; white collapsed surface, mist (`#DDEBF7`) expanded header + navy tile, subtle `#F6F9FC` nested body, Start here guidance box (with Professor `Create/Edit preparation pack`), Learning materials grouped automatically by file type inside collapsible `MaterialSection` accordions (closed until clicked; `PDF documents`, `Presentations`, `Documents`, `Spreadsheets & datasets`, `Videos`, `Audio`, `Code`, `Images`, `Links`, `Other files`) with an inline `Group by type` / `Learning order` toggle (`#B3CCE0` 2px hierarchy line), bottom Collapse module action; separate action buttons, no nested interactive controls |
| Resource row | Nested white child cards (`10px` radius) inside expanded modules, crisp separated lines for title (`15–16px` semibold), metadata (`13px`), status/version, aligned Bookmark/Open/Download actions, and inline full-width amber Freshness notice inside the resource boundary |
| Status | Text + icon; use minimal chips only for meaningful states, not every value |
| File type tiles | 32–40px; simple matte icon, consistent stroke, type text; PDF mist/navy, slides pale amber/dark amber, video powder/navy, code pale green/green, lab neutral/navy, reference gray/navy; color is secondary to label |
| Dialog/drawer | White, visible close, accessible name, focus trap/restore, Escape, internal scroll, sticky actions only if they don't obscure focus |
| Progress | Actual state, labels and accessible value; navy/green on pale track; no invented stats |
| SoftDonutChart & HorizontalProgressBar | Matte SVG donut (`#2F3B4B` complete / `#B3CCE0` partial / `#E5E7EB` unstarted) and slim track bars with screen-reader summary, numeric legend, tabular figures, zero 3D/glow/gradient chrome, and honest simulated-cohort labeling where applicable |
| Correction slip | Amber only for semantic correction, labels and history, not decorative badge |
| Toast/feedback | Clear message and status region, persistent error inline, no transient-only critical feedback |
| Empty state | Short explanation, next action, optional small illustration; not a marketing hero |

Keep native accessible controls where sensible; style via existing primitives. Don't replace them with custom divs merely for appearance. Menus have named items, keyboard support, correct focus. Avoid action icons without accessible name; title tooltips supplementary only.

## 8. Responsive design contract

Breakpoints are starting points; adapt to actual available content width and layout stress. All important functionality available at every width; optional artwork and repeated panels can be hidden, not essential controls or data.

| Width | Layout |
|---|---|
| >=1600 | Full sidebar, centered flexible reading area, rail if space, no huge line lengths |
| 1280–1599 | Full sidebar + primary content; rail only if main list >=~580px |
| 1024–1279 | Narrower sidebar or compact labeled navigation; rail moves inline/below; wrap toolbars |
| 768–1023 | Drawer/compact nav, single main content, filter popover, no cramped triple columns |
| 480–767 | Mobile top bar, course & role reachable, single column; bottom nav where appropriate |
| 320–479 | 12–16px content padding, full-width search, compact title/prep, filters sheet, wrapping rows; remove decorative art |

Mobile order: compact header/course context → search → important correction if relevant → compact preparation → tabs/filters → list → optional secondary contextual information. In search mode results immediately after search. Use three short tabs if they fit; otherwise accessible wrapping or local tab-strip scroll with obvious selected item (not whole page overflow). Use bottom navigation Modules/Updates/Clarify/Saved (Student) or Modules/Updates/Clarify/Drafts (Professor), with visible labels, active indication, safe-area padding and enough content bottom clearance. Preserve current course and role switch; no desktop sidebar crammed into phone.

Resource Passport and wide forms become full-screen or full-width sheets. Keep title, correction, actions and close reachable; long filenames wrap. Old/new dates stack on narrow view if needed. Upload rows switch to stacked layout; progress/retry/exclude remains obvious. Professor table becomes responsive stacked rows with all necessary metadata; no tiny horizontally scrolling management interface. PDF embed may fail on phone: accessible Open in new tab and Download fallback. Handle mobile keyboard, focus restoration, dynamic viewport height and safe-area insets. Use `min-width:0`, `minmax(0,1fr)`, `max-width:100%`, responsive gaps, `overflow-wrap:anywhere` only where useful. Never use global overflow-x hidden to mask layout defects. No fixed heights that clip labels. Test browser zoom/reflow and portrait/landscape.

## 9. Accessibility and readability

Target relevant WCAG 2.2 AA; do not claim conformance without comprehensive testing. Semantic headings/landmarks, skip link, meaningful form labels, visible keyboard focus, keyboard access, correct tabs/disclosure semantics, meaningful icon button names, focus management on dialogs, readable errors, accessible status/progress updates, alternatives to drag-and-drop, 44x44px preferred mobile targets, non-color status indicators, reduced motion, no zoom restrictions. Test 200% text resizing and 320 CSS px reflow. Respect high contrast browser overrides. Keep file sizes visible and direct downloads, lazy preview, existing captions/transcripts/alternative formats only; accessible shell does not guarantee accessible source documents. Preserve historical correction notices after changelog dismissal. Do not use white-on-powder text or muted slate on powder navigation.

## 10. Data, states and regression contract

Routes `/modules`, `/announcements`, `/clarifications` and reviewer `/design-rationale`; preserve role/course switch, default CS201 Data Structures & Algorithms, 15 modules, 120 published resources plus 2 drafts, 200 simulated students, Week 14 of 15. CS305 empty. Demo date 28 Nov 2026 if existing. Default Lab 7 deadline 30 Nov 2026, Week 8; corrected 3 Dec only after action. Independent Week 14 prep 29 Nov. Derive actual counts from state (not hard-coded UI). Preserve `scholera_courseflow_v1`, `scholera_courseflow_files` where those are the actual existing keys/databases; never clear user storage or blobs for visual changes. Use isolated test browser contexts for reset tests; in-memory fallback cannot persist across refresh, disclose honestly.

Required design states: both role views, populated course, empty course for both roles, create/edit module, no results, empty module/saved/recent/announcements, upload queue mid-progress, failed, ready, partial batch, retry/exclude, draft hidden, publication before/during/after and failed, correction preview/cancel/pending/success/failure/history, updated version, prior-copy warning, unsupported preview, unavailable file, long filenames, post-refresh and phone-width reading. All visible primary actions functional.

## 11. Visual and functional acceptance criteria

- [ ] All four requested brand colors used intentionally; no old royal blue/terracotta/forest green branding remains; semantic green allowed. Main workspace white with powder navigation, restrained navy action accents, gray canvas and mist prep surfaces.
- [ ] Manrope actually loaded or documented fallback; consistent rem typography; no tiny metadata or all-bold screen; long names readable.
- [ ] White space purposeful; grouped lists instead of repetitive heavy cards; no excessive borders, duplicate metadata or oversized banners. Multiple module rows visible in desktop default state; search visible immediately on mobile.
- [ ] Custom matte layered academic graphic adds depth, doesn't delay or obscure resource access; no prohibited visual effects.
- [ ] All four main views and supporting states inspected in actual browser, not source only; no unexplained layout shift, clipping, global overflow, overlapping sticky elements, inaccessible dropdown or dead actions.
- [ ] At least 320, 360, 390, 768, 1024, 1280, 1440, 1920 CSS px checked; prioritize 390x844, 320x568, 1366x768 and 1440x900; portrait, landscape, short heights, zoom/text resize, OS dark preference and reduced motion. Record actual tests, don't claim all if not run.
- [ ] Both roles, course switch, search/filter/group/sort, actual PDF access and download, saved/recent, prep completion, changelog dismissal, read/unread/acknowledgement all preserved.
- [ ] Professor create/reorder/edit/delete, draft isolation, upload real files with failure/retry/exclude, external link, metadata, move/replace/version, publish and linked announcement all preserved.
- [ ] Freshness correction updates every linked view, keeps unrelated fact untouched, preserves original bytes/prose and correction notice; cancel/failure/duplicate tests show no partial commit; refresh retains changes.
- [ ] Build, existing automated tests, lint and browser checks run if available. Record commands/results and any limitations. No fabricated screenshots, metrics or claims.
- [ ] Actual annotated Canvas/Moodle/Blackboard screenshots and final deployed link remain submission tasks if not already verified. Do not let a UI reskin invent research or deploy without user authorization.

## 12. Execution authority and definition of done

Use `ANTIGRAVITY_UI_LOOP_PROMPT.md` for the continuous refinement task. Inspect baseline → tokens/shell → student views → professor views and shared overlays → responsive layouts → accessibility/regression → final screenshot review. Work autonomously across these phases while tools permit, with repair loops and measured gates; no automatic stop just because a phase is complete. If blocked by permissions, missing browser access, tool limits or unresolved test failures, document actual blocker and reproduction. Do not claim unverified completion. Do not perform unrelated features, production deploy or destructive reset. Keep `UI_REFINEMENT_STATUS.md` updated with before/after evidence, changes, tests and open issues. Old specs need not be rewritten; note visual authority in them if useful. User can resume the next run from recorded state.
