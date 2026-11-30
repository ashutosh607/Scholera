import { Layers, Users } from "lucide-react";

export function ImpactPreview({ impact, className = "" }) {
  if (!impact) return null;

  const summaryParts = [
    `${impact.resourceCount} ${impact.resourceCount === 1 ? "resource" : "resources"}`,
    `${impact.moduleCount} ${impact.moduleCount === 1 ? "module row" : "module rows"}`,
    `${impact.prepPackCount} ${impact.prepPackCount === 1 ? "Prep Pack" : "Prep Packs"}`,
    `${impact.announcementCount} linked ${
      impact.announcementCount === 1 ? "announcement" : "announcements"
    }`,
  ];

  return (
    <div
      data-freshness-reveal=""
      className={`rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)] p-3.5 text-sm ${className}`}
    >
      <div className="flex items-center gap-2 font-semibold text-[var(--ink)]">
        <Layers className="h-4 w-4 text-[var(--primary)]" strokeWidth={1.85} aria-hidden="true" />
        <span>Impact preview — calculated from linked records</span>
      </div>

      <p className="mt-1.5 font-medium text-[var(--ink)]">{summaryParts.join(" · ")}</p>

      <p className="mt-1 text-[13px] text-[var(--muted)]">
        Only content linked to this course fact will be updated. Linked interfaces (Search, Saved materials, Resource Passport preview, and What&apos;s new) update automatically while original PDF files and historical announcement wording stay intact.
      </p>

      <div className="mt-2.5 flex items-center gap-1.5 text-[13px] font-medium text-[var(--primary)]">
        <Users className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
        <span>Audience: {impact.audienceCount} enrolled demo students (simulated)</span>
      </div>
    </div>
  );
}
