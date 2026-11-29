# Scholera CourseFlow

**Publish once. Find instantly. Stay correct.**  
A connected **Modules** and **Announcements** prototype for university students and professors, designed in the **Soft Academic** (powder-blue `#B3CCE0`, slate navy `#2F3B4B`, mist blue `#DDEBF7`, soft neutral `#F4F4F4`, white reading surface `#FFFFFF`, light-only) visual system (`DESIGN.md`, Revision 4) with the **Freshness Layer** as its flagship innovation.

---

## Quick Start

### Frontend (`D:/Scholera/frontend`)
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` (redirects `/` → `/modules`).

### Build, Lint & Test
```bash
cd frontend
npm run build   # Vite production bundle
npm run lint    # oxlint check
npm test        # Vitest integration & acceptance suite
```

### Optional Backend Scaffold (`D:/Scholera/backend`)
An Express + Mongoose + Cloudinary + Multer starter exists in `backend/` (`npm run dev`), though the CourseFlow prototype persists all course state and uploaded file blobs locally in the browser (`localStorage` + `IndexedDB`) so reviewers can test all workflows immediately without external server dependencies.

---

## Reviewer Walkthrough (5 Minutes)

1. **Student Modules (`CS201 — Data Structures & Algorithms`)**
   - Notice **15 modules / 120 published materials** (plus 2 drafts hidden from students) and the **Week 14 — Graph Algorithms** preparation panel (`Prepare for your next class`).
   - Expand any week (Week 08 starts expanded): files automatically group into file-type sections (**PDF documents**, **Documents**, **Videos**, **Code**, etc.) in canonical order, with a toggle back to **Learning order**.
   - Type `Lab 7`, `Lecture_17.pdf`, `rotations`, `BFS`, `Week 8`, or `exam preparation` in the top search bar — results rank exact matches first and group by type.
   - Open **Lab 7 — Tree Traversal Handout** to inspect its **Resource Passport** (Resource details, Purpose, Format), preview the real 2-page PDF (`30 Nov 2026` on Page 2), or download it.
2. **Professor Publishing, File-Type Sectioning & Prep Pack Authoring**
   - Switch the **Demo role switch** (sidebar bottom or mobile header) to **Professor**.
   - Click **Upload materials**, select a module, optionally check **Demo scenario: simulate failure on next file**, browse/drop files (e.g., `.docx`, `.ipynb`, `.pptx`, `.pdf`), see deterministic Format & auto-target **Section** previews paired with an editable **Academic purpose** selector and optional initial deadline, retry failed uploads, and publish or save as draft.
   - Uploading a new file type automatically creates its matching section inside the destination module and arranges items cleanly in teaching order.
   - Use **Create/Edit preparation pack** (in Overview or inside any module's *Start here* card) to curate required/optional readings, preview the Student view, and save drafts or publish.
   - Use **Edit deadline** or **More actions → Add deadline / course info** on *any* resource row (not only Lab 7) to attach or revise structured deadlines/times/locations through the **Freshness Layer**.
3. **Flagship Freshness Layer (`30 Nov 2026` → `3 Dec 2026`)**
   - In **Professor** view, expand **Week 08 (AVL Trees)** and click **Correct course info** on **Lab 7 — Tree Traversal Handout**.
   - Inspect the live **Impact preview** (`1 resource · 1 module row · 1 Prep Pack · 2 linked announcements` + `200 enrolled demo students`), edit or preview the **Drafted from your change** template announcement, and test **Cancel** (no student changes) before publishing `2026-12-03`.
   - Switch back to **Student** view and confirm:
     - Module 08 & Search show `Corrected · Due 3 Dec (previously 30 Nov)`.
     - **Lab 7 Resource Passport** shows the amber **Professor's correction** slip *above* the unchanged PDF preview, with the conditional seeded prior-download warning (`20 Nov 2026`) and expandable correction history.
     - **Announcements** shows the new correction announcement while older Lab 7 announcements keep their original `30 Nov 2026` wording intact with a separate **Current-value notice** below.
     - **Week 14 preparation deadline** (`29 Nov 2026`) remains untouched.
4. **Refresh Persistence & Empty Course**
   - Refresh the browser: all changes, corrections, and uploaded file blobs remain intact.
   - Switch the course selector to **CS305 — Computer Networks** to verify the empty course experience in both roles.
   - Use **Reset** in the sidebar footer (with confirmation) to restore initial seeded demo data.

---

## Architecture & Data Model

- **Routes**: `/modules`, `/announcements`, and `/design-rationale` (`/` redirects to `/modules`).
- **Persistence**:
  - `localStorage` (`scholera_courseflow_v1`, schema `version: 3` with safe additive `v1 → v2 → v3` migration): courses, modules, resources, announcements, Prep Packs, Freshness Layer records, student completions with version metadata (`completedResourceMeta`), announcement unique opens (`announcementOpens`), revision-specific correction acknowledgements (`acknowledgedCorrections`), and course-scoped simulated peer rosters (`simulatedStudents`).
  - `IndexedDB` (`scholera_courseflow_files`, store `blobs`): actual uploaded file bytes survive page refreshes.
- **Progress & Class Readiness Selectors (`frontend/src/utils/progress.js`)**:
  - Pure derived selectors for course completion, module bars, Prep Pack readiness & estimated remaining minutes, 200-student cohort readiness (`complete + partial + none = 200`), announcement opens/acknowledgements, and Freshness Layer revision acknowledgements + pre-correction downloads.
- **Freshness Layer Schema**:
  - `CourseFact` (`fact-lab7-deadline`, independent `fact-prep-week14`, `fact-prep-week8`)
  - `FactLink` (deduplicated links to `resource`, `module`, `prepPack`, `announcement`)
  - `FactChange` (immutable revision log)
  - `AccessRecord` (`open` vs `downloadRequested` with `fileVersion` and `factRevisions`)

---

## Research Sources & Design Rationale

See the in-app **`/design-rationale`** page (`frontend/src/pages/DesignRationalePage.jsx`) and [PHASE_STATUS.md](./PHASE_STATUS.md) for annotated references to:
- **Canvas** Modules Index (`https://community.instructure.com/en/instructure/kb/articles/660888-how-do-i-use-the-modules-index-page`)
- **Moodle** Course Homepage (`https://docs.moodle.org/en/Course_homepage`)
- **Blackboard** Announcements (`https://help.anthology.com/instructor/en/interact-with-students/announcements.html`)
- **Scholera** Public Context (`https://www.scholera-inc.com/`)

---

## Known Limitations & Deployment Status

- **Local-only prototype**: Persistence is device-local (`localStorage` + `IndexedDB`). The 200-student audience, demo role switch, upload failure toggle, and seeded prior-download record are explicit demo simulations — no real authentication, concurrent editing, or email delivery exists.
- **Static media & PDFs**: Seeded PDFs and code files generate genuine downloadable blobs; video items display an explicit unavailability notice with transcript text rather than fake playback. External downloaded copies cannot be modified remotely.
- **Visual & Accessibility checks**: `oxlint`, Vite production build, Vitest automated integration & durability tests (`courseflow.test.jsx` + `persistence.test.jsx`), and headless Chrome CDP inspection across desktop (`1440px`, `1366px`, `1920px`), tablet (`768px`, `820px`, `1024px`, `1280px`), and phone (`320px`, `360px`, `390px`, `430px`, `844x390` landscape) pass with zero console errors or horizontal overflow; full manual screen-reader/compliance certification remains outside local prototype scope. Note: official Canvas/Moodle/Blackboard guide links are included on `/design-rationale`, while external annotated screenshots must be supplied separately by the applicant (`frontend/public/research/`).
- **Deployment**: Not deployed to a public URL in this session (no hosting CLI/credentials configured). To deploy to Vercel or Netlify, build `frontend/` (`npm run build`) and deploy `frontend/dist` with SPA fallback routing to `index.html`.
