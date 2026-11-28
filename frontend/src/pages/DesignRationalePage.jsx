import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

export function DesignRationalePage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          to="/modules"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--primary)] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Modules</span>
        </Link>
        <h1 className="mt-2 font-editorial text-[30px] font-semibold text-[var(--ink)]">
          Design Rationale &amp; Architecture
        </h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Scholera CourseFlow — Creative Academia visual direction &amp; Freshness Layer prototype
        </p>
      </div>

      <section className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
        <h2 className="font-editorial text-[20px] font-semibold text-[var(--ink)]">
          1. Flagship Innovation: Freshness Layer
        </h2>
        <p className="text-sm leading-relaxed text-[var(--ink)]">
          In university courses, a professor often extends a deadline in an announcement while the original Lab PDF still lists the old date on page 2. Students finding the PDF via search or an earlier download miss the update.
        </p>
        <p className="text-sm leading-relaxed text-[var(--ink)]">
          <strong>CourseFlow&apos;s Freshness Layer</strong> normalizes course facts (such as{" "}
          <span className="font-code text-xs">fact-lab7-deadline</span>) and links them to resources, module rows, Prep Packs, and announcements. When a professor corrects a fact, the editor calculates exact linked impact, drafts a template-based companion announcement, and updates all linked student surfaces atomically — while keeping the original PDF bytes and historical announcement wording intact.
        </p>
      </section>

      <section className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
        <h2 className="font-editorial text-[20px] font-semibold text-[var(--ink)]">
          2. Competitor Research &amp; Deliberate Trade-offs
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-[var(--border)] text-xs uppercase text-[var(--muted)]">
                <th className="py-2 pr-4">Platform</th>
                <th className="py-2 pr-4">Pattern Borrowed</th>
                <th className="py-2">Pattern Deliberately Avoided</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              <tr>
                <td className="py-2.5 pr-4 font-semibold">Canvas</td>
                <td className="py-2.5 pr-4">Compact collapsible modules for 15-week semesters</td>
                <td className="py-2.5">Separating file distribution from student communication</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-semibold">Moodle</td>
                <td className="py-2.5 pr-4">Contextual upload directly into a target module</td>
                <td className="py-2.5">Cluttered multi-step forms for a single quick upload</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-semibold">Blackboard</td>
                <td className="py-2.5 pr-4">Clear audience review and publication feedback</td>
                <td className="py-2.5">Disconnected announcement feeds without live fact links</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
        <h2 className="font-editorial text-[20px] font-semibold text-[var(--ink)]">
          3. Visual Direction &amp; Prototype Scope
        </h2>
        <ul className="list-disc pl-5 space-y-1.5 text-sm text-[var(--ink)]">
          <li>
            <strong>Creative Academia (Light-only):</strong> Warm paper (<span className="font-code text-xs">#FAF7F0</span>), white reading surfaces, burnt terracotta (<span className="font-code text-xs">#A5482D</span>) for primary actions, deep teal (<span className="font-code text-xs">#355E58</span>) for current facts &amp; progress, and pale amber (<span className="font-code text-xs">#FFF2D9</span>) exclusively for academic errata/correction slips.
          </li>
          <li>
            <strong>Persistence:</strong> Course metadata, Freshness Layer facts/changes, and student state persist in <span className="font-code text-xs">localStorage</span>; uploaded file blobs persist in <span className="font-code text-xs">IndexedDB</span> across page refreshes.
          </li>
          <li>
            <strong>Simulated Scope:</strong> The 200-student cohort audience, readership counts, and seeded prior download record are clearly labelled demo simulations; production would require server-side authorization, transactions, and notification delivery.
          </li>
        </ul>
      </section>
    </div>
  );
}
