import { ArrowRight, ChevronDown, Users } from "lucide-react";
import { SoftDonutChart } from "@/components/common/SoftDonutChart";
import { Button } from "@/components/ui/button";

export function ClassReadinessCard({
  targets = [],
  selectedTargetKey,
  onSelectTargetKey,
  readiness,
  onOpenRoster,
  compactCollapsible = false,
}) {
  if (!readiness) return null;

  const segments = [
    { label: "All required complete", value: readiness.completeCount, color: "#2F3B4B" },
    { label: "Partially complete", value: readiness.partialCount, color: "#B3CCE0" },
    { label: "No recorded completion", value: readiness.noneCount, color: "#E5E7EB" },
  ];

  const ariaSummary = readiness.emptyDenominator
    ? readiness.emptyLabel
    : `Class readiness for ${readiness.totalStudents} simulated students: ${readiness.completeCount} completed all required materials, ${readiness.partialCount} partially complete, ${readiness.noneCount} with no recorded completion.`;

  const bodyContent = (
    <div className="space-y-3">
      {targets.length > 0 && (
        <div>
          <label
            htmlFor={compactCollapsible ? "readiness-target-mobile" : "readiness-target-desktop"}
            className="block text-[12px] font-medium text-[var(--muted)]"
          >
            Focus area (Prep Pack or module)
          </label>
          <select
            id={compactCollapsible ? "readiness-target-mobile" : "readiness-target-desktop"}
            value={selectedTargetKey}
            onChange={(e) => onSelectTargetKey(e.target.value)}
            className="mt-1 h-9 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-2.5 text-[13px] text-[var(--ink)]"
          >
            {targets.map((t) => (
              <option key={t.key} value={t.key}>
                {t.label}
              </option>
            ))}
          </select>
        </div>
      )}

      {readiness.emptyDenominator ? (
        <p className="text-[13px] text-[var(--muted)]">{readiness.emptyLabel}</p>
      ) : (
        <>
          <SoftDonutChart
            segments={segments}
            total={readiness.totalStudents}
            centerValue={`${readiness.completePercent}%`}
            centerLabel={`${readiness.totalStudents} students`}
            ariaSummary={ariaSummary}
            size={112}
            strokeWidth={12}
            layout={compactCollapsible ? "row" : "col"}
          />
          <p className="text-[12px] text-[var(--muted)]">
            Simulated cohort ({readiness.totalStudents} enrolled; includes interactive demo student).
          </p>
        </>
      )}

      <div className="flex flex-wrap items-center gap-2 pt-0.5">
        <Button
          size="sm"
          variant="outline"
          onClick={() => onOpenRoster("overview")}
          className="w-full justify-between"
        >
          <span>View student progress</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );

  if (compactCollapsible) {
    return (
      <details className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)]">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-3.5 py-2.5 text-[14px] font-semibold text-[var(--ink)] [&::-webkit-details-marker]:hidden">
          <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
            <Users className="h-4 w-4 shrink-0 text-[var(--primary)]" aria-hidden="true" />
            <span>Class readiness</span>
            {!readiness.emptyDenominator ? (
              <span className="text-[13px] font-medium text-[var(--muted)] tabular-nums">
                · {readiness.completeCount} ready · {readiness.partialCount} partial ·{" "}
                {readiness.noneCount} unstarted ({readiness.totalStudents} simulated)
              </span>
            ) : (
              <span className="text-[13px] font-medium text-[var(--muted)]">
                · {readiness.emptyLabel}
              </span>
            )}
          </div>
          <ChevronDown className="h-4 w-4 shrink-0 text-[var(--muted)]" aria-hidden="true" />
        </summary>
        <div className="border-t border-[var(--border)] px-3.5 py-3.5">{bodyContent}</div>
      </details>
    );
  }

  return (
    <section
      aria-label="Class readiness summary"
      className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-4"
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[17px] font-semibold leading-snug text-[var(--ink)]">
          Class readiness
        </h3>
        <Users className="h-4 w-4 shrink-0 text-[var(--muted)]" aria-hidden="true" />
      </div>
      <div className="mt-3">{bodyContent}</div>
    </section>
  );
}
