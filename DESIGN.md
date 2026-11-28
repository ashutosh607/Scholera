# DESIGN.md — Scholera CourseFlow

**Design direction:** Creative Academia / The Digital Study Studio  
**Status:** Selected visual direction for the internship prototype  
**Product principle:** Publish once. Find instantly. Stay correct.  
**Design principle:** A space to learn, not just to manage.

## 0. Instructions for Astra / coding agents

Read this document before designing or changing any UI. Also read `Scholera_CourseFlow_Master_Blueprint_v2_Freshness.md` for the full product specification, feature priorities, data model and workflows. This file supersedes the older green Modern Campus palette and typography in section 15 of that blueprint; it does not replace the product requirements. The original Scholera assignment takes precedence over both files.

- Implement one consistent design system, not four unrelated dashboard templates.
- Inspect the existing repository and reuse its working components, routes, data and state management. Do not destroy functionality to improve styling.
- Centralize colors, typography, spacing, shadows and motion as design tokens; avoid scattered hard-coded styles.
- Build usable interfaces, not just static mockups. Every visible action must work or be explicitly unavailable with a reason. Avoid invented metrics, fictitious previews and fake notifications.
- Use the shared course/resource/fact IDs from the blueprint. Never hard-code a corrected date separately in different views.
- Prioritize the required flows and Freshness Layer over optional decorations or secondary engagement features. Do not introduce new main pages or dependencies merely for appearance.
- Where this file contains illustrative data or layout examples, derive actual UI from application state. The selected palette is our proposed design, not verified Scholera brand guidelines. Use provided official brand assets if available; do not invent an official logo.

## 1. Visual identity and references

Creative Academia combines the warm paper, burnt terracotta, muted teal and ochre of contemporary university libraries, academic journals, editorial stationery and illustrated book covers. It should feel like a premium digital study studio: expressive, modern, warm, practical and intellectually engaging. Students should not feel they are using a bureaucratic portal; professors should not feel they are using a toy.

Borrow principles rather than copy screens:

| Reference | What to adopt |
|---|---|
| Editorial academic publications | Selective serif headings, meaningful whitespace, clear hierarchy |
| Linear | Precision, compact lists, keyboard-friendly controls and purposeful motion |
| Notion | Personal study workspace, warm surfaces, contextual illustrations |
| Google Drive | Fast resource discovery, file-type recognition and document preview |
| Canvas / Moodle | Structured modules and direct contextual upload |
| Blackboard | Clear publication feedback |
| Khan Academy | Meaningful voluntary learning progress, not competitive gamification |
| University noticeboards | Chronological updates, visible corrections and recognizable notices |

## 2. Hard constraints — non-negotiable

The internship brief requires light theme only and a product that does not look like an AI demo. Professors project it in class and students use it in daylight.

**Never use:** dark mode, dark-mode toggle, neon, gradients (including purple-to-blue), glassmorphism, frosted translucent cards, backdrop blur, glowing borders, sparkle/wand icons, AI-powered badges, floating chatbot, particle effects, glossy 3D objects, animated mascots, parallax, scroll hijacking, oversized promotional banners, meaningless charts, decorative dashboard metrics, excessive pill containers or a grid of giant cards for 120 files.

Use solid matte colors, subtle borders, selective illustration, clean type, compact resource lists, and short functional transitions. Do not add an AI identity or label to the template-based correction draft. Force the application color scheme to light even when the OS is dark. Do not disable browser accessibility overrides.

## 3. Color system

| CSS token | Hex | Role |
|---|---|---|
| `--primary` | `#A5482D` | Burnt Terracotta: primary actions, active navigation, links |
| `--primary-hover` | `#8D3B25` | Hover / pressed primary action |
| `--on-primary` | `#FFFFFF` | Text on primary buttons |
| `--canvas` | `#FAF7F0` | Warm Paper: application background |
| `--surface` | `#FFFFFF` | Resource lists, forms, announcement content |
| `--sidebar` | `#F4EFE6` | Warm navigation surface |
| `--surface-muted` | `#F2EDE5` | Neutral secondary panels |
| `--selected` | `#F3E0D4` | Soft Clay: selected rows and student preparation surface |
| `--teal` | `#355E58` | Deep Teal: secondary learning actions, progress, current value |
| `--sage` | `#DCE8E2` | Teal-related soft background |
| `--ochre` | `#D9B66F` | Ochre Gold: illustration and decorative accents only |
| `--ink` | `#302C28` | Espresso Ink: primary text |
| `--muted` | `#6D655D` | Metadata and secondary text |
| `--border` | `#E3DCD2` | Decorative separators |
| `--border-control` | `#8D8073` | Input and essential control boundaries |
| `--focus` | `#355E58` | Visible keyboard focus |
| `--correction` | `#87591B` | Academic correction text / icons |
| `--correction-bg` | `#FFF2D9` | Pale amber correction slip |
| `--correction-border` | `#E2C68C` | Decorative correction edge |
| `--error` | `#B42318` | Failure and destructive actions |
| `--error-bg` | `#FCE8E5` | Error surface |
| `--success` | `#355E58` | Success feedback with explicit label/icon |
| `--slate-soft` | `#E2E8F0` | Video/resource accent |

Suggested color balance: 55% warm paper, 25% white, 10% terracotta, 6% teal and 4% accents. This is visual guidance, not a quota. Professor views use more white and less expressive color. Amber is reserved for changed/corrected information; red means failure or destructive action, not an ordinary correction. Never communicate status with color alone.

### Verified contrast pairs

Computed using WCAG relative luminance; these specific text/background pairs meet 4.5:1 for normal text. This is not a full accessibility audit.

| Foreground / background | Ratio |
|---|---:|
| Terracotta / white | 5.89:1 |
| Terracotta / warm paper | 5.51:1 |
| White / deep teal | 7.26:1 |
| Espresso ink / warm paper | 12.94:1 |
| Muted ink / warm paper | 5.35:1 |
| Amber / pale amber | 5.45:1 |
| Terracotta / soft clay | 4.61:1 |
| Deep teal / soft sage | 5.77:1 |

Do not reduce text opacity on these backgrounds. Light decorative borders are not sufficient where a control boundary is necessary; use the stronger control border and test 3:1 non-text contrast where required.

## 4. Typography

| Family | Use |
|---|---|
| Source Serif 4 | Course name, page titles and selected editorial headings / Prep Pack titles |
| Inter | Interface, navigation, resource names, forms, announcements, buttons and body copy |
| IBM Plex Mono (optional) | Course codes and small technical identifiers only |

Use font fallbacks, preferably self-hosted/subset fonts if available; never block access if fonts fail to load. The serif should be selective, not used for dense tables or form controls. Prefer sentence case; uppercase only for short section eyebrows.

| Style | Desktop size / line height | Weight |
|---|---|---|
| Course title | 32–34px / 1.2 | 500–600 serif |
| Page title | 28–32px / 1.25 | 500–600 serif |
| Panel heading | 20–22px / 1.35 | 600 |
| Section heading | 17–18px / 1.4 | 600 |
| Resource title | 15–16px / 1.45 | 500–600 |
| Body / controls | 15–16px / 1.5 | 400–500 |
| Metadata | 13–14px / 1.45 | 400 |
| Eyebrow / code | 12px / 1.4 | 500–600 |

Mobile headings can reduce to 26–28px. Keep input text at least 16px on phones. Allow wrapping of long titles, filenames and translations; no essential information only in a tooltip or truncation.

## 5. Spacing, layout and depth

- Spacing scale: 4, 8, 12, 16, 20, 24, 32, 40, 48px. Use 16–24px gaps for meaningful groups and 8–12px within rows.
- Desktop sidebar: about 224–240px, warm neutral surface, visible active nav state. Main content grows fluidly; typical padding 24–32px.
- Student optional right rail: about 260–300px, only where room permits; contains preparation and recent changes. Keep the search and resource list prominent.
- Module headers: approximately 52–64px minimum, resource rows 56–72px minimum; let height grow with wrapped content. Use dividers and group borders instead of nested cards.
- Controls: 40–44px high on desktop; aim for 44×44 CSS px touch targets on mobile, including icon actions.
- Radius: 4px small controls and file tiles, 6–8px panels and inputs, up to 12px featured student panels. Round avatars only; avoid pills for every label.
- Elevation: flat list surfaces, a subtle matte shadow for popovers/drawers and occasional raised prep cover. No glow or blur glass effects. Example overlay shadow: `0 8px 24px rgba(48,44,40,.12)`.
- Responsive guidance: wide screens (1200px+) can use sidebar + content + optional rail; medium screens collapse the rail below the main list and compact navigation; small screens (under 768px) use a single column and mobile nav. Adapt breakpoints to real content, not fixed mockup positions.

### Starter CSS tokens

Use these as a foundation; map to existing Tailwind/theme tokens instead of maintaining two parallel systems.

```css
:root {
  color-scheme: light;
  --primary: #A5482D;
  --primary-hover: #8D3B25;
  --on-primary: #FFFFFF;
  --canvas: #FAF7F0;
  --surface: #FFFFFF;
  --sidebar: #F4EFE6;
  --surface-muted: #F2EDE5;
  --selected: #F3E0D4;
  --teal: #355E58;
  --sage: #DCE8E2;
  --ochre: #D9B66F;
  --ink: #302C28;
  --muted: #6D655D;
  --border: #E3DCD2;
  --border-control: #8D8073;
  --focus: #355E58;
  --correction: #87591B;
  --correction-bg: #FFF2D9;
  --correction-border: #E2C68C;
  --error: #B42318;
  --error-bg: #FCE8E5;
  --success: #355E58;
  --slate-soft: #E2E8F0;
  --font-ui: 'Inter', system-ui, sans-serif;
  --font-editorial: 'Source Serif 4', Georgia, serif;
  --font-code: 'IBM Plex Mono', monospace;
  --radius-sm: 4px;
  --radius-md: 8px;
  --radius-feature: 12px;
  --duration-fast: 120ms;
  --duration-normal: 200ms;
  --duration-panel: 250ms;
  --shadow-overlay: 0 8px 24px rgba(48,44,40,.12);
}
body { margin: 0; font-family: var(--font-ui); color: var(--ink); background: var(--canvas); }
:focus-visible { outline: 2px solid var(--focus); outline-offset: 3px; }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: .01ms !important;
    transition-duration: .01ms !important;
    scroll-behavior: auto !important;
  }
}
```

## 6. Shared application shell and navigation

Only two core application routes: `/modules` and `/announcements`. Both have Student and Professor role views. `/design-rationale` is a supporting reviewer page, not a third LMS workflow. Redirect `/` to Modules. Use tabs/filters/drawers for all resources, saved, recently opened, What's new, drafts, previews and Prep Packs. Do not build unrelated LMS pages.

Shared shell: course selector, course name/code, Modules, Announcements, relevant role-specific quick links, clearly labelled demo role switch. Selected nav: soft clay background, terracotta text and a small leading indicator. On desktop, sidebar should not overwhelm the work area. On mobile use header + concise bottom navigation (Modules, Announcements, Saved for students), and a reachable course/role selector. Preserve course context and relevant navigation state when switching views. Drafts must never leak into student view.

Two demo courses: CS201 Data Structures & Algorithms (15 modules / 120 materials / 200 simulated students) and CS305 Computer Networks (empty). Display actual counts from state; student counts reflect visible materials only. Audience and analytics are clearly demo data, not real delivery.

## 7. Four core interfaces

### 7.1 Student Modules — the primary design

```text
+----------------+----------------------------------------------------------+
| Scholera       | My courses / CS201 / Modules        [Student view]       |
| Course switch  | Data Structures & Algorithms                             |
|                | Prof. Sharma · Semester IV · 15 modules · 120 materials |
| Modules        | [ Search readings, topics, labs...                    / ]|
| Announcements  |                                                          |
|                | PREPARE FOR NEXT CLASS         [small academic artwork]   |
| YOUR LIBRARY   | Understanding AVL Trees                                  |
| Saved          | 2 required readings · 25 min  [View preparation]         |
| Recently opened|                                                          |
|                | By module | All resources | What's new                  |
|                | +--------------------------+---------------------------+ |
|                | | Module list / filters    | Your preparation          | |
|                | | 06 Searching Algorithms  | 1 of 2 · progress         | |
|                | | 07 Sorting Algorithms    |---------------------------| |
|                | | 08 AVL Trees (expanded)  | Since your last visit     | |
|                | | Lab 7 · PDF · Corrected  | 2 new materials           | |
|                | | Current deadline: 3 Dec  | 1 deadline correction     | |
|                | +--------------------------+---------------------------+ |
+----------------+----------------------------------------------------------+
```

- Search stays above the preparation panel and module list so a student in a hurry can immediately type `Lab 7`. When searching, collapse nonessential hero/rail content if it distracts from results.
- Prep Pack feature panel: soft clay, editorial title, small isometric books/document illustration, one terracotta action, time estimate if supplied. No giant marketing banner. Can be omitted if no upcoming pack.
- Tabs: By module (default), All resources, What's new. Saved and Recently opened are filtered views of the same records. Search by title, topic, original filename, module, description and linked announcements as implemented in the master blueprint.
- Compact collapsible module list with number, title, resource count and relevant correction status. Use neutral number tiles; teal/ochre/clay accents may distinguish meaningful learning context, not random colors for all 15 modules. Provide expand/collapse, module filter and file-type filters. Do not hide most modules behind an unexplained carousel.
- Expanded module: optional Start Here learning objective, required/optional grouping or recommended sequence, resource rows with icon, title, size/type, correction/status and direct Open/Download. Support bookmarking and keyboard alternatives.
- Optional rail: actual preparation progress (explicitly self-marked) and grouped recent changes. Move below primary content on narrow screens. Do not duplicate the same information in multiple huge cards.
- Resource Passport: drawer or full-width mobile detail, title, original filename, module, file type/size, required/optional, current fact, version, note, related announcement/resources, accessible formats when present, preview/download and optional completion. PDF preview loads on demand; unsupported format offers download. A simpler reading view can hide nonessential navigation.

### 7.2 Student Announcements — the campus noticeboard

Use one readable feed or list/detail arrangement, with white paper surfaces and thin separators. Search, All / Unread / Important / Corrections filters, pinned important item, date and author. Display only relevant extra fields for category (deadline change, cancellation, schedule, material, exam, general). Link directly to resources and Prep Packs. Read/unread and explicit acknowledgement are different actions; never claim opening equals learning.

Correction announcements show previous date → current date with labels, amber correction context, linked document and current-value notice when appropriate. Older announcements preserve the original wording; render current facts in a separate notice. Ordinary updates are quiet, not a series of brightly colored cards.

### 7.3 Professor Modules — the academic publishing studio

Same shell, palette and type system; higher density and no student hero. Page title, counts, Add module (secondary) and Upload materials (primary), search, All modules / All resources / Drafts tabs. Module header has status, resource count, contextual Add material and overflow actions. Show edit/reorder/move/publish/unpublish/delete, with alternatives to dragging. Destructive changes explain impact on links.

Create/edit module in a focused form: required title, optional description/objective, suggested sequence and visibility. Empty course has a clear Create first module button and small optional academic illustration. Upload workspace shows destination, Browse files and drag/drop, individual file name/size, progress, ready/failed status, retry/remove/exclude and metadata as appropriate. No full-page wizard for a single quick upload. Preserve successful files and drafts when others fail.

Publication choices: materials only, draft, publish and announce with optional Prep Pack. Review actual resources and visibility before confirming. Replace file and Correct course information are distinct resource actions. File replacement changes document version; a fact correction need not change the file.

### 7.4 Professor Announcements — professional communication

Page heading, New announcement button, Published / Drafts / Corrections, compact list with title, type, publication status, date and audience. Reuse the composer for standalone announcement and publish-from-Modules. Required title/message, optional category, priority/pin, linked published resources, audience and acknowledgement. Show preview and clear confirmation before publication, pending state with duplicate-submit prevention, and success or recoverable failure after publication.

Show `200 students with access` for the demo course, not `200 delivered` unless actual delivery exists. Detailed cohort analytics are postponed. If basic demo readership is displayed, label simulated counts and distinguish local real interactions.

## 8. Flagship interaction — Freshness Layer

The correction aesthetic is inspired by academic errata slips and official notices attached to documents. It must be immediately recognizable without looking alarming or decorative. Amber background, small file-pen/info icon, precise wording, labeled old/current values. Current value has stronger emphasis (deep teal). Keep source PDF and historical text unchanged.

### Professor correction editor

```text
Correct course information                 Lab 7 / Week 8
Course fact: Submission deadline
Previous: 30 Nov 2026       New: [3 Dec 2026]
Correction note: [Page 2: follow the revised deadline.]
Reason (optional): [Additional time for the lab.]

Impact preview — based on actual linked records
  1 resource · 1 module row · 1 Prep Pack · 2 old announcements
  Current facts also appear in search, saved and preview
  Audience: 200 enrolled demo students

Drafted from your change
Lab 7 deadline extended · 30 Nov → 3 Dec
[Editable explanation]      [Preview as student]
[Cancel]                 [Publish correction and announcement]
```

Use existing fact IDs and calculate impact from actual relationships; counts above are illustrative seeded values, not constants. Preview/edit is not publication. Cancel changes nothing. Validate dates and changed value, preserve draft on failure, update fact/event/announcement together and prevent duplicate publication. Use template-based wording; do not call it AI. Deadline is the fully implemented MVP fact; room/class time are extensible, not mandatory additional flows.

### Student correction slip

```text
Professor's correction                   Published by Prof. Sharma
Previous deadline: 30 Nov 2026            Current deadline: 3 Dec 2026
Page 2 of the original handout contains the previous deadline.
Please follow the current date above.
One correction since your previous recorded download. [History]
---------------------------------------------------------------
Original PDF preview (unchanged)
```

Show stale-copy warning only if there is a relevant recorded access/download request before the change; distinguish those actions. No claim of remotely updating offline copies. Keep the correction visible above document preview and before download, even after the changelog is dismissed. On rows/search results use compact `Corrected · Due 3 Dec (was 30 Nov)`; labels rather than color/strikethrough alone. Prep Packs, saved/recent, search, module rows, announcement notices and What's new resolve the same linked fact. Never overwrite unrelated facts such as a separate preparation deadline. Group a correction into one event rather than generating redundant alerts.

## 9. Student engagement, illustrations and file identity

The product should be engaging through orientation, continuity and visible progress — not screen time or forced gamification.

- Custom lightweight SVG illustrations: matte geometric/isometric books, layered lecture documents, folders, academic notes, binary tree/subject diagrams. Warm clay, muted teal, paper and ochre with restrained solid shadow shapes. Use in one preparation panel, Prep Pack cover and selected empty states; hide decorative artwork from assistive technology. Avoid stock AI-style 3D characters, glossy materials and random shapes. No heavy 3D library.
- Prep Packs look like curated academic reading collections: small layered-paper illustration, title, instructions, required/optional readings, optional total estimated time, direct resource actions, optional voluntary checklist. Show completion derived from actual checked required tasks; no fake mastery score. Professors need not create a pack for each file.
- Continue reading: show last opened resource and meaningful context. Page number/progress only when actually tracked.
- Optional semester tracker: 15 labeled module markers, current module and actual reviewed status if tracked. Each marker is a real navigation action, accessible by keyboard; no purely decorative slider or duplicate full roadmap. Defer if it delays core workflows.
- No coins, compulsory streaks, leaderboards, confetti or guilt-based engagement. No autoplay videos or illustrations.

| Resource | Icon (Lucide) | Tile background | Foreground |
|---|---|---|---|
| PDF | FileText | `#F3E0D4` | `#A5482D` |
| Slides | Presentation | `#F4E8CD` | `#79591C` |
| Video | Video | `#E2E8F0` | `#415875` |
| Code | CodeXml | `#DCE8E2` | `#355E58` |
| Lab | FlaskConical | `#E8DFD2` | `#70563D` |
| Reference | Link | `#E6E2DD` | `#5B554F` |

Use 32–40px tiles in dense rows, larger in detail/empty illustrations. Always include a textual file type, because the same color can be ambiguous. Use consistent 18–20px functional icons, stroke width about 1.75–2; accessible names for icon-only controls.

## 10. Reusable component contract

| Component | Visual/interaction requirements |
|---|---|
| Button | Solid terracotta primary; outlined neutral secondary; quiet text tertiary; visible focus and disabled/pending state |
| SearchField | White, strong boundary, icon + label, clear button, actual results and empty state; `/` shortcut optional (never intercept text editing) |
| Tabs | Underline/selected state, text labels, accessible semantics and keyboard operation |
| ModuleAccordion | Compact row, real expansion, count/status, aria-expanded, no nested conflicting buttons |
| ResourceRow | File tile, readable title, context, current fact and meaningful actions; wrap on mobile |
| ResourcePassport | Semantic detail panel, correction before file, on-demand preview, open/download |
| PrepPack | Curated content with linked resources; optional illustration and actual checklist |
| FreshnessNotice | One reusable variant system: row / full slip / historical notice; data-derived |
| ImpactPreview | Calculated linked entities, audience and affected surfaces; no invented counts |
| AnnouncementItem | Title, date, author, category, unread state and contextual links |
| UploadQueue | Accessible per-file progress, retry, ready, failure, remove/exclude, preserved successful uploads |
| Dialog / Drawer | White surface, clear title, focus management, Escape and visible close, mobile full width when needed |
| EmptyState | Short explanation + relevant action; optional small illustration |
| Status / Toast | Text and icon, inline errors retained, aria-live confirmation, no dependence on transient toast |

## 11. Motion — alive but restrained

| Interaction | Direction |
|---|---|
| Hover / press | 120ms solid color transition; optional tiny press feedback without shifting layout |
| Accordion | 150–200ms smooth reveal; content immediately accessible |
| Drawer | 200–250ms gentle slide/fade; focus enters correctly |
| Tabs | 120–180ms active underline |
| Bookmark | Small icon transition and confirmation |
| Preparation checklist | 150–200ms progress bar update |
| Search | Stable layout, no unnecessary delay or distracting fade on every keystroke |
| Upload | Real or explicitly simulated status/progress; never falsely claim a transfer succeeded |
| Publish / correction | Clear pending state and success; optional brief amber highlight, no flashing |

Respect `prefers-reduced-motion`, retain all functional feedback without animation. Avoid looping decorative movement. Use CSS transitions first; do not add an animation library solely for these effects.

## 12. Mobile and accessibility

Required phone-width design: Student Modules because the brief asks for a student finding a single file before class. All role interfaces should still be responsive. Test at 320, 375/390, 768, 1024 and 1440 CSS px (representative sizes, not device lock-in).

Mobile order: course header → search → urgent correction / upcoming preparation (compact, no obstruction) → tabs and filters → module/resource list. Keep primary actions within reach. Bottom nav must not obscure content or focused controls; respect safe areas and keyboard. Search mode should prioritize results, not the hero. Resource details and upload forms become single-column/full-width. Do not require horizontal scrolling, hover or pinch zoom to read core content. Avoid multiple stacked sticky panels taking all screen space.

Target relevant WCAG 2.2 AA criteria ([standard](https://www.w3.org/TR/WCAG22/)); aim for 44×44 CSS px tap targets (preferred target, not the universal AA minimum). Use semantic headings and landmarks, skip link, labeled inputs, keyboard navigation, visible focus, accessible disclosure/dialog semantics, status/progress announcements, descriptive links and error messages associated with fields. Test 200% text resize and reflow at 320 CSS px. All drag/drop operations need accessible Browse/Move/Up/Down alternatives. Do not use color alone; include old/current labels in correction notices. Offer file size and direct download before loading media; expose captions/transcripts/alternative formats only when provided. An accessible shell does not guarantee an accessible uploaded PDF. Do not claim WCAG compliance before testing.

## 13. Required states and quality gates

The design must include the brief's empty course, populated 15-module/120-material course, mid-upload, failed upload, before/during/after announcement publication to a simulated 200-student audience, both roles and at least one phone-width screen.

Also design: no search results, empty saved list, empty module, draft hidden from students, uploaded-but-unpublished, failed/partial batch, unsupported preview, corrected fact, stale prior copy, file replacement, removed/unavailable link, unread announcement, composer validation, publication failure with preserved draft, post-refresh state. Use reusable variants, not 20 standalone pages.

### Before calling the design complete

- [ ] Light theme even with dark OS; no prohibited visual motifs or generic AI dashboard decorations.
- [ ] Creative Academia palette and typography used consistently in all four core views; no leftover Modern Campus green theme.
- [ ] Search is above decorative content; a student can find and open Lab 7 without guessing a module.
- [ ] Large course remains compact; full module list and all resources are genuinely accessible.
- [ ] Professor creates a module, uploads files, retries a failure and publishes with a clear audience review.
- [ ] Freshness Layer changes one shared fact and all linked student views agree after refresh; original PDF/history remain unchanged.
- [ ] Correction visible above preview, with old/current labels; prior-copy warning is grounded in recorded activity.
- [ ] Prep Packs and direct resource links operate on the same data, not copies.
- [ ] Keyboard focus, labels, contrast, reduced motion and responsive reflow tested; 320px works.
- [ ] All main actions functional; data and real uploaded files persist as specified in the blueprint.
- [ ] Empty and error states are helpful, not decorative; no fake success, fake metrics or notification delivery claims.
- [ ] Student and professor layouts share components; professor has no unnecessary hero.
- [ ] Annotated Canvas/Moodle/Blackboard research, design rationale and deployment provided per assignment.

## 14. Implementation order and scope

1. Establish tokens, fonts, shared shell, navigation, role and course switching.
2. Build Student Modules and reusable resource components with real sample data and phone-width layout.
3. Build Professor Modules and upload recovery/drafts/publishing.
4. Build both Announcements views and shared composer with publication states.
5. Implement Freshness Layer as the single flagship: normalized facts, impact preview, correction slip, generated draft and persistent synchronized views.
6. Connect lightweight Prep Packs, personal changelog and resource metadata. Add saved/recent if feasible.
7. Add selective custom SVGs, file tiles and restrained motion; optional completion/semester navigation only after core flows work.
8. Test accessibility, persistence and actual workflows; prepare research and deploy.

Cut or defer detailed cohort analytics, smart upload suggestions, full semester-aware ranking, ZIP bundles, document conversion, full AI features and unrelated LMS screens. Do not sacrifice assignment requirements for visual extras. Local persistence and role switching are prototype capabilities, not proof of production concurrency or actual delivery to 300 students. In production the shared fact approach needs server authorization, transaction handling and notification delivery.

## 15. Design rationale to communicate in the interview

The warm editorial design gives students a recognizable study space while keeping dense professor workflows efficient. Color has consistent meaning: terracotta for actions, teal for learning progress/current information and amber for corrections. Illustrated preparation collections provide visual personality without cluttering the 120-resource list. The first priority is always finding and using course material. Freshness Layer connects the professor's correction to the student's actual point of access, rather than making a decorative AI feature. Historical documents remain intact and the interface honestly identifies current information.

This file is a proposed implementation specification derived from the selected Creative Academia concept, our previous CourseFlow blueprint and the assignment. New control-border/hover tokens, concrete responsive breakpoints and component contracts are implementation defaults chosen for consistency. Validate them in the actual application; do not treat mockup examples or suggested usability targets as achieved test results.
