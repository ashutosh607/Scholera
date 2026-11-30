import { AnimatedNumber } from "@/components/motion/MotionSystem";
import { formatStudyTime } from "@/utils/overview";
import { ArrowRight } from "lucide-react";
import { HorizontalProgressBar } from "@/components/common/HorizontalProgressBar";
import { Button } from "@/components/ui/button";
import { OverviewAction, OverviewCard } from "./OverviewCard";

const formatAnimatedStudyTime = value => formatStudyTime(Math.round(value));

export function LearningProgressCard({
  summary,
  understanding,
  nextStudyResource,
  onContinueStudying,
  onOpenDetails,
}) {
  if (!summary) return null;
  const allComplete = summary.remainingCount === 0 && !summary.emptyDenominator;

  return (
    <OverviewCard title="Learning progress">
      {summary.emptyDenominator ? (
        <p className="text-[var(--muted)]">{summary.emptyLabel}</p>
      ) : (
        <>
          <div className="flex items-baseline justify-between gap-2">
            <strong className="text-[26px] font-bold tracking-tight tabular-nums text-[var(--ink)]">
              <AnimatedNumber value={summary.percentComplete} suffix="%" duration={0.8} />
            </strong>
            <span className="text-[12.5px] font-medium text-[var(--muted)] tabular-nums">
              {summary.completedCount} of {summary.totalRequired} required
            </span>
          </div>

          <HorizontalProgressBar
            value={summary.completedCount}
            max={summary.totalRequired}
            label="Course required materials progress"
            color={allComplete ? "var(--success)" : "var(--accent)"}
            heightClass="h-1.5"
          />

          {/* Meaningful coloured status counts */}
          <dl className="grid grid-cols-3 gap-2 border-y border-[var(--border)]/70 py-2.5 text-center">
            <div>
              <dd className="text-[16px] font-semibold tabular-nums text-[var(--success)]">
                <AnimatedNumber value={summary.completedCount} duration={0.8} />
              </dd>
              <dt className="text-[11.5px] text-[var(--muted)]">Completed</dt>
            </div>
            <div className="border-x border-[var(--border)]/70">
              <dd className="text-[16px] font-semibold tabular-nums text-[var(--accent)]">
                <AnimatedNumber value={summary.openedIncompleteCount} />
              </dd>
              <dt className="text-[11.5px] text-[var(--muted)]">In progress</dt>
            </div>
            <div>
              <dd className="text-[16px] font-semibold tabular-nums text-[var(--muted)]">
                <AnimatedNumber value={summary.notOpenedCount} />
              </dd>
              <dt className="text-[11.5px] text-[var(--muted)]">Not started</dt>
            </div>
          </dl>

          <div className="space-y-0.5 text-[12.5px]">
            <p className="text-[var(--body)] font-medium">
              {allComplete
                ? "All required materials marked complete"
                : summary.remainingMinutes > 0
                ? <><AnimatedNumber value={summary.remainingMinutes} formatter={formatAnimatedStudyTime} /> estimated remaining</>
                : "Study time not estimated"}
            </p>
            <p className="text-[12px] text-[var(--muted)] tabular-nums">
              {summary.totalRequired} eligible required materials
            </p>
            {summary.hasMissingTimeEstimates && summary.remainingMinutes > 0 && (
              <p className="text-[11.5px] text-[var(--muted)]">
                Some items lack study time estimates.
              </p>
            )}
            {summary.newlyAddedRequiredCount > 0 && (
              <p className="text-[11.5px] text-[var(--accent)]">
                {summary.newlyAddedRequiredCount} new required materials added.
              </p>
            )}
          </div>

          {understanding && understanding.totalConcepts > 0 && (
            <div className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-muted)]/60 p-2.5 space-y-1.5 text-[12px]">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-[var(--body)]">Demonstrated understanding</span>
                <span className="font-semibold tabular-nums text-[var(--success)]">
                  <AnimatedNumber value={understanding.demonstratedPercent} suffix="%" /> ({understanding.demonstratedCount}/{understanding.totalConcepts})
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 text-[11.5px] text-[var(--muted)]">
                <span>Recently verified (7d): <AnimatedNumber value={understanding.recentlyVerifiedCount} /></span>
                <span>Not assessed: <AnimatedNumber value={understanding.notAssessedCount} /></span>
              </div>
            </div>
          )}
        </>
      )}

      {nextStudyResource && (
        <Button
          variant="accent"
          size="sm"
          className="w-full justify-between"
          onClick={() => onContinueStudying(nextStudyResource)}
        >
          <span>Continue studying</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      )}
      <OverviewAction onClick={onOpenDetails}>View detailed progress</OverviewAction>
    </OverviewCard>
  );
}
