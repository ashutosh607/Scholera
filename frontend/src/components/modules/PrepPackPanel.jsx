import { ArrowRight, CheckCircle2 } from "lucide-react";
import { PrepPackIllustration } from "@/components/common/AcademicIllustrations";
import { HorizontalProgressBar } from "@/components/common/HorizontalProgressBar";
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
  const remainingMinutes = progress?.remainingMinutes ?? 0;
  const allComplete = Boolean(progress?.allRequiredComplete);
  const nextUnfinished = progress?.nextUnfinishedResource || null;

  return (
    <section
      aria-label="Prepare for your next class"
      className="relative flex flex-col justify-between gap-4 rounded-[var(--radius-feature)] border border-transparent bg-[var(--mist)] px-5 py-4 sm:min-h-[148px] sm:flex-row sm:items-center sm:px-6"
      style={{ boxShadow: "var(--shadow-feature)" }}
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5 text-[13px] font-medium text-[var(--primary)]">
          <span>Prepare for your next class</span>
          {prepFact && (
            <span className="tabular-nums">· {formatShortDate(prepFact.value)}</span>
          )}
        </div>

        <h2 className="mt-1 text-[20px] sm:text-[24px] font-semibold leading-snug tracking-tight text-[var(--ink)]">
          {shortTitle}
        </h2>

        <p className="mt-1 text-sm text-[var(--muted)] tabular-nums">
          {subDetail ? `${subDetail} · ` : ""}
          {totalRequired} {totalRequired === 1 ? "reading" : "readings"} ·{" "}
          {prepPack.estimatedMinutes} min
          {optionalCount > 0 ? ` · ${optionalCount} optional` : ""}
        </p>
        <p className="mt-0.5 text-[13px] text-[var(--muted)]">
          Your professor has selected these materials to help you prepare for the upcoming lecture.
        </p>

        {totalRequired > 0 && (
          <div className="mt-2.5 max-w-sm space-y-1.5">
            <HorizontalProgressBar
              value={completedCount}
              max={totalRequired}
              label="Next class preparation progress"
              color={allComplete ? "var(--success)" : "var(--primary)"}
              heightClass="h-1.5"
            />
            <div className="text-[13px] tabular-nums">
              {allComplete ? (
                <span className="inline-flex items-center gap-1 font-medium text-[var(--success)]">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    All required preparation marked complete ({completedCount} of {totalRequired})
                  </span>
                </span>
              ) : (
                <span className="text-[var(--muted)]">
                  <strong className="font-semibold text-[var(--ink)]">
                    {completedCount} of {totalRequired}
                  </strong>{" "}
                  required complete · {remainingMinutes} min remaining
                  {progress?.hasMissingTimeEstimates ? " (incomplete estimate)" : ""}
                </span>
              )}
            </div>
          </div>
        )}

        {submissionFact && submissionChange && (
          <div className="mt-2">
            <FreshnessNotice
              variant="row"
              fact={submissionFact}
              latestChange={submissionChange}
            />
          </div>
        )}

        <div className="mt-3.5 flex flex-wrap items-center gap-2.5">
          {completedCount > 0 && !allComplete && nextUnfinished && onContinueResource ? (
            <>
              <Button onClick={() => onContinueResource(nextUnfinished)} className="gap-1.5">
                <span>Continue preparation</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
              <Button variant="outline" onClick={onOpen} className="bg-[var(--surface)]">
                <span>Preparation checklist</span>
              </Button>
            </>
          ) : (
            <Button onClick={onOpen} className="gap-1.5">
              <span>View preparation</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          )}
        </div>
      </div>

      <div className="hidden shrink-0 sm:block">
        <PrepPackIllustration className="h-28 w-44" />
      </div>
    </section>
  );
}
