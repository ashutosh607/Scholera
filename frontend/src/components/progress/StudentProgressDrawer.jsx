import { ArrowRight, CheckCircle2, Clock } from "lucide-react";
import { Drawer } from "@/components/common/Drawer";
import { SoftDonutChart } from "@/components/common/SoftDonutChart";
import { HorizontalProgressBar } from "@/components/common/HorizontalProgressBar";
import { FileTile } from "@/components/common/FileTile";
import { Button } from "@/components/ui/button";
import { formatTimestamp } from "@/utils/format";

export function StudentProgressDrawer({
  open,
  onClose,
  course,
  summary,
  moduleRows = [],
  completedMeta = {},
  onJumpToModule,
  onOpenResource,
}) {
  if (!open || !summary) return null;

  const segments = [
    { label: "Marked complete", value: summary.completedCount, color: "#2F3B4B" },
    { label: "Opened, not completed", value: summary.openedIncompleteCount, color: "#B3CCE0" },
    { label: "Not yet opened", value: summary.notOpenedCount, color: "#E5E7EB" },
  ];

  const recentlyCompleted = [...(summary.completedResources || [])]
    .map((res) => ({
      res,
      meta: completedMeta?.[res.id] || null,
    }))
    .sort((a, b) => {
      const tA = a.meta?.completedAt ? new Date(a.meta.completedAt).getTime() : 0;
      const tB = b.meta?.completedAt ? new Date(b.meta.completedAt).getTime() : 0;
      return tB - tA;
    });

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="Your learning progress"
      subtitle={`${course?.code || ""} — ${course?.title || ""}`}
      widthClass="max-w-2xl"
    >
      <div className="space-y-6">
        {summary.emptyDenominator ? (
          <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)] p-5 text-sm text-[var(--muted)]">
            {summary.emptyLabel}
          </div>
        ) : (
          <>
            {/* Overall Summary */}
            <section className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)]/60 p-4 space-y-3">
              <SoftDonutChart
                segments={segments}
                total={summary.totalRequired}
                centerValue={`${summary.percentComplete}%`}
                centerLabel="complete"
                ariaSummary={`${summary.percentComplete}% required completion across ${summary.totalRequired} eligible materials.`}
                size={132}
                strokeWidth={14}
              />
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3 text-[13px] text-[var(--muted)] tabular-nums">
                <span>
                  <strong className="font-semibold text-[var(--ink)]">{summary.completedCount}</strong> of{" "}
                  <strong className="font-semibold text-[var(--ink)]">{summary.totalRequired}</strong>{" "}
                  required materials complete
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {summary.remainingCount === 0
                      ? "0 minutes remaining"
                      : `${summary.remainingMinutes} min estimated remaining${
                          summary.hasMissingTimeEstimates ? " (partial estimate)" : ""
                        }`}
                  </span>
                </span>
              </div>
              {summary.newlyAddedRequiredCount > 0 && (
                <p className="text-[13px] text-[var(--ink)]">
                  {summary.newlyAddedRequiredCount} newly published required{" "}
                  {summary.newlyAddedRequiredCount === 1 ? "material was" : "materials were"} added; previous completions remain intact.
                </p>
              )}
              <p className="text-[12px] leading-relaxed text-[var(--muted)]">
                Opening a material does not mark it complete automatically. Completion tracks self-reported study preparation, not course grades or mastery.
              </p>
            </section>

            {/* Module Completion Grid (Navigable) */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[17px] font-semibold text-[var(--ink)]">
                  Module completion ({moduleRows.length})
                </h3>
                <span className="text-[13px] text-[var(--muted)]">Select a week to open</span>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {moduleRows.map(({ module, progress }) => (
                  <button
                    key={module.id}
                    type="button"
                    onClick={() => {
                      onClose();
                      onJumpToModule?.(module.id);
                    }}
                    className="flex flex-col gap-1.5 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-3 text-left transition-colors hover:border-[var(--border-control)] hover:bg-[var(--surface-muted)]/60 cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13px] font-semibold text-[var(--link)] tabular-nums">
                        Week {String(module.number).padStart(2, "0")}
                      </span>
                      {!progress.emptyDenominator ? (
                        <span className="text-[12px] font-medium text-[var(--ink)] tabular-nums">
                          {progress.completedCount} of {progress.totalRequired} required
                        </span>
                      ) : (
                        <span className="text-[12px] text-[var(--muted)]">No required</span>
                      )}
                    </div>
                    <div className="text-sm font-semibold text-[var(--ink)] line-clamp-1">
                      {module.title}
                    </div>
                    {!progress.emptyDenominator && (
                      <HorizontalProgressBar
                        value={progress.completedCount}
                        max={progress.totalRequired}
                        label={`Week ${module.number} required completion`}
                        color={
                          progress.completedCount === progress.totalRequired
                            ? "var(--success)"
                            : "var(--primary)"
                        }
                        heightClass="h-1.5"
                      />
                    )}
                  </button>
                ))}
              </div>
            </section>

            {/* Unfinished Required Materials */}
            <section className="space-y-2.5">
              <h3 className="text-[17px] font-semibold text-[var(--ink)]">
                Remaining required materials ({summary.unfinishedResources.length})
              </h3>
              {summary.unfinishedResources.length === 0 ? (
                <div className="flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--success)]/30 bg-[var(--success-bg)] px-4 py-3 text-sm font-medium text-[var(--success)]">
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>All required course materials are marked complete.</span>
                </div>
              ) : (
                <div className="divide-y divide-[var(--border)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)]">
                  {summary.unfinishedResources.slice(0, 8).map((res) => (
                    <div
                      key={res.id}
                      className="flex flex-col gap-2 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <FileTile type={res.fileType} size="sm" />
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold text-[var(--ink)]">
                            {res.title}
                          </div>
                          <div className="text-[13px] text-[var(--muted)] tabular-nums">
                            {res.estimatedMinutes ? `${res.estimatedMinutes} min` : "No duration estimate"}
                          </div>
                        </div>
                      </div>
                      <Button
                        variant="outline"
                        size="xs"
                        onClick={() => {
                          onClose();
                          onOpenResource?.(res);
                        }}
                        className="shrink-0 gap-1"
                      >
                        <span>Continue studying</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  ))}
                  {summary.unfinishedResources.length > 8 && (
                    <div className="px-3.5 py-2 text-[13px] text-[var(--muted)]">
                      Showing first 8 of {summary.unfinishedResources.length} remaining items. Select a week above to view all materials.
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* Recently Completed */}
            {recentlyCompleted.length > 0 && (
              <section className="space-y-2.5">
                <h3 className="text-[17px] font-semibold text-[var(--ink)]">
                  Recently completed ({recentlyCompleted.length})
                </h3>
                <div className="divide-y divide-[var(--border)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)]">
                  {recentlyCompleted.slice(0, 6).map(({ res, meta }) => {
                    const updatedSince =
                      meta?.completedVersion && (res.version || 1) > meta.completedVersion;
                    return (
                      <div
                        key={res.id}
                        className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-sm"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <CheckCircle2
                            className="h-4 w-4 shrink-0 text-[var(--success)]"
                            aria-hidden="true"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onOpenResource?.(res);
                            }}
                            className="truncate text-left font-medium text-[var(--link)] hover:underline cursor-pointer"
                          >
                            {res.title}
                          </button>
                          {updatedSince && (
                            <span className="rounded bg-[var(--correction-bg)] px-1.5 py-0.5 text-[12px] font-medium text-[var(--correction)]">
                              Updated v{res.version}
                            </span>
                          )}
                        </div>
                        <span className="text-[13px] text-[var(--muted)] tabular-nums">
                          {meta?.completedAt ? formatTimestamp(meta.completedAt) : "Completed"}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </Drawer>
  );
}
