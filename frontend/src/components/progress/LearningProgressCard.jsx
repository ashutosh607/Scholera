import { formatStudyTime } from "@/utils/overview";
import { ArrowRight } from "lucide-react";
import { HorizontalProgressBar } from "@/components/common/HorizontalProgressBar";
import { Button } from "@/components/ui/button";
import { OverviewAction, OverviewCard, OverviewStats } from "./OverviewCard";

export function LearningProgressCard({ summary, nextStudyResource, onContinueStudying, onOpenDetails }) {
  if (!summary) return null;
  return <OverviewCard title="Your learning progress">
    <p className="text-[12px] leading-snug text-[var(--muted)]">
      Based on published required materials you have marked complete.
    </p>
    {summary.emptyDenominator ? <p className="text-[var(--muted)]">{summary.emptyLabel}</p> : <>
      <div className="flex items-baseline justify-between gap-2">
        <strong className="text-2xl tabular-nums">{summary.percentComplete}%</strong>
        <span className="text-[var(--muted)] tabular-nums">{summary.completedCount} of {summary.totalRequired} required</span>
      </div>
      <HorizontalProgressBar value={summary.completedCount} max={summary.totalRequired} label="Course required materials progress" />
      <OverviewStats items={[["Completed", summary.completedCount], ["In progress", summary.openedIncompleteCount], ["Not started", summary.notOpenedCount]]} />
      <p className="text-[var(--muted)] tabular-nums">{summary.totalRequired} eligible required materials</p>
      <p>{summary.remainingCount === 0 ? "All required materials marked complete" : <>
        {summary.remainingMinutes > 0 ? `${formatStudyTime(summary.remainingMinutes)} estimated remaining` : "Study time not estimated"}
        {summary.hasMissingTimeEstimates && summary.remainingMinutes > 0 && <span className="block text-[var(--muted)]">Remaining time estimate is incomplete (some items lack study time).</span>}
      </>}</p>
      {summary.newlyAddedRequiredCount > 0 && <p className="text-[var(--muted)]">{summary.newlyAddedRequiredCount} new required materials added; previous completions preserved.</p>}
    </>}
    {nextStudyResource && <Button className="w-full justify-between" onClick={() => onContinueStudying(nextStudyResource)}>
      Continue studying <ArrowRight className="h-4 w-4" aria-hidden="true" />
    </Button>}
    <OverviewAction onClick={onOpenDetails}>View detailed progress</OverviewAction>
  </OverviewCard>;
}
