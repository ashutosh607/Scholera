# Scholera CourseFlow

**Publish once. Find instantly. Stay correct.**

CourseFlow is a university learning workspace for students and professors. It brings course materials, announcements, clarifications, assessments, and study planning into one React application. Its Freshness Layer keeps corrected deadlines and course information consistent across linked resources without rewriting the original files or announcements.

This repository contains a frontend prototype. Demo roles and class analytics are simulated; course data and uploaded files are stored in the current browser.

## Getting started

### Requirements

- Node.js 20.19+ within the 20.x release line, or Node.js 22.12+ (as required by the installed Vite version).
- npm, included with Node.js.
- A modern browser with localStorage and IndexedDB enabled.

Run these commands from the repository root:

```sh
cd frontend
npm ci
npm run dev
```

Open the local URL printed by Vite, normally `http://localhost:5173`. The root route redirects to `/modules`. No backend, database server, account, or environment file is needed for the default demo.

## Features

- **Course materials:** searchable modules, file-type grouping, resource previews and downloads, bookmarks, preparation packs, and professor publishing tools.
- **Freshness Layer:** structured course-information corrections, impact previews, revision history, and student acknowledgements across linked resources and announcements.
- **Announcements and clarifications:** course updates, professor replies, and resource-linked questions.
- **Learning tools:** progress tracking, concept maps, guided practice, recall sessions, and study planning.
- **Assessments:** question authoring/import, question generation, and assessment-taking workflows.
- **Professor insights:** simulated class readiness and student learning progress.
- **Responsive interface:** student and professor views with keyboard-accessible dialogs and reduced-motion support.

## Try the demo

1. Open **Modules** in the seeded **CS201** course and expand a module to browse its materials.
2. Open a resource to inspect its details, preview, and learning actions.
3. Use the **Demo role switch** to enter Professor view and try publishing materials or editing a preparation pack.
4. Correct course information on a resource, then return to Student view to inspect the linked correction notices.
5. Explore announcements, clarifications, learning tools, and assessments from the navigation.
6. Switch to **CS305** to see an empty course. Refresh to check persistence, or use the application's **Reset** control to restore seeded demo data. Reset discards local demo changes.

## Development commands

Run all npm commands inside `frontend/`.

| Command | Purpose |
| --- | --- |
| `npm ci` | Install the dependencies recorded in `package-lock.json` |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Generate the production site in `frontend/dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Run Oxlint |
| `npm test` | Run the Vitest suite once |

Tests use React Testing Library and jsdom. They cover course workflows, persistence, learning progress, corrections, planning, and motion behavior.

## Project structure

```text
frontend/
  public/             Static public assets
  src/
    components/       Feature components and shared UI
    data/             Seeded courses, students, and learning data
    pages/            Route-level views
    services/         Browser file storage and question generation
    store/            Shared course state and persistence
    test/             Automated tests and test setup
    utils/            Learning, progress, search, and formatting logic
    App.jsx           Route definitions
    index.css         Application styles
    main.jsx          Application entry point
  package.json        Scripts and dependencies
  package-lock.json   Reproducible npm dependency versions
  vite.config.js      Build, alias, and test configuration
  vercel.json         SPA fallback configuration
  index.html          HTML entry point
  components.json     UI component tooling configuration
```

The stack includes React 19, React Router 7, Vite 8, Tailwind CSS 4, Lucide icons, dnd-kit, Motion, GSAP, and Lenis. Components share state through `CourseFlowProvider`; `@/` resolves to `frontend/src/`.

## Application routes

| Route | View |
| --- | --- |
| `/modules` | Course materials and preparation packs |
| `/announcements` | Course announcements |
| `/clarifications` | Questions and professor responses |
| `/my-learning` | Student learning progress and practice |
| `/study-plan` | Study planning |
| `/learning-insights` | Professor learning insights |
| `/assessments` | Assessment workflows |
| `/design-rationale` | Product and design rationale |

Navigation and available actions depend on the selected demo role. Unknown routes redirect to `/modules`.

## Data and optional AI configuration

Course state is stored under `scholera_courseflow_v1` in localStorage. Uploaded file bytes are stored in the `scholera_courseflow_files` IndexedDB database. Data is local to the browser and origin; changing the host or port uses a different storage space. Clearing site data removes saved work.

Question generation works without a key using a deterministic demo generator. The current service also contains an optional direct Gemini integration through `VITE_GEMINI_API_KEY`; `VITE_AI_PROVIDER` labels generated-question metadata and defaults to `gemini`. These settings do not provide an OpenAI integration. Failed live generation falls back to demo questions.

Vite exposes `VITE_*` values to the browser bundle. Do not deploy private API credentials through these variables; a production AI integration requires a server-side endpoint. Live provider availability is not verified by the local test suite.

## Production build and hosting

```sh
cd frontend
npm ci
npm run build
npm run preview
```

Deploy `frontend/dist/` to a static host. For Vercel, select `frontend` as the project root, use `npm run build`, and set the output directory to `dist`. The included `vercel.json` rewrites requests to `index.html`. Other hosts need an equivalent SPA fallback so directly opening routes such as `/modules` works.

This is a browser-local prototype: it does not implement real authentication, server-side authorization, shared multi-user persistence, or email delivery. Seeded students and analytics are simulated. Some seeded media use generated downloads or explicit unavailable-preview states. Downloaded external copies cannot be updated remotely after a correction.
