import { ArrowRight, BarChart2, ChevronDown } from "lucide-react";
import { SoftDonutChart } from "@/components/common/SoftDonutChart";
import { HorizontalProgressBar } from "@/components/common/HorizontalProgressBar";
import { Button } from "@/components/ui/button";

export function LearningProgressCard({
  summary,
  nextStudyResource,
  onContinueStudying,
  onOpenDetails,
  compactMobile = false,
}) {
  if (!summary) return null;

  const segments = [
    { label: "Completed", value: summary.completedCount, color: "#2F3B4B" },
    { label: "Opened, incomplete", value: summary.openedIncompleteCount, color: "#B3CCE0" },
    { label: "Not yet opened", value: summary.notOpenedCount, color: "#E5E7EB" },
  ];

  const ariaSummary = summary.emptyDenominator
    ? summary.emptyLabel
    : `${summary.percentComplete}% marked complete: ${summary.completedCount} completed, ${summary.openedIncompleteCount} opened but incomplete, ${summary.notOpenedCount} not yet opened out of ${summary.totalRequired} required published materials.`;

  if (compactMobile) {
    return (
      <details className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)]">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-3.5 py-2.5 text-[14px] font-semibold text-[var(--ink)] [&::-webkit-details-marker]:hidden">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span>Your learning progress</span>
              {!summary.emptyDenominator ? (
                <span className="text-[13px] font-medium text-[var(--muted)] tabular-nums">
                  · {summary.completedCount} of {summary.totalRequired} required ({summary.percentComplete}%)
                </span>
              ) : (
                <span className="text-[13px] font-medium text-[var(--muted)]">
                  · {summary.emptyLabel}
                </span>
              )}
            </div>
            {!summary.emptyDenominator && (
              <HorizontalProgressBar
                value={summary.completedCount}
                max={summary.totalRequired}
                label="Course required materials progress"
                heightClass="mt-1.5 h-1.5"
              />
            )}
          </div>
          <ChevronDown className="h-4 w-4 shrink-0 text-[var(--muted)]" aria-hidden="true" />
        </summary>
        <div className="border-t border-[var(--border)] px-3.5 py-3.5 space-y-3">
          {summary.emptyDenominator ? (
            <p className="text-sm text-[var(--muted)]">{summary.emptyLabel}</p>
          ) : (
            <>
              <SoftDonutChart
                segments={segments}
                total={summary.totalRequired}
                centerValue={`${summary.percentComplete}%`}
                centerLabel="complete"
                ariaSummary={ariaSummary}
                size={112}
                strokeWidth={12}
              />
              {summary.newlyAddedRequiredCount > 0 && (
                <p className="text-[13px] text-[var(--muted)]">
                  {summary.newlyAddedRequiredCount} new required{" "}
                  {summary.newlyAddedRequiredCount === 1 ? "material" : "materials"} added; prior completions preserved.
                </p>
              )}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {nextStudyResource && (
                  <Button
                    size="sm"
                    onClick={() => onContinueStudying?.(nextStudyResource)}
                    className="gap-1.5"
                  >
                    <span>Continue studying</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                )}
                <Button variant="outline" size="sm" onClick={onOpenDetails}>
                  View detailed progress
                </Button>
              </div>
            </>
          )}
        </div>
      </details>
    );
  }

  return (
    <section
      aria-label="Your learning progress"
      className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-4"
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[17px] font-semibold leading-snug text-[var(--ink)]">
          Your learning progress
        </h3>
        <BarChart2 className="h-4 w-4 shrink-0 text-[var(--muted)]" aria-hidden="true" />
      </div>

      {summary.emptyDenominator ? (
        <p className="mt-2.5 text-[13px] text-[var(--muted)]">{summary.emptyLabel}</p>
      ) : (
        <div className="mt-3 space-y-3">
          <SoftDonutChart
            segments={segments}
            total={summary.totalRequired}
            centerValue={`${summary.percentComplete}%`}
            centerLabel="complete"
            ariaSummary={ariaSummary}
            size={104}
            strokeWidth={11}
            layout="col"
          />

          <div className="border-t border-[var(--border)] pt-2.5 text-[13px] text-[var(--muted)] tabular-nums">
            {summary.totalRequired} eligible required materials ·{" "}
            {summary.remainingCount === 0 ? (
              <span className="font-medium text-[var(--success)]">All marked complete</span>
            ) : (
              <span>
                {summary.remainingMinutes} min remaining
                {summary.hasMissingTimeEstimates ? " (+ unestimated)" : ""}
              </span>
            )}
          </div>

          {summary.newlyAddedRequiredCount > 0 && (
            <p className="rounded-[var(--radius-sm)] bg-[var(--surface-muted)] px-2.5 py-1.5 text-[12px] text-[var(--muted)]">
              {summary.newlyAddedRequiredCount} new required{" "}
              {summary.newlyAddedRequiredCount === 1 ? "item" : "items"} added — previous completions preserved.
            </p>
          )}

          <div className="flex flex-col gap-2 pt-0.5">
            {nextStudyResource && (
              <Button
                size="sm"
                onClick={() => onContinueStudying?.(nextStudyResource)}
                className="w-full justify-between"
              >
                <span>Continue studying</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            )}
            <button
              type="button"
              onClick={onOpenDetails}
              className="inline-flex min-h-9 items-center justify-between text-[13px] font-semibold text-[var(--link)] hover:underline cursor-pointer"
            >
              <span>View detailed progress</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
