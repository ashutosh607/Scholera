# Scholera — Complete Website Blueprint

## CourseFlow: A connected learning experience for students and professors

**Revision 2 — Freshness Layer as the flagship innovation.** The original two-page scope and supporting features are retained; the priority and implementation plan below supersede the earlier plan.

**Product principle:** Professors publish once. Students find instantly, understand what matters and always access the latest material.

CourseFlow is a proposed working name for this internship redesign, not an existing Scholera product. The goal is not to build another generic LMS dashboard, but to improve how learning materials are distributed, discovered, accessed and communicated throughout a university semester.

This document consolidates the complete product blueprint from our discussions. Interactive concepts and visual wireframes have been converted into portable Markdown specifications, Mermaid diagrams and checklists so the document can be used in a repository or as a development brief.

## Contents

1. [Fit within Scholera](#1-how-our-website-fits-into-scholera)
2. [Competitor research](#2-what-we-are-taking-from-other-platforms)
3. [Website architecture](#3-complete-website-architecture)
4. [Feature system](#4-our-complete-feature-system)
5. [Student Modules](#5-student-experience--complete-modules-page)
6. [Resource Passport](#6-resource-passport--every-file-should-have-context)
7. [Connected Prep Packs](#7-connected-prep-packs--a-supporting-connected-workflow)
8. [Personal course changelog](#8-personal-course-changelog--whats-new)
9. [Professor Modules](#9-professor-experience--complete-modules-page)
10. [Upload workspace](#10-professor-upload-workspace--complete-workflow)
11. [Student Announcements](#11-student-experience--complete-announcements-page)
12. [Professor Announcements](#12-professor-experience--complete-announcements-page)
13. [Mobile experience](#13-complete-student-mobile-experience)
14. [Accessibility](#14-accessibility--across-the-entire-website)
15. [Visual design system](#15-complete-website-visual-design-system)
16. [Required states](#16-every-state-our-website-must-support)
17. [End-to-end flow](#17-how-the-complete-website-flows-together)
18. [Technical implementation](#18-technical-implementation)
19. [Demonstration data](#19-realistic-demonstration-data)
20. [Scale](#20-designing-for-300-students)
21. [Priorities](#21-feature-priorities--what-we-build-first)
22. [Implementation plan](#22-complete-implementation-plan)
23. [Testing](#23-how-we-test-the-website-before-submission)
24. [Submission](#24-what-we-will-submit-to-scholera)
25. [Master checklist](#25-master-project-checklist)
26. [Product identity](#26-our-final-product-identity)
27. [Freshness Layer — flagship specification](#27-freshness-layer--flagship-specification)

---

## 1. How our website fits into Scholera

[Scholera's official website](https://www.scholera-inc.com/) advertises course roadmaps, Athena AI tutoring, live classrooms, assessments, learning analytics and role-specific dashboards. Its philosophy is one course, one shared context, and connected learning experiences. Its Live Classroom also advertises after-class study packs, so our proposed Prep Packs should focus specifically on **professor-controlled, pre-class preparation and resource publication**, rather than duplicate after-class functionality.

We focus on two sections:

| Section | Purpose |
|---|---|
| Modules | Organize, discover and access learning resources. |
| Announcements | Communicate updates, corrections and required student actions. |

Both sections share the same data. The prototype is designed to fit inside Scholera's existing application, not replace its entire platform.

**Research limitation:** Scholera's authenticated application has not been fully inspected. Publicly advertised features are not proof of every implemented workflow. Treat our ideas as proposed improvements, not confirmed missing features.

## 2. What we are taking from other platforms

| Platform | Best idea to borrow | Our implementation |
|---|---|---|
| Canvas | Structured, collapsible modules | Compact semester navigation |
| Moodle | Contextual file uploads | Upload directly into modules |
| Blackboard Ultra | Announcement readership | Publication feedback |
| Google Classroom | Simple material posting | Reduced professor workload |
| Google Drive | Search and file filters | Searchable resource library |
| Dropbox | Version history | Corrected and updated readings |
| Slack | Catch-up experience | Changes since last visit |
| GitHub | Files and release notes together | Connected material publishing |
| D2L Brightspace | Content update notifications | Meaningful resource corrections |
| Anthology Ally | Alternative accessible formats | Inclusive resource access |
| Piazza | Avoiding repetitive questions | Clear resource context and instructions |
| Scholera | Shared learning context | Connect Modules and Announcements |

These patterns are established individually. The distinctive contribution is how we combine them into a coherent academic workflow, not copying their interfaces or claiming that any individual feature is unprecedented.

### Research deliverable for the assignment

Prepare 1–2 pages or a few slides with actual annotated screenshots of Canvas, Moodle and Blackboard. For each, identify one thing to borrow, why it helps a specific task, and explain one pattern common to the three that we deliberately avoid: separating resource distribution from communication when they can be performed together. This is an observation about documented conventional workflows, not a claim that the platforms cannot support equivalent behavior through configuration or integrations.

### Reference links from earlier research

- [Scholera](https://www.scholera-inc.com/) and [Scholera features](https://www.scholera-inc.com/features)
- [Canvas Modules documentation](https://community.instructure.com/en/instructure/kb/articles/660888-how-do-i-use-the-modules-index-page)
- [Moodle course homepage](https://docs.moodle.org/503/en/Course_homepage)
- [Blackboard Announcements](https://help.anthology.com/instructor/en/interact-with-students/announcements.html)
- [Google Drive search](https://support.google.com/drive/answer/2375114?hl=en)
- [Google Drive versions](https://support.google.com/drive/answer/2409045)
- [GitHub Releases](https://docs.github.com/en/repositories/releasing-projects-on-github/managing-releases-in-a-repository)
- [Brightspace content updates](https://community.d2l.com/brightspace/kb/articles/3662-notify-users-about-updated-course-content)
- [Anthology Ally alternative formats](https://help.anthology.com/ally-lms/en/students/alternative-formats.html)
- [EDUCAUSE: online access to materials and resources](https://www.educause.edu/ecar/research-publications/ecar-study-of-the-technology-needs-of-students-with-disabilities/2020/online-access-to-materials-and-resources)
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/)
- [CAST Universal Design for Learning](https://udlguidelines.cast.org/)
- [Nielsen Norman Group usability heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/)

These links are carried forward from the research discussion; the conversion does not independently reverify them or supply the required competitor screenshots.

## 3. Complete website architecture

One website, two role-based experiences, two main pages.

```mermaid
flowchart TD
    A[Scholera CourseFlow prototype] --> S[Student workspace]
    A --> P[Professor workspace]
    S --> SM[Modules]
    S --> SA[Announcements]
    P --> PM[Modules]
    P --> PA[Announcements]
    SM --> SD[Search, library, changes, saved and recent]
    SM --> SR[Resource preview and class preparation]
    SA --> SU[Read, access resources, acknowledge]
    PM --> PC[Create and organize modules]
    PM --> PU[Upload, review, publish, replace]
    PM --> PP[Class preparation]
    PA --> PE[Compose, publish, publication feedback]
```

### Navigation

| Navigation | Purpose |
|---|---|
| Modules | Main learning resource area |
| Announcements | Course communication |
| Saved materials | Filtered resource view |
| Recently opened | Quickly resume studying |
| Course selector | Switch between demonstration courses |
| Student/Professor switch | Demonstrate both roles |

Scholera's wider navigation can be represented for context, but do not build nonfunctional pages for quizzes, grades, calendars or unrelated features.

### Demo courses

| Course | Purpose |
|---|---|
| CS201 — Data Structures & Algorithms | Populated course: 15 modules, 120 materials, 200 students |
| CS305 — Computer Networks | Empty course demonstrating initial setup |

Reviewers should be able to test both a mature semester and an entirely new course without resetting the application.

## 4. Our complete feature system

| System | Responsibilities |
|---|---|
| 01. Resource Discovery | Search, modules, resource library, filters, bookmarks, recent access |
| 02. Resource Passport | File context, required readings, descriptions, versions, available formats |
| 03. Connected Prep Packs | Publish class preparation materials and an announcement together |
| 04. Personal Course Changelog | New materials, corrections, changes relevant to each student |
| 05. Professor Publishing Workspace | Create modules, bulk upload, organize, recover from errors, publish |
| 06. Actionable Announcements | Structured updates, direct resource access, publication feedback |
| 07. Freshness Layer (flagship) | Shared course facts, live correction notes, impact preview, generated announcement drafts, stale-copy warnings |

Accessibility, responsiveness, persistence and consistent visual design apply across all seven systems. The Freshness Layer is cross-cutting infrastructure, not an additional navigation page.

---

## 5. Student experience — complete Modules page

Students should not need to understand how a professor organized a course before finding a specific file.

### Desktop screen specification

```text
┌─────────────────────────────────────────────────────────────────────────┐
│ scholera    My Courses / CS201                         Student view ▾   │
├──────────────────┬──────────────────────────────────────────────────────┤
│ CURRENT COURSE   │ CS201 / Course content                               │
│ Data Structures  │ Modules                                              │
│ Semester IV      │ 15 modules · 120 learning materials                  │
│                  │ [ Search topics, files, labs and lectures...       ] │
│ Modules          │ By module | All resources | What's new (4)           │
│ Announcements 3  ├───────────────────────────────┬──────────────────────┤
│                  │ All modules ▾   Collapse all  │ PREPARE FOR CLASS    │
│ QUICK ACCESS     │ 01 Introduction         8  ›  │ AVL Tree Rotations   │
│ Saved materials  │ 02 Arrays & Strings     8  ›  │ Monday · 10 AM       │
│ Recently opened  │ 03 Linked Lists         8  ›  │ 2 readings · 25 min  │
│                  │ ...                           │ [View preparation]   │
│                  │ 08 AVL Trees            8  ▾  ├──────────────────────┤
│                  │  AVL Tree Notes · Updated v2  │ Since your last visit│
│                  │  Lab 7 · PDF · Required       │ 2 new materials      │
│                  │ ...                           │ 1 corrected reading  │
│                  │                               │ 1 new announcement   │
│                  │                               │ View all changes →   │
└──────────────────┴───────────────────────────────┴──────────────────────┘
```

This is a conceptual layout, not final production styling. All modules remain accessible in the actual page.

### 5.1 Course header

Show course name and code, semester, module and resource counts, unread course updates, and a prominent search bar. Keep course identity consistent across Modules and Announcements.

### 5.2 Three ways to discover resources

- **By module:** For students studying sequentially.
- **All resources:** For students looking for a specific reading or file without knowing its location.
- **What's new:** For students catching up on missed or corrected resources.

All views use the same underlying data. A bookmark added in search must also appear in module browsing.

### 5.3 Universal course search

| Search input | Expected result |
|---|---|
| `Lab 7` | Lab 7 handout |
| `rotations` | AVL Tree lecture notes |
| `Lecture_17.pdf` | Exact original filename |
| `BFS` | Graph traversal materials |
| `Week 8` | Resources from Module 8 |
| `exam preparation` | Relevant resources and announcements |

Search descriptive titles, original filenames, module names, topic tags, descriptions and announcement text. Optionally demonstrate extracted text search for selected sample PDFs; do not advertise full semantic or AI-powered search unless implemented.

**Filters:** File type, module, required/optional, new/updated, saved. **Sorting:** Module order, recently updated, title. Show result count, useful no-results state and clear-filters action.

### 5.4 Module structure

Each module includes number, title, short learning objective, material count, required and optional resources, new/updated count, expand/collapse control and recommended learning order where supplied.

Keep modules compact by default. Expand the relevant or recently accessed module. Avoid oversized decorative cards that force scrolling across 15 modules.

### 5.5 Start Here — guided learning

Example: Week 08 — AVL Trees. Learning objective: understand how rotations maintain tree balance and affect search performance.

Recommended sequence:

1. Read AVL Tree Lecture Notes — 15 min.
2. Watch rotation demonstration — 12 min.
3. Complete Lab 7 — 20 min.

Estimated times are for planning, not performance measures. Students seeking one file can bypass the sequence. This preserves our earlier Study Mode and Focus Mode ideas without creating a separate feature-heavy page.

## 6. Resource Passport — every file should have context

A resource detail panel accompanies the preview. Example:

| Field | Example |
|---|---|
| Title | AVL Tree Rotations |
| Original filename | `Lecture_17.pdf` |
| Location | Modules / Week 08 / AVL Trees |
| Format and size | PDF · 2.4 MB |
| Importance | Required reading |
| Current version | Version 2 |
| Estimated time | 15 minutes |
| Correction | Diagram on page 6 updated; student previously opened v1 |
| Why it matters | Understand the four balancing rotations before Lab 7 |
| Related material | Lab 7 — Tree Traversal |

### Resource detail features

| Feature | Purpose |
|---|---|
| Open and download | Direct access to actual material |
| Bookmark | Save for later |
| Descriptive title | Avoid cryptic filenames |
| File size | Help students with limited mobile data |
| Required/optional | Clarify study priorities |
| Version information | Prevent outdated studying |
| Change note | Explain professor corrections |
| Previous/next resource | Support sequential learning |
| Related announcement | Understand why material was posted |
| Alternative formats | Accessible options when available |
| Mark complete | Voluntary preparation tracking |

Provide inline PDF preview when supported; otherwise offer a clear download action. A distraction-free reading layout uses minimal navigation and previous/next controls.

## 7. Connected Prep Packs — a supporting connected workflow

Professors frequently distribute multiple files for one purpose: next-class preparation, a lab, exam revision, supplementary reading or a correction. A Prep Pack optionally brings these files and instructions together.

```mermaid
flowchart TD
    A[Select existing resources or upload new files] --> B[Add instructions, required/optional labels and optional deadline]
    B --> C[Review visibility, file availability and audience]
    C --> D[Publish materials and announcement]
    D --> E[Modules: published resources]
    D --> F[Announcements: linked preparation update]
    E --> G[Student opens exact required reading]
    F --> G
```

### Student example

**Class preparation — Prepare for Monday's lecture**  
Prof. Sharma · Week 8 — AVL Trees · New today  
Read lecture notes and attempt practice questions before class.  
Monday, 10 AM · 25 minutes of required preparation.

| Resource | Priority | Estimated time |
|---|---|---|
| AVL Tree Lecture Notes | Required | 15 min |
| Practice Questions | Required | 10 min |
| Extra Tree Examples | Optional | 20 min |

The professor should not have to upload material, remember its location, manually attach it to an announcement and repeat the same information. Students access the same resources from Modules or Announcements. A Prep Pack references resource IDs rather than duplicating files.

**Always optional:** A professor who only wants to upload a PDF can do so immediately without creating a pack. Prep Packs reference shared course fact IDs for relevant deadlines and class logistics; avoid copying those values into independent editable fields.

## 8. Personal course changelog — What's new

The Week 14 experience should not require revisiting all 120 resources to find changes.

Example: Since your last visit — four changes in Data Structures:

| Change | Context | Action |
|---|---|---|
| New materials | Graph Algorithms Notes and Lab 12; Week 14 | Open new materials |
| Corrected reading | AVL Tree Notes v1 → v2; corrected example on page 6 | Open latest version |
| Deadline extended | Lab 7: 30 Nov → 3 Dec | View announcement |
| New preparation announcement | Two required readings linked | Open Prep Pack |

Distinguish new from updated material. Allow optional professor correction notes. Warn students who previously opened an older version. Group related changes into a single publication event rather than ten separate notifications for ten files.

Students can view older changes. Dismissing a notification must not hide its resource. Freshness Layer events are the source of truth for structured corrections; distinguish a new file version from a correction to a fact without a new file.

---

## 9. Professor experience — complete Modules page

Share the student's visual language but prioritize management actions.

```text
┌─────────────────────────────────────────────────────────────────────────┐
│ scholera     My Courses / CS201                       Professor view ▾  │
├──────────────────┬──────────────────────────────────────────────────────┤
│ MANAGE COURSE    │ Modules                       [+ Add] [Upload files] │
│ Data Structures  │ 15 modules · 120 materials · 200 students            │
│ 200 students     │ [ Search modules and materials...                 ] │
│                  │ All modules | Drafts | All resources                 │
│ Modules          ├──────────────────────────────────────────────────────┤
│ Announcements    │ 01 Introduction    8 materials    Published  + File ⋯│
│                  │ 02 Arrays          8 materials    Published  + File ⋯│
│ Drafts           │ 03 Linked Lists    8 materials    Published  + File ⋯│
│ Student preview  │ ...                                                  │
│                  │ 15 Final Revision  8 materials    Draft      + File ⋯│
└──────────────────┴──────────────────────────────────────────────────────┘
```

### 9.1 Create a module

A small form or side panel contains:

| Field | Requirement |
|---|---|
| Module title | Required |
| Week or sequence number | Automatically suggested |
| Learning objectives | Optional |
| Description | Optional |
| Visibility | Draft or published |

Allow creation without immediately uploading material. After creation, offer direct add-material and return-to-list actions.

### 9.2 Manage modules and resources

Professors can rename, edit, reorder, publish, unpublish and delete modules. Within modules they can:

- Add individual or multiple files and external learning links.
- Edit titles and resource information.
- Set required or optional status.
- Move resources to another module.
- Replace a resource with a corrected version.
- Reorder resources.
- Preview the student experience.

For destructive actions, confirm and explain effects on linked announcements. Provide keyboard-accessible alternatives to drag-and-drop.

## 10. Professor upload workspace — complete workflow

Design for a tired professor preparing tomorrow's lecture on an unstable connection. Minimize unnecessary decisions.

1. **Select destination:** Open a module or choose one in the upload panel.
2. **Add materials:** Drag and drop or browse multiple files.
3. **Review upload status:** See each file's progress, success and failure independently.
4. **Organize:** Accept suggested titles, adjust destinations, optionally add learning context.
5. **Choose publication method:** Materials only, save draft, or publish with announcement.
6. **Review and confirm:** Check availability, visibility and recipient count.
7. **Confirm publication:** Show published materials and link to the student-facing result.

### Upload workspace example and behavior

| File | Size | State | Available action |
|---|---|---|---|
| Graph Algorithms Notes.pdf | 2.4 MB | Ready | Review |
| Lab 12 Handout.pdf | 840 KB | Failed | Retry or exclude from publication |
| Graph Examples.pptx | 4.8 MB | Uploading, 68% (illustrative) | Wait for completion |

Error example: “Connection interrupted. Your other files are safe.”

Publication methods:

- Publish materials only.
- Publish materials and notify students.
- Save as draft.

Prevent publishing an empty or unfinished selection. Allow the professor to explicitly exclude failed files and preserve them as drafts. Review shows the selected resources, linked instructions (when announcing), audience of 200 and visibility. Confirmation distinguishes publication from draft saving. Prevent duplicate publication and preserve data on error.

The chat concept used simulated files and manually completed upload states. The deployed prototype should persist real selected file data and clearly label any simulated transfer or notification behavior.

### 10.1 Smart organization

Rule-based suggestions can match filenames to existing module titles and tags.

| Filename | Suggested location |
|---|---|
| `AVL_Rotations.pdf` | AVL Trees |
| `Graph_BFS.pptx` | Graph Algorithms |
| `Stack_Exercises.pdf` | Stacks and Queues |

The professor always has final control. Suggestions are optional and must not be called AI-powered if they use simple matching rules.

### 10.2 File versions and corrections

1. Select Replace file.
2. Upload corrected version.
3. Optionally explain what changed.
4. Choose whether to notify students.
5. Publish the new version.

Keep a stable resource ID. Existing announcement links continue pointing to the resource instead of breaking. Students who opened v1 can see that v2 is available.

**New alternative: Correct course information.** Use the Freshness Layer (section 27) for deadlines, class time or room changes without uploading a new PDF. For substantive changes to the document itself, use Replace file. A fact correction never increments the file version.

---

## 11. Student experience — complete Announcements page

Announcements should answer: **What happened? Why does it matter? What should I do?**

### Screen specification

- Course header: CS201 / Course communication; Announcements; unread count.
- Search course announcements.
- Filters: All, Unread, Important, Action required.
- Pinned important update: Final examination schedule; direct link to exam preparation materials.
- Unread new material update: Prepare for Monday's lecture; direct links to AVL Tree Lecture Notes and Practice Questions.
- Deadline change: Lab 7 submission extended; previous date 30 Nov, new date 3 Dec.

### Announcement categories and actions

| Category | Student experience |
|---|---|
| General update | Read announcement |
| New material | Open linked resources |
| Class preparation | View Prep Pack |
| Important correction | Open latest file version |
| Deadline change | See old and new deadline clearly |
| Class cancellation | Acknowledge important information |
| Class rescheduled | See updated time and location |
| Exam preparation | Open selected revision materials |

Use a consistent visual structure with extra fields only when relevant. Students can search, filter, mark read/unread, open resources and acknowledge announcements requiring confirmation.

Reading and acknowledging are distinct actions. Opening an announcement does not prove understanding or completion.

## 12. Professor experience — complete Announcements page

| Entry point | Best use |
|---|---|
| New announcement | General course communication, cancellation, deadline update |
| Publish and announce from Modules | New or corrected learning materials |

Both entry points use the same editor.

### 12.1 Announcement composer

Fields: title, message, category, audience, linked resources, priority, optional acknowledgement requirement. A general announcement requires only title and message. Additional fields appear for relevant categories.

Support drafts and student-facing preview. Scheduled publication is a stretch feature because reliable background processing is a production concern.

### 12.2 Before, during and after publication

The assignment specifically requires the experience of sending an announcement to 200 students.

| Stage | Behavior |
|---|---|
| Before | Verify title, message, linked resources, course and audience of 200 students |
| During | Show progress, prevent repeated submissions, preserve draft if publishing fails |
| After | Confirm publication, show audience size, link to the published announcement |

### 12.3 Publication insights

Illustrative demonstration data for Week 8 preparation:

| Metric | Example |
|---|---:|
| Students with access | 200/200 |
| Opened announcement | 168/200 |
| Opened required material | 142/200 |
| Marked preparation complete | 96/200 |

Distinguish students with access, opens and voluntary completion. These numbers do not prove learning; offline studying and accessibility needs affect observed activity. Label cohort-level data as simulated. Actual demo-student interactions can update local tracking.

---

## 13. Complete student mobile experience

Choose the Student Modules page as the required phone-width screen because the brief describes a student looking for a specific reading shortly before class. Prioritize immediate discovery over displaying every desktop feature simultaneously.

```text
┌───────────────────────────────┐
│ ☰          scholera        🔔 │
│ CS201 · Semester IV           │
│ Modules                       │
│ Data Structures & Algorithms  │
│ [ Find a reading, lab, topic ]│
│                               │
│ PREPARE FOR NEXT CLASS        │
│ AVL Tree Rotations            │
│ Today · 10 AM                 │
│ 2 required readings · 25 min  │
│ View preparation →            │
│                               │
│ What's new          4 changes │
│ Lab 7 Handout                 │
│ New · PDF · 840 KB   Download │
│ AVL Tree Notes                │
│ Corrected · Version 2       › │
│                               │
│ Browse modules     15 modules │
│ 01 Introduction             › │
│ 02 Arrays and Strings       › │
│ 03 Linked Lists             › │
│ ...                           │
├───────────────────────────────┤
│ Modules    Updates      Saved │
└───────────────────────────────┘
```

Mobile design rules: no horizontal scrolling, no hover-dependent interactions, large touch targets, short readable labels, lightweight file previews and full-width resource details. Filters open in a compact mobile-friendly panel. Keep search easy to reach while navigating resources. Professor workflows should also be responsive, even though the primary mobile demonstration is the student Modules page.

## 14. Accessibility — across the entire website

Accessibility is not a separate mode; the default interface must be accessible.

| Area | Implementation |
|---|---|
| Low vision | High contrast, readable text, responsive text sizing |
| Color blindness | Status text and icons in addition to color |
| Motor accessibility | Large targets, keyboard controls, alternatives to dragging |
| Screen readers | Semantic headings, labelled inputs, meaningful button names |
| Cognitive accessibility | Predictable navigation, clear language, reduced clutter |
| Limited internet | File sizes, direct downloads, no automatic video loading |
| Small devices | Responsive layouts, no horizontal overflow |
| Hearing accessibility | Captions and transcripts when available |
| Reading accessibility | HTML or alternative formats when available |
| Error recovery | Clear failure messages, retry actions, preserved input |
| Keyboard focus | Visible focus indicators, logical tab order |
| Reduced motion | Avoid unnecessary animation |

Target relevant WCAG 2.2 AA requirements. Aim for 44 × 44 CSS pixel touch targets, 4.5:1 contrast for ordinary text, and reflow at 320 CSS pixels. Test keyboard navigation, modal focus, accessible upload status announcements, zoom and contrast. These are design and testing targets, not a claim of completed WCAG certification.

References: [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/) and [CAST Universal Design for Learning](https://udlguidelines.cast.org/).

A fully accessible interface does not automatically make every uploaded PDF accessible. If a professor uploads a scanned image-only PDF, provide a way to request an accessible version; do not claim automatic conversion unless actually implemented.

## 15. Complete website visual design system

Serious, modern university software, not an AI-generated landing page or overly decorative portfolio project.

### Color palette

| Token | Hex |
|---|---|
| Primary | `#315E4E` |
| Page background | `#F7F8F7` |
| Surface | `#FFFFFF` |
| Primary text | `#24382D` |
| Secondary text | `#64736A` |
| Borders | `#DCE4DE` |
| Selection | `#E7EFE9` |
| Warning | `#94651D` |
| Error | `#B42318` |

This is a proposed palette, not Scholera's confirmed internal design system. Adjust if official brand assets are supplied, and test actual color combinations for contrast.

### Typography and layout

| Element | Design choice |
|---|---|
| Font | Inter or comparable readable sans-serif |
| Page heading | 26–30px |
| Section heading | 18–20px |
| Body text | 14–16px |
| Supporting information | 12–14px with sufficient contrast |
| Desktop sidebar | Approximately 220–240px |
| Main content | Flexible width |
| Resource row | Approximately 52–64px |
| Buttons | Clear labels and accessible hit areas |
| Corner radius | Restrained, approximately 6–10px |
| Shadows | Minimal; primarily overlays |
| Icons | Consistent Lucide icons |

### Hard constraints from the brief

**Light theme only. No dark mode or theme toggle.** Avoid purple-to-blue gradients, glassmorphism, frosted cards, glowing borders, excessive rounded cards, unnecessary animations, decorative sparkle/wand icons, AI badges and floating chatbot bubbles. The product should feel like university software.

---

## 16. Every state our website must support

| State | Expected behavior |
|---|---|
| Empty course | Explain lack of material; role-appropriate next action |
| Empty module | Professor can add materials; student sees availability information |
| Full course | Display 15 modules and 120 materials efficiently |
| Search results | Matching files with module context |
| No results | Suggest different keywords or clearing filters |
| File selected | Show name, size, destination |
| File uploading | Show progress and status |
| File upload failed | Explain error and offer retry |
| File uploaded | Ready, not automatically published |
| Multiple upload failures | Preserve successes; retry failed files only |
| Unsupported preview | Download option |
| Draft material | Visible to professor; hidden from student |
| Published material | Accessible in student view |
| Updated material | Current version and change note |
| Corrected course fact | Current value, previous value and professor note in linked views |
| Prior download before correction | Warn on next visit; cannot alter saved external file |
| Correction draft / cancelled | No change to student views |
| Correction publication failed | Keep original fact, draft and retry control |
| Historical announcement with outdated fact | Preserve original text; append a clearly labelled current-value notice |
| Removed resource | Explain unavailability instead of broken link |
| No announcements | Helpful empty state |
| Announcement draft | Editable and recoverable |
| Before publishing | Preview message, audience, resources |
| During publishing | Prevent duplicate publication |
| Published announcement | Confirmation |
| Publication failed | Preserve draft; allow retry |
| Unread announcement | Visible unread indicator |
| Saved resources empty | Explain bookmarking |
| Mobile layout | Adapt without losing essential actions |
| Page refreshed | Retain user-created data and uploaded files |

Do not design each state as a separate page. Most are variations of reusable components.

## 17. How the complete website flows together

```mermaid
flowchart TD
    A[Professor opens Modules and selects course] --> B[Creates or selects module]
    B --> C[Uploads and organizes next week's resources]
    C --> D{Any failed uploads?}
    D -->|Yes| E[Retry or explicitly exclude failures]
    E --> C
    D -->|No| F[Review and publish Prep Pack to audience of 200]
    F --> G[Student sees new announcement and materials]
    G --> H[Find exact reading via search, announcement or module]
    H --> I[Open or download material and check current version]
    I --> J[Professor sees publication feedback and voluntary completion]
```

The experience forms a complete communication loop, not a collection of disconnected screens.

## 18. Technical implementation

Use a simple, maintainable stack that can be explained in the interview.

| Technology | Purpose |
|---|---|
| React | Reusable UI components |
| Vite | Development and production build |
| TypeScript | More reliable data structures |
| Tailwind CSS | Responsive styling |
| React Router | Modules and Announcements navigation |
| React Context or Zustand | Shared application state |
| IndexedDB | Persist actual uploaded file blobs |
| localStorage | Lightweight metadata and preferences |
| Lucide React | Consistent icons |
| Vitest | Core logic testing |
| Vercel | Public deployment |

React with JavaScript is acceptable if easier to explain and maintain. Storage must survive a refresh, as specified in the assignment.

### Data architecture

```mermaid
flowchart TD
    C[Course: 200 students] --> M[Modules: 15]
    C --> A[Announcements]
    M --> R[Resources: 120]
    A --> P[Prep Packs]
    P -->|Reference stable resource IDs| R
    R --> V[File versions and stored blobs]
    A --> U[Student activity: reads, saves, progress]
    R --> U
```

A resource has a unique ID. Announcements and Prep Packs reference those IDs. This keeps material consistent across search results, modules, Prep Packs, bookmarks, announcements and previews. File versions belong to the resource; they do not create disconnected copies in each page.

The Freshness Layer adds normalized `CourseFact`, `FactChange`, `FactLink` and per-student download/open records. Modules, resources, Prep Packs and announcement notices resolve current values from the same fact ID. The immutable change record retains old/new values and links to the generated announcement. See section 27 for storage and publication details.

### Suggested project structure

```text
scholera-courseflow/
├── public/
│   └── sample-materials/
├── src/
│   ├── components/
│   │   ├── layout/
│   │   ├── modules/
│   │   ├── resources/
│   │   ├── announcements/
│   │   ├── upload/
│   │   └── common/
│   ├── pages/
│   │   ├── Modules.tsx
│   │   └── Announcements.tsx
│   ├── features/
│   │   ├── prep-packs/
│   │   ├── search/
│   │   ├── changelog/
│   │   └── accessibility/
│   ├── data/
│   │   └── seed.ts
│   ├── store/
│   ├── services/
│   │   ├── storage.ts
│   │   ├── publishing.ts
│   │   └── files.ts
│   ├── types/
│   ├── App.tsx
│   └── main.tsx
├── README.md
└── package.json
```

## 19. Realistic demonstration data

### Main course: CS201 — Data Structures & Algorithms

| Module | Topic | Materials |
|---|---|---:|
| 01 | Introduction to DSA | 8 |
| 02 | Arrays and Strings | 8 |
| 03 | Linked Lists | 8 |
| 04 | Stacks and Queues | 8 |
| 05 | Recursion | 8 |
| 06 | Searching Algorithms | 8 |
| 07 | Sorting Algorithms | 8 |
| 08 | AVL Trees | 8 |
| 09 | Binary Search Trees | 8 |
| 10 | Heaps and Priority Queues | 8 |
| 11 | Hash Tables | 8 |
| 12 | Graph Fundamentals | 8 |
| 13 | Graph Traversal | 8 |
| 14 | Graph Algorithms | 8 |
| 15 | Final Revision | 8 |
| **Total** | | **120** |

Use meaningful academic titles, not Test 1, Test 2 and so on. Resource types include lecture notes, slides, lab handouts, practice problems, code examples, references and recordings where available. Use original or appropriately licensed educational material. At minimum, core demo resources should open and download; do not present fabricated recordings as actual lectures.

Seed several announcements, corrected versions, bookmarks, drafts and recent updates. Ensure published student-facing counts accurately reflect visibility; draft resources should remain hidden from students. Include CS305 — Computer Networks as an empty course.

## 20. Designing for 300 students

| Potential issue | Response |
|---|---|
| 300 recipients | One publication record linked to enrolled audience |
| Many students opening one resource | Shared file reference, not duplicate copies |
| 120+ materials | Search, compact module rows, contextual filters |
| 20 files uploaded together | Individual upload status and recovery |
| 20 updates in one day | Group related publication events |
| Corrected file | Stable ID with version history |
| Offline studying | Do not infer absent online activity as non-completion |
| Repeated Publish clicks | Prevent duplicate submission |
| Resource becomes unavailable | Visibility validation and helpful fallback |
| Concurrent professor edits | Production synchronization and conflict handling |

The local prototype demonstrates intended workflows, not real concurrent access, network scalability or notification delivery to 300 people. Production would need authenticated users, server-side authorization, object storage, a database and a reliable publication service.

---

## 21. Feature priorities — what we build first

| Priority | Features |
|---|---|
| Essential | Assignment-required modules, uploads, announcements, search, mobile/accessibility, persistence, required states; Freshness Layer deadline demo; lightweight Connected Prep Packs |
| Important | Resource Passport metadata/latest versions; compact changelog driven by correction events; saved and recently opened if time permits |
| Deferred/stretch | Preparation progress, smart upload suggestions, detailed publication insights, advanced version management, extra correction types, bundle downloads, semester-aware prioritization |

These are planning priorities, not measured product scores. Do not sacrifice core workflows to finish stretch features.

### Ideas deliberately postponed

| Earlier idea | How we retain its value |
|---|---|
| Separate Today dashboard | Upcoming preparation and recent changes inside Modules |
| Full Study Mode | Guided module sequence and resource detail |
| Focus Mode | Simplified resource preview |
| Full Course Health dashboard | Lightweight announcement feedback |
| AI study planner | Professor-provided instructions |
| Automated file categorization | Optional filename-based suggestions |
| Automatic accessible-format conversion | Support existing alternative formats |
| Full offline synchronization | Downloads and lightweight browsing |
| Real-time multi-user collaboration | Document as production scope |
| Additional AI tutor | Already advertised by Scholera |

We incorporate useful ideas into the two requested pages instead of building separate products.

## 22. Complete implementation plan

The brief estimates 8–12 hours. Complete required workflows first and add secondary features only if stable.

| Work | Estimated time |
|---|---:|
| Annotated competitor research and screen design | 1.25 hours |
| Shared layout, seeded modules and student search/preview | 1.75 hours |
| Professor module creation, actual upload and recovery | 2 hours |
| Announcements and lightweight Prep Packs | 1.25 hours |
| Shared persistence and file storage | 0.75 hours |
| Freshness Layer (deadline-only vertical slice) | 2.5 hours |
| Responsive and accessibility pass | 1 hour |
| Testing, deployment and rationale | 1.5 hours |
| **Total** | **12 hours** |

This is an aggressive development planning estimate, not a guarantee. Accessibility, persistence and required assignment states are non-negotiable; if time runs short, cut optional search filters, bookmarks, rich version history and additional fact types rather than shipping broken required workflows. A complete deadline correction demo is preferable to several partial innovations.

## 23. How we test the website before submission

| Task | Success criteria |
|---|---|
| Student finds Lab 7 from 120 resources | Target within 15 seconds |
| Search without knowing filename | Relevant result appears |
| Access PDF from announcement | Direct resource access |
| Use a phone | No horizontal scrolling |
| Open corrected reading | Latest version and correction visible |
| Professor creates module | Persists after refresh |
| Professor uploads three files | Actual selected file data persists |
| One file fails | Other files unaffected |
| Publish to 200 students | Clear audience and confirmation |
| Switch to student preview | Published content visible; drafts hidden |
| Keyboard-only navigation | Core workflows operable |
| Refresh page | Changes remain intact |
| Open deployed URL in fresh browser | Seeded demo data loads |
| Edit Lab 7 due date, preview then cancel | All student surfaces retain original value |
| Publish Lab 7 correction | All linked surfaces show 3 Dec, with original 30 Nov in history |
| Open unchanged original PDF | Clear correction notice above preview, page reference and current deadline |
| View previous download | Warning if recorded before correction, no claim of tracking external copies |
| Refresh after correction | Fact, change event, announcement and tracking persist |
| Simulate duplicate or failed publication | No duplicate announcement; no partial student-visible commit |
| View unrelated course or resource | No unintended changes |

If possible, invite a few classmates and a professor or teaching assistant to try the core tasks without instructions about where to click. Record completion times, mistakes and feedback. The timing targets above are proposed, not measured results. Do not claim usability testing has happened until it has.

## 24. What we will submit to Scholera

The brief requests a deployed link. Make it self-contained, with a discreet **About this prototype** or **Design rationale** link containing:

- Actual annotated screenshots of Canvas, Moodle and Blackboard.
- One feature borrowed from each platform and why.
- One conventional workflow deliberately avoided, with task-specific reasoning.
- Explanation of the Freshness Layer as the flagship and Connected Prep Packs as supporting workflow.
- Student and professor workflow diagrams.
- Desktop and mobile design rationale, including why Student Modules is the phone-width screen.
- Accessibility decisions and test results, if available.
- Design trade-offs and deliberately cut features.
- Technical limitations, including simulated cohort and browser-local persistence.
- An accurate explanation of how AI assisted research, design or implementation, and which decisions the applicant made.

Keep competitor research to the requested 1–2 pages or a few slides. Use actual competitor screenshots, not generic LMS inspiration images. The prototype must run and retain real data after refresh, not merely link static screens.

## 25. Master project checklist

### Student experience

- [ ] Module browsing and expandable sections
- [ ] Universal course search and filters
- [ ] All resources and What's new views
- [ ] Resource preview and actual downloads
- [ ] Resource Passport
- [ ] Saved and recently opened materials
- [ ] Required and optional readings
- [ ] Connected Prep Packs
- [ ] Responsive mobile experience

### Professor experience

- [ ] Create and edit modules
- [ ] Add and organize resources
- [ ] Multiple file upload
- [ ] Upload progress and failure recovery
- [ ] Draft and published visibility
- [ ] Replace corrected materials
- [ ] Student preview
- [ ] Correct course fact, preview impact and review generated announcement
- [ ] Publish materials and announce together

### Announcements

- [ ] Standalone announcement composer
- [ ] Linked learning resources
- [ ] Categories and priority
- [ ] Unread and acknowledgement states
- [ ] Review audience of 200 students
- [ ] Before, during and after publication
- [ ] Publication confirmation
- [ ] Historical announcement retains original wording with current-value correction notice

### Quality

- [ ] Empty demonstration course
- [ ] 15 modules and 120 materials
- [ ] Persistent resource metadata
- [ ] Persistent actual uploaded files
- [ ] Keyboard and screen-reader support
- [ ] Light theme only
- [ ] Mobile testing
- [ ] Error and empty states
- [ ] Freshness Layer consistency, cancellation, persistence and stale-copy tests

### Internship deliverables

- [ ] Canvas annotated research
- [ ] Moodle annotated research
- [ ] Blackboard annotated research
- [ ] Desktop and mobile designs
- [ ] Trade-off explanation
- [ ] Prototype testing
- [ ] Public deployed link
- [ ] README and design rationale

## 26. Our final product identity

**CourseFlow — Less searching. Less managing. More learning.**

A connected Modules and Announcements experience designed around the real needs of university students and professors.

| Principle | Promise |
|---|---|
| Find instantly | Access the right resource without remembering its location |
| Study confidently | Understand priorities and access current materials |
| Publish effortlessly | Upload and communicate without repeating work |
| Accessible by design | Support different devices, abilities and circumstances |

### Final summary

**Freshness Layer** is the flagship innovation, supported by **Connected Prep Packs + Universal Resource Discovery + Resource Passport + Personal Course Changelog**. Reliable professor workflows, actionable announcements and accessible student interfaces support them.

Our differentiation is not a claim that the individual features are unprecedented or definitely absent from Scholera's private application. It is the particular combination of workflows, the quality of execution and the ability to demonstrate that they help students and professors.

Use this as the master specification throughout development. Keep the experience coherent, prioritize working functionality, and avoid adding unrelated features halfway through the project.


---

## 27. Freshness Layer — flagship specification

### 27.1 Problem and promise

A Lab 7 PDF says Due 30 Nov 2026. A professor extends the deadline to 3 Dec 2026 in an announcement. A student may discover the original file via search, an old announcement or a previous download and miss the extension. Our goal: **correct a course fact once and display the current fact consistently wherever it is explicitly linked inside CourseFlow.**

Do not claim that the PDF bytes, downloaded files, arbitrary prose or external copies are automatically rewritten. The original document remains intact; a professor-authored live correction identifies the conflicting information and points students to the current authoritative value.

### 27.2 Integration across existing views

| Existing surface | Freshness Layer behavior |
|---|---|
| Professor Modules | Resource action: Correct course information; select existing fact or create one |
| Student module row | Current deadline, previous value and Corrected label |
| All resources / search | Resolve current deadline by fact ID; label corrections in results, including saved/recent views |
| Resource Passport and preview | Prominent correction above original PDF; page reference, timestamp, professor note |
| Prep Packs | Display current linked fact; preparation deadline may be a separate fact, not automatically overwritten |
| Announcements | Generated correction announcement; historical messages retain original wording with a current-value notice where explicitly linked |
| What's new / changelog | One event per publication; emphasize relevant prior access or downloads |
| Mobile | Compact inline correction above Open/Download; readable at 320 CSS px |

### 27.3 Professor flow

1. Open Lab 7 Handout from Week 8. Select **Correct course information**.
2. Choose the existing Lab 7 submission deadline fact. Show previous value (30 Nov 2026, 11:59 PM IST if specified); set new date (3 Dec 2026, same time if applicable). Explicitly distinguish date-only from date-time values.
3. Enter optional reason and correction note, e.g. “Page 2: use 3 Dec instead of 30 Nov.” For a known PDF conflict, require or strongly prompt for a specific note; page number is optional.
4. Review an automatically calculated impact preview, using actual links in the demo dataset: 1 resource, 1 module row, 1 Prep Pack, 2 linked past announcements, 200 enrolled recipients. Show other views (search, saved, preview, What's new) as affected surfaces, not separate stored copies or separate deliveries.
5. Review a template-generated announcement, editable explanation, current value and audience. Label **Drafted from your change**, not AI. For MVP a published deadline correction creates a companion announcement; the professor can cancel or save draft before publication.
6. Confirm **Publish correction and announcement**. Show pending state, disable duplicate submissions, then show successful publication and a student-view link. Failure preserves draft and the previous published value.

### 27.4 Student flow and wireframe

```text
Search: Lab 7

Lab 7 — Tree Traversal Handout              PDF · 840 KB
Week 8 / AVL Trees                         Corrected
Current deadline: 3 Dec 2026               Previously: 30 Nov
[Open resource] [Download]

RESOURCE PREVIEW
Important correction · Published by Prof. Sharma
Page 2: the submission deadline is now 3 Dec, not 30 Nov.
Your previous download: 20 Nov. 1 correction since then.
The original PDF still contains the old date.
[View correction history] [Open latest PDF]
-------------------------------------------------------
Original PDF preview (unchanged; file version 1)
```

Only show the download warning when the application has a recorded download action before a relevant correction. Distinguish an opened resource from a downloaded one. For untracked external or offline copies, use generic guidance rather than a personalized claim. Log a requested download, not a guaranteed completed transfer. Never infer reading or learning. The alert persists above the preview even if the student dismisses the changelog entry. Provide clear wording as well as color and icons; avoid an intrusive modal for every correction.

### 27.5 Data and state model

```ts
type CourseFact = {
  id: string; courseId: string;
  kind: 'deadline' | 'classTime' | 'room';
  label: string; value: string; // ISO date/date-time or room text
  timeZone?: string; revision: number; updatedAt: string;
};
type FactLink = {
  factId: string;
  entityType: 'resource' | 'module' | 'prepPack' | 'announcement';
  entityId: string; page?: number;
};
type FactChange = {
  id: string; factId: string; oldValue: string; newValue: string;
  revision: number; note: string; actorId: string;
  publishedAt: string; announcementId: string;
};
type AccessRecord = {
  studentId: string; resourceId: string;
  action: 'open' | 'downloadRequested'; at: string; fileVersion: number;
  factRevisions: Record<string, number>;
};
```

Use a normalized fact record instead of copying independent `changes[]` arrays to every resource. Link only entities that refer to the same actual fact, within the same course. A prep deadline and submission deadline may differ and must remain independent. Current displays resolve facts at render time; announcements retain immutable original message/event snapshots with a separate live correction label. File versions and fact revisions are distinct. For MVP implement deadline end-to-end; room and time are extensible types, not required working features.

Publication: validate changed value and audience, calculate affected links, preview the announcement and commit the fact, correction event and announcement together as one persisted application state update (one storage key or IndexedDB transaction). Use a stable operation ID to prevent duplicates. Never change published state while editing a draft. In production, add server-side authorization, revision conflict checks, a database transaction, notification queue and per-recipient permissions.

### 27.6 Demo and acceptance criteria

Seed a real sample PDF with the original date on page 2, a linked deadline fact, a Prep Pack, two historical announcements referencing the fact, and a clearly labelled illustrative prior download. Reviewer changes 30 Nov to 3 Dec and sees preview impact before committing. Switch to Student; search for Lab 7, view the module row, Prep Pack, old announcement, new correction announcement, preview and What's new. All linked live values agree; historical wording and original PDF are unchanged. Refresh and repeat checks. Cancel a second correction and show no change.

At 300 students there is one shared fact and one change event, with per-user access/read records only where needed. No duplicate copies of documents or independent deadline values. Actual notification delivery, external file tracking and concurrent editing cannot be validated in the local prototype. No real email delivery or calendar/gradebook synchronization is promised.

### 27.7 Research verification and differentiation

- [Canvas notifications](https://community.instructure.com/en/instructure/kb/articles/387041-canvas-notifications) already cover assignment due-date changes and certain content updates; [Canvas dates](https://community.instructure.com/en/instructure/kb/articles/660663-what-is-the-difference-between-assignment-due-dates-and-availability-dates) describes structured dates and bulk editing.
- [Moodle 5.2 notifications](https://docs.moodle.org/502/en/Notifications) describes course content change alerts, with activity title but no details of the change in that notification type.
- [Blackboard terminology and Batch Edit](https://help.anthology.com/instructor/en/migration-and-conversion/blackboard-original-and-ultra-terminology.html) describes date and visibility editing; [Announcements](https://help.anthology.com/blackboard/instructor/en/interact-with-students/announcements.html) documents a separate announcement workflow.
- [Brightspace content updates](https://community.d2l.com/brightspace/kb/articles/3662-notify-users-about-updated-course-content) already supports notifying users about changed topics and replacing files.
- [Scholera features](https://www.scholera-inc.com/features) and [application landing page](https://app.scholera-inc.com/) advertise connected course material and a combined deadline/announcement feed. The private workflow remains unverified.

In the documentation reviewed, we did not find this exact combination of shared linked facts, page-specific PDF correction notices, dependency impact preview, generated correction announcements and prior-download-aware warnings. This is a bounded research observation, not a claim that no LMS or plugin can implement similar behavior.

### 27.8 Scope and trade-offs

Choose Freshness Layer as the single flagship. Keep existing essential workflows; simplify Prep Packs into a linked publication with optional instructions. Defer detailed cohort analytics, automatic upload suggestions, semester-aware ranking, ZIP bundle downloads and advanced correction types. A small total download size is optional if trivial, not a separate flagship. The 2.5–3 hour estimate assumes shared state and base screens already work; no PDF rewriting, semantic parsing or real notifications.

**Interview explanation:** Finding the right file is not enough if the information is outdated. We connect professor-approved facts to course resources and announcements, show the impact before publishing, and tell students about corrections at the point of access. A downloaded PDF stays static; we make that limitation visible instead of pretending to fix the file remotely.
