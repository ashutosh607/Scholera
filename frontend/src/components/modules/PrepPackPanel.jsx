import { ArrowRight, CheckCircle2 } from "lucide-react";
import { SoftDonutChart } from "@/components/common/SoftDonutChart";
import { FreshnessNotice } from "@/components/freshness/FreshnessNotice";
import { Button } from "@/components/ui/button";
import { formatShortDate } from "@/utils/format";

export function PrepPackPanel({
  prepPack,
  prepFact,
  submissionFact,
  submissionChange,
  progress,
  onOpen,
  onContinueResource,
}) {
  if (!prepPack) return null;

  const headingParts = prepPack.title.split("—").map((s) => s.trim());
  const shortTitle = headingParts[0] || prepPack.title;
  const subDetail = headingParts[1] || "";

  const totalRequired = progress?.totalRequired ?? 0;
  const optionalCount = progress?.optionalResources?.length ?? 0;
  const completedCount = progress?.completedCount ?? 0;
  const percentComplete = progress?.percentComplete ?? 0;
  const remainingMinutes = progress?.remainingMinutes ?? 0;
  const allComplete = Boolean(progress?.allRequiredComplete);
  const nextUnfinished = progress?.nextUnfinishedResource || null;

  return (
    <section
      aria-label="Prepare for your next class"
      className="grid grid-cols-1 gap-4 rounded-[var(--radius-feature)] border border-[var(--powder)] bg-[var(--soft-blue)] p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:px-5 sm:py-4"
      style={{ boxShadow: "var(--shadow-feature)" }}
    >
      {/* Left column: topic, reading info, and primary CTA */}
      <div className="min-w-0 space-y-2">
        <div className="flex flex-wrap items-center gap-1.5 text-[12px] font-semibold text-[var(--accent)]">
          <span>Prepare for your next class</span>
          {prepFact && (
            <span className="text-[var(--body)] font-medium tabular-nums">
              · {formatShortDate(prepFact.value)}
            </span>
          )}
        </div>

        <div>
          <h2 className="text-[19px] sm:text-[20px] font-semibold leading-snug tracking-tight text-[var(--ink)]">
            {shortTitle}
          </h2>
          <p className="mt-0.5 text-[13.5px] text-[var(--body)] tabular-nums">
            {subDetail ? `${subDetail} · ` : ""}
            {totalRequired} {totalRequired === 1 ? "reading" : "readings"} ·{" "}
            {prepPack.estimatedMinutes} min
            {optionalCount > 0 ? ` · ${optionalCount} optional` : ""}
          </p>
        </div>

        {submissionFact && submissionChange && (
          <div className="pt-0.5">
            <FreshnessNotice
              variant="row"
              fact={submissionFact}
              latestChange={submissionChange}
            />
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          {completedCount > 0 && !allComplete && nextUnfinished && onContinueResource ? (
            <>
              <Button variant="accent" size="sm" onClick={() => onContinueResource(nextUnfinished)} className="gap-1.5">
                <span>Continue preparation</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
              <Button size="sm" variant="outline" onClick={onOpen} className="bg-[var(--surface)] border-[var(--powder)]">
                <span>Preparation checklist</span>
              </Button>
            </>
          ) : (
            <Button variant="accent" size="sm" onClick={onOpen} className="gap-1.5">
              <span>View preparation</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          )}
        </div>
      </div>

      {/* Right column: circular progress indicator + remaining preparation info */}
      {totalRequired > 0 && (
        <div className="flex items-center gap-3.5 rounded-[var(--radius-md)] border border-[var(--powder)]/80 bg-[var(--surface)] px-4 py-3 sm:min-w-[232px]">
          <SoftDonutChart
            size={64}
            strokeWidth={6}
            showLegend={false}
            centerValue={`${percentComplete}%`}
            ariaSummary={`${completedCount} of ${totalRequired} required preparation items complete (${percentComplete}%)`}
            total={totalRequired}
            segments={[
              {
                label: "Completed",
                value: completedCount,
                color: allComplete ? "var(--success)" : "var(--accent)",
              },
            ]}
          />
          <div className="min-w-0 space-y-0.5 text-[12.5px] tabular-nums">
            {allComplete ? (
              <>
                <div className="inline-flex items-center gap-1 font-semibold text-[var(--success)]">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>All required preparation marked complete</span>
                </div>
                <p className="text-[var(--muted)]">
                  ({completedCount} of {totalRequired})
                </p>
              </>
            ) : (
              <>
                <div className="font-semibold text-[var(--ink)]">
                  {completedCount} of {totalRequired} required
                </div>
                <p className="text-[var(--muted)]">
                  {remainingMinutes} min remaining
                  {progress?.hasMissingTimeEstimates ? " (est.)" : ""}
                </p>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
