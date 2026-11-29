import { Link } from "react-router-dom";
import { ArrowLeft, ExternalLink } from "lucide-react";

export function DesignRationalePage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          to="/modules"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--link)] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Modules</span>
        </Link>
        <h1 className="mt-2 text-[28px] sm:text-[32px] font-semibold tracking-tight text-[var(--ink)]">
          Design Rationale, Research &amp; Architecture
        </h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Scholera CourseFlow — Soft Academic visual direction &amp; Freshness Layer prototype
        </p>
      </div>

      {/* 1. Flagship Innovation */}
      <section className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
        <h2 className="text-[19px] font-semibold tracking-tight text-[var(--ink)]">
          1. Flagship Innovation: Freshness Layer
        </h2>
        <p className="text-sm leading-relaxed text-[var(--ink)]">
          Finding the right file is not enough if its information is outdated. A professor often extends a deadline in an announcement while the original Lab PDF still lists the old date on page 2. Students opening the file from search, an older announcement, or an earlier download can miss the extension.
        </p>
        <p className="text-sm leading-relaxed text-[var(--ink)]">
          <strong>CourseFlow&apos;s Freshness Layer</strong> normalizes course facts (such as{" "}
          <code className="rounded bg-[var(--surface-muted)] px-1.5 py-0.5 text-[13px]">
            fact-lab7-deadline
          </code>
          ) and links them to resources, module rows, Prep Packs, and announcements. When a professor corrects a fact, the editor calculates exact linked impact, drafts a template-based companion announcement (explicitly not AI), and commits the fact revision, immutable change event, and companion announcement atomically — while keeping the original PDF bytes and historical announcement prose unchanged.
        </p>
        <p className="text-[13px] text-[var(--muted)]">
          <strong>Bounded research observation:</strong> In the official Canvas, Moodle, Blackboard, Brightspace, and public Scholera documentation reviewed on 28 Nov 2026, we did not find this exact combination of shared linked facts, page-specific PDF errata slips, dependency impact preview, template-drafted correction announcements, and prior-download-request warnings. This is a bounded documentation observation, not a claim that no LMS or plugin can implement similar behavior.
        </p>
      </section>

      {/* 2. Competitor Research */}
      <section className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
        <h2 className="text-[19px] font-semibold tracking-tight text-[var(--ink)]">
          2. Competitor Research (Reviewed 28 Nov 2026)
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-[var(--border)] text-[13px] text-[var(--muted)]">
                <th className="py-2 pr-4 font-semibold">Platform &amp; Source</th>
                <th className="py-2 pr-4 font-semibold">Insight Borrowed</th>
                <th className="py-2 font-semibold">Why It Helps the Task</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              <tr>
                <td className="py-2.5 pr-4 align-top">
                  <div className="font-semibold">Canvas</div>
                  <a
                    href="https://community.instructure.com/en/instructure/kb/articles/660888-how-do-i-use-the-modules-index-page"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[13px] text-[var(--link)] hover:underline"
                  >
                    <span>Modules Index Guide</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </td>
                <td className="py-2.5 pr-4 align-top">
                  Compact collapsible modules with clear publish/draft states
                </td>
                <td className="py-2.5 align-top">
                  Keeps a 15-week / 120-material semester navigable without endless vertical scrolling
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 align-top">
                  <div className="font-semibold">Moodle</div>
                  <a
                    href="https://docs.moodle.org/en/Course_homepage"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[13px] text-[var(--link)] hover:underline"
                  >
                    <span>Course Homepage Docs</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </td>
                <td className="py-2.5 pr-4 align-top">
                  Contextual upload directly inside a target section/module
                </td>
                <td className="py-2.5 align-top">
                  Lets professors drop lecture files straight into Week 8 or Week 14 without a multi-step wizard
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 align-top">
                  <div className="font-semibold">Blackboard</div>
                  <a
                    href="https://help.anthology.com/instructor/en/interact-with-students/announcements.html"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[13px] text-[var(--link)] hover:underline"
                  >
                    <span>Announcements Help</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </td>
                <td className="py-2.5 pr-4 align-top">
                  Unread indicators and explicit audience review before broadcast
                </td>
                <td className="py-2.5 align-top">
                  Gives instructors clarity before publishing updates to 200 students
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="text-sm text-[var(--ink)]">
          <strong>Conventional pattern deliberately avoided:</strong> Separating resource distribution (Modules) from student communication (Announcements). In CourseFlow, professors can publish materials and an optional <strong>Connected Prep Pack</strong> announcement in one step, and fact corrections automatically synchronize both surfaces.
        </p>
        <div className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-muted)] p-3 text-[13px] text-[var(--muted)]">
          <strong className="text-[var(--ink)]">Annotated Competitor Screenshots (Applicant Submission Note):</strong>{" "}
          This repository does not ship captured external Canvas, Moodle, or Blackboard screenshots so no synthetic mockups are fabricated. Before final PDF/link submission, save real annotated captures in{" "}
          <code className="rounded bg-[var(--surface)] px-1 py-0.5 text-[13px] text-[var(--ink)]">
            frontend/public/research/
          </code>{" "}
          or attach them directly alongside the official guide links above.
        </div>
      </section>

      {/* 3. Student & Professor Design Decisions */}
      <section className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
        <h2 className="text-[19px] font-semibold tracking-tight text-[var(--ink)]">
          3. Student &amp; Professor Key Design Decisions
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-sm text-[var(--ink)]">
          <div className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-muted)]/60 p-3.5 space-y-1.5">
            <h3 className="font-semibold text-[var(--ink)]">Student Experience</h3>
            <p className="text-[13px] leading-relaxed text-[var(--muted)]">
              Single search bar across titles, filenames, module topics, and announcements; Resource Passport drawer with in-app PDF viewing, errata banners, and previous/next navigation; Connected Prep Packs separating next-class reading checklists from submission deadlines; and a personal Course Changelog + conditional prior-download stale alerts.
            </p>
          </div>
          <div className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-muted)]/60 p-3.5 space-y-1.5">
            <h3 className="font-semibold text-[var(--ink)]">Professor Experience</h3>
            <p className="text-[13px] leading-relaxed text-[var(--muted)]">
              Contextual per-module and course-wide multi-file upload with external link support, visible progress, simulated failure recovery (retry/exclude/cancel), draft vs published visibility, replace-file versioning, structured Announcement Composer with pre-send 200-student audience review, and atomic Fact Correction impact preview.
            </p>
          </div>
        </div>
      </section>

      {/* 4. Visual Direction, Mobile & Accessibility */}
      <section className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
        <h2 className="text-[19px] font-semibold tracking-tight text-[var(--ink)]">
          4. Visual Direction, Mobile &amp; Accessibility
        </h2>
        <ul className="list-disc pl-5 space-y-1.5 text-sm text-[var(--ink)]">
          <li>
            <strong>Soft Academic (White-first, Light-only):</strong> Pure white reading surfaces (<code className="rounded bg-[var(--surface-muted)] px-1 py-0.5 text-[13px]">#FFFFFF</code>), powder-blue sidebar (<code className="rounded bg-[var(--surface-muted)] px-1 py-0.5 text-[13px]">#B3CCE0</code>), slate navy (<code className="rounded bg-[var(--surface-muted)] px-1 py-0.5 text-[13px]">#2F3B4B</code>) for primary actions &amp; current values, navy (<code className="rounded bg-[var(--surface-muted)] px-1 py-0.5 text-[13px]">#2F3B4B</code>) headings, semantic green (<code className="rounded bg-[var(--surface-muted)] px-1 py-0.5 text-[13px]">#276749</code>) for success/preparation, and pale amber (<code className="rounded bg-[var(--surface-muted)] px-1 py-0.5 text-[13px]">#FFF2D9</code>) reserved for academic errata slips. This palette is our prototype proposal, not verified official Scholera brand guidelines.
          </li>
          <li>
            <strong>Why Student Modules was chosen for phone width (320px / 390px):</strong> A student rushing 20 minutes before class needs immediate search and one-tap access to a single reading or lab handout, without horizontal overflow or decorative banners blocking results.
          </li>
          <li>
            <strong>Accessibility targets:</strong> Semantic landmarks, skip link, keyboard-accessible tabs and Up/Down module reordering (replacing drag-only interactions), `aria-live` upload/publication status, Escape &amp; focus restoration on dialogs/drawers, `prefers-reduced-motion`, 16px mobile search inputs, and color-independent correction labels. Note: these are design/testing targets, not a claim of formal WCAG certification.
          </li>
        </ul>
      </section>

      {/* 5. Trade-offs, Scalability & Limitations */}
      <section className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
        <h2 className="text-[19px] font-semibold tracking-tight text-[var(--ink)]">
          5. Scope Cuts, Scalability &amp; Honest Limitations
        </h2>
        <ul className="list-disc pl-5 space-y-1.5 text-sm text-[var(--ink)]">
          <li>
            <strong>Deliberately deferred:</strong> Predictive cohort models, automated grading pipelines, full semantic/OCR PDF text search, ZIP bundle downloads, automatic accessible-format conversion, additional fact types (room/class time schemas beyond deadline MVP), and real-time multi-user collaboration.
          </li>
          <li>
            <strong>Local persistence &amp; simulation:</strong> Course metadata and Freshness Layer records persist in <code className="rounded bg-[var(--surface-muted)] px-1 py-0.5 text-[13px]">localStorage</code>; uploaded file blobs persist in <code className="rounded bg-[var(--surface-muted)] px-1 py-0.5 text-[13px]">IndexedDB</code>. The 200-student cohort (199 deterministic peers + 1 interactive demo student), role switch, upload failure toggle, and prior-download history are local demo simulations — no real emails are sent and external downloaded files cannot be remotely altered.
          </li>
          <li>
            <strong>Production scalability:</strong> At 200–300+ students, CourseFlow stores one shared resource/fact/change-event record and per-user activity records only where needed. Production deployment would require server-side authentication/authorization, database transactions, optimistic concurrency checks, object storage, and an asynchronous notification queue.
          </li>
          <li>
            <strong>AI usage disclosure:</strong> Product requirements, Freshness Layer workflows, Learning Progress &amp; Class Readiness design, Soft Academic visual direction, and design trade-offs were reviewed and directed by the applicant; AI coding/design assistance was used to synthesize research notes, scaffold React components, and write integration tests.
          </li>
        </ul>
      </section>

      {/* 6. Learning Progress, Class Readiness & Correction Acknowledgements */}
      <section className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
        <h2 className="text-[19px] font-semibold tracking-tight text-[var(--ink)]">
          6. Learning Progress &amp; Class Readiness System
        </h2>
        <p className="text-sm leading-relaxed text-[var(--muted)]">
          CourseFlow extends progress reporting from isolated checkboxes into connected, decision-ready statistics without introducing leaderboards, gamification, or separate analytics dashboards.
        </p>
        <ul className="list-disc pl-5 space-y-1.5 text-sm text-[var(--ink)]">
          <li>
            <strong>Derived single source of truth:</strong> All student completion percentages, module bars, Prep Pack estimates, and 200-student class readiness donuts derive purely from live state (<code className="rounded bg-[var(--surface-muted)] px-1 py-0.5 text-[13px]">utils/progress.js</code>), excluding drafts, hidden modules, deleted items, and other courses from required denominators.
          </li>
          <li>
            <strong>Connected Prep Pack &amp; Version Awareness:</strong> Student progress highlights the next unfinished required preparation reading with estimated time remaining, and surfaces an <code className="rounded bg-[var(--surface-muted)] px-1 py-0.5 text-[13px]">Updated since you completed this material</code> notice in Resource Passport whenever a completed item is replaced with a newer version.
          </li>
          <li>
            <strong>Class Readiness &amp; Freshness Accountability:</strong> Professors inspect mutually exclusive cohort readiness (<code className="rounded bg-[var(--surface-muted)] px-1 py-0.5 text-[13px]">All required complete</code> + <code className="rounded bg-[var(--surface-muted)] px-1 py-0.5 text-[13px]">Partially complete</code> + <code className="rounded bg-[var(--surface-muted)] px-1 py-0.5 text-[13px]">No recorded completion</code> = 200), drill down to any individual student&apos;s read-only view, and track revision-specific student acknowledgements and pre-correction downloads after publishing a Freshness Layer update.
          </li>
        </ul>
      </section>

      {/* 7. How to explore CourseFlow (Guided Walkthrough) */}
      <section className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
        <h2 className="text-[19px] font-semibold tracking-tight text-[var(--ink)]">
          7. How to explore CourseFlow (Guided demo walkthrough)
        </h2>
        <p className="text-sm leading-relaxed text-[var(--muted)]">
          Reviewers can test every Student and Professor workflow end to end using the bottom-left role switcher and course selector:
        </p>
        <ol className="list-decimal pl-5 space-y-1.5 text-sm text-[var(--ink)]">
          <li>
            <strong>Student discovery &amp; completion:</strong> Open Week 08 or search for a filename (<code className="rounded bg-[var(--surface-muted)] px-1 py-0.5 text-[13px]">Lecture_17.pdf</code>) or topic, toggle <code className="rounded bg-[var(--surface-muted)] px-1 py-0.5 text-[13px]">Learning order</code> vs <code className="rounded bg-[var(--surface-muted)] px-1 py-0.5 text-[13px]">Group by type</code> inside an expanded week, then open a resource and toggle <strong>Mark complete</strong>.
          </li>
          <li>
            <strong>Next-class preparation checklist:</strong> Click <strong>View preparation</strong> in the highlighted card or <strong>Preparation checklist</strong> in the overview card to inspect required vs optional items and estimated study time remaining.
          </li>
          <li>
            <strong>Smart upload &amp; purpose separation:</strong> Switch to <strong>Professor view</strong>, click <strong>Upload materials</strong>, drop multiple files, notice automatic format detection paired with an editable <strong>Academic Purpose</strong>, optionally add an initial deadline, and publish or save as draft.
          </li>
          <li>
            <strong>Create or edit a preparation pack:</strong> Use <strong>Create/Edit preparation pack</strong> inside Overview or a module&apos;s <em>Start here</em> box to configure required readings, optional extras, and instructions, and preview the Student checklist before publishing.
          </li>
          <li>
            <strong>Universal Freshness Layer (add or correct deadlines):</strong> Click <strong>Edit deadline</strong> or <strong>More actions → Add deadline / course info</strong> on any resource row (or inside Resource Details) to preview every linked place impacted, publish a revision, and inspect Student acknowledgement + <em>&quot;Updated since downloaded&quot;</em> warnings.
          </li>
          <li>
            <strong>Replace file without breaking links:</strong> Use <strong>Replace file</strong> on an existing resource to upload revision 2 while preserving bookmarks, completions, and announcement links.
          </li>
          <li>
            <strong>Individual progress, class readiness &amp; announcements:</strong> Inspect <strong>View all 15 modules</strong> (Student) or <strong>Inspect student progress</strong> / <strong>View class readiness</strong> (Professor), and post searchable linked announcements in <strong>Announcements</strong>.
          </li>
        </ol>
      </section>

      {/* 8. Academic Learning Repair System */}
      <section className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
        <h2 className="text-[19px] font-semibold tracking-tight text-[var(--ink)]">
          8. Academic Learning Repair System &amp; Evidence Scope
        </h2>
        <p className="text-sm leading-relaxed text-[var(--muted)]">
          The Academic Learning Repair extension closes the loop between material updates, student confusion, targeted instructor clarification, and focused review without adding separate analytics routes or grading pressure.
        </p>
        <ul className="list-disc pl-5 space-y-1.5 text-sm text-[var(--ink)]">
          <li>
            <strong>Revision Delta (Targeted Change Review):</strong> Replaces opaque re-uploads with structured change types, format-aware section/page/timestamp anchors, and cumulative multi-version summaries (e.g., v1 → v3) while keeping original completion history separate from targeted revision review. Grounded in cognitive load reduction (Sweller, 1988,{" "}
            <code className="rounded bg-[var(--surface-muted)] px-1 py-0.5 text-[13px]">10.1207/s15516709cog1202_4</code>).
          </li>
          <li>
            <strong>Private Student Learning Repair Loop:</strong> Inside Resource Details, students can optionally mark understanding (<em>I understand it</em>, <em>I need to review it</em>, or <em>I need clarification</em>) and send contextual clarification requests that remain private to course instructors.
          </li>
          <li>
            <strong>Professor Clarification Workspace:</strong> Deterministically groups difficulty reports by resource, version, normalized section, and category, separating unique student counts from total requests. Professors inspect, curate, publish version-aware clarifications (with optional 1-question ungraded self-checks), or reuse Freshness Layer corrections and file replacements. Informed by formative feedback research (Hattie &amp; Timperley, 2007,{" "}
            <code className="rounded bg-[var(--surface-muted)] px-1 py-0.5 text-[13px]">10.3102/003465430298487</code>).
          </li>
          <li>
            <strong>Personal Revision Queue &amp; Time-Budget Study Mode:</strong> Surfaces deduplicated review tasks inside <em>What&apos;s new</em> and supports 15 / 25 / 45-minute prioritized preparation sessions inside Prep Packs, supporting self-regulated pacing (Zimmerman, 2002,{" "}
            <code className="rounded bg-[var(--surface-muted)] px-1 py-0.5 text-[13px]">10.1207/s15430421tip4102_2</code>).
          </li>
          <li>
            <strong>Dedicated Clarifications Workspace (<code className="rounded bg-[var(--surface-muted)] px-1 py-0.5 text-[13px]">/clarifications</code>):</strong> Placed directly below Announcements in course navigation, giving students one place to submit general or resource-specific questions, track <em>Awaiting response</em> / <em>Answered</em> / <em>Resolved</em> states, ask follow-ups, and browse course-wide <em>Shared explanations</em> without searching individual modules — while giving professors a structured 200–300 student inbox with deterministic grouping, Freshness Layer / Revision Delta resolution links, and independent student resolution tracking.
          </li>
          <li>
            <strong>Honest prototype limits:</strong> Cohort counts, difficulty submissions, and follow-up tallies operate locally in browser storage (<code className="rounded bg-[var(--surface-muted)] px-1 py-0.5 text-[13px]">scholera_courseflow_v1</code>) without backend authentication, server-side course permissions, or empirical mastery testing. Production deployment requires authenticated student/instructor accounts and server-enforced course isolation.
          </li>
        </ul>
      </section>
    </div>
  );
}
