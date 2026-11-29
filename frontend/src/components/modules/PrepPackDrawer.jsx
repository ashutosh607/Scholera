import { useState } from "react";
import { ArrowRight, CheckCircle2, Circle, Clock } from "lucide-react";
import { Drawer } from "@/components/common/Drawer";
import { FileTile } from "@/components/common/FileTile";
import { HorizontalProgressBar } from "@/components/common/HorizontalProgressBar";
import { FreshnessNotice } from "@/components/freshness/FreshnessNotice";
import { Button } from "@/components/ui/button";
import { useCourseFlow } from "@/store/useCourseFlow";
import { getPrepPackProgressSummary } from "@/utils/progress";
import { buildTimeBudgetStudyPlan, getPublishedClarificationsForResource } from "@/utils/learningRepair";
import { formatFactDate } from "@/utils/format";

export function PrepPackDrawer({
  open,
  onClose,
  prepPack,
  onOpenResource,
  onEditPrepPack,
}) {
  const { state, getLinkedFactsForEntity, toggleComplete } = useCourseFlow();
  const [studyPlannerOpen, setStudyPlannerOpen] = useState(false);
  const [budgetMinutes, setBudgetMinutes] = useState(25);

  if (!prepPack) return null;

  const progress = getPrepPackProgressSummary(state, prepPack);
  const requiredResources = progress.requiredResources || [];
  const optionalResources = progress.optionalResources || [];
  const availableCount = requiredResources.length + optionalResources.length;
  const unavailableCount = Math.max(0, prepPack.resourceIds.length - availableCount);
  const completedRequiredCount = progress.completedCount;

  const prepFact = state.facts.find((f) => f.id === prepPack.prepFactId);
  const linkedFacts = getLinkedFactsForEntity("prepPack", prepPack.id).filter(
    (item) => item.fact.id !== prepPack.prepFactId
  );
  const studyPlan = buildTimeBudgetStudyPlan({
    resources: [...requiredResources, ...optionalResources],
    requiredResourceIds: prepPack.requiredResourceIds || [],
    budgetMinutes,
    state,
  });

  const renderItem = (res) => {
    const isCompleted = state.completedResourceIds.includes(res.id);
    const resFacts = getLinkedFactsForEntity("resource", res.id);
    return (
      <div
        key={res.id}
        className="flex flex-col gap-2 border-b border-[var(--border)] bg-[var(--surface)] py-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex min-w-0 items-start gap-3">
          <button
            type="button"
            onClick={() => toggleComplete(res.id)}
            aria-label={
              isCompleted ? `Unmark ${res.title} as complete` : `Mark ${res.title} as complete`
            }
            aria-pressed={isCompleted}
            className="inline-flex h-11 w-11 items-center justify-center shrink-0 text-[var(--success)] cursor-pointer"
          >
            {isCompleted ? (
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Circle className="h-5 w-5 text-[var(--border-control)]" aria-hidden="true" />
            )}
          </button>
          <FileTile type={res.fileType} size="sm" />
          <div className="min-w-0">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenResource(res);
              }}
              className="text-left text-sm font-semibold text-[var(--ink)] hover:text-[var(--primary)] hover:underline cursor-pointer"
            >
              {res.title}
            </button>
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[13px] text-[var(--muted)] tabular-nums">
              <span>{res.estimatedMinutes ? `${res.estimatedMinutes} min` : res.size}</span>
              <span>·</span>
              <span>{res.size}</span>
            </div>
            {resFacts[0] && (
              <div className="mt-1">
                <FreshnessNotice
                  variant="row"
                  fact={resFacts[0].fact}
                  latestChange={resFacts[0].latestChange}
                />
              </div>
            )}
            {getPublishedClarificationsForResource(state, res.id).length > 0 && (
              <p className="mt-1 text-[12px] font-medium text-[var(--primary)]">
                A professor&apos;s explanation is available for this reading.
              </p>
            )}
          </div>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            onClose();
            onOpenResource(res);
          }}
        >
          Open
        </Button>
      </div>
    );
  };

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={prepPack.title}
      subtitle={prepPack.subtitle}
      headerBadge={
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] bg-[var(--selected)] px-2 py-0.5 text-[13px] font-semibold text-[var(--primary)]">
            Class preparation pack
          </span>
          {prepPack.status === "draft" && (
            <span className="rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-2 py-0.5 text-[12px] font-semibold text-[var(--muted)]">
              Draft · Hidden from students
            </span>
          )}
          {state.role !== "student" && onEditPrepPack && (
            <Button
              variant="outline"
              size="xs"
              onClick={() => {
                onClose();
                onEditPrepPack(prepPack);
              }}
            >
              Edit preparation pack
            </Button>
          )}
        </div>
      }
      widthClass="max-w-xl"
    >
      <div className="space-y-5">
        <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)] p-4 text-sm">
          <p className="leading-relaxed text-[var(--ink)]">{prepPack.instructions}</p>
          <p className="mt-2 text-[13px] text-[var(--muted)]">
            A preparation pack selects key materials for a specific class. Visit the linked module for the complete topic collection and extra references.
          </p>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-[13px] text-[var(--muted)]">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{prepPack.estimatedMinutes} min estimated preparation</span>
              </span>
              {prepFact && (
                <span>
                  Prep target:{" "}
                  <strong className="text-[var(--ink)] tabular-nums">
                    {formatFactDate(prepFact.value)}
                  </strong>
                </span>
              )}
            </div>
            {state.role === "student" && (
              <Button
                variant="outline"
                size="xs"
                onClick={() => setStudyPlannerOpen((prev) => !prev)}
                aria-expanded={studyPlannerOpen}
              >
                {studyPlannerOpen ? "Hide study session plan" : "Plan a study session"}
              </Button>
            )}
          </div>
        </div>

        {state.role === "student" && studyPlannerOpen && (
          <div className="rounded-[var(--radius-md)] border border-[var(--primary)]/30 bg-[var(--selected)] p-3.5 text-sm space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold text-[var(--ink)]">Time-budget study plan</p>
              <div className="flex items-center gap-1.5">
                {[15, 25, 45].map((mins) => (
                  <Button
                    key={mins}
                    variant={budgetMinutes === mins ? "primary" : "outline"}
                    size="xs"
                    onClick={() => setBudgetMinutes(mins)}
                  >
                    {mins} min
                  </Button>
                ))}
              </div>
            </div>
            {studyPlan.allDone ? (
              <p className="text-[13px] text-[var(--success)] font-medium">
                You have completed all required and updated materials in this preparation pack.
              </p>
            ) : (
              <>
                <p className="text-[12px] text-[var(--muted)]">
                  Prioritizing required items and revision updates ({studyPlan.usedMinutes} min planned within {studyPlan.budgetMinutes} min):
                </p>
                <ul className="space-y-1.5">
                  {studyPlan.selected.map((entry) => (
                    <li
                      key={entry.resource.id}
                      className="flex items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-[13px]"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenResource(entry.resource);
                        }}
                        className="text-left font-medium text-[var(--link)] hover:underline cursor-pointer"
                      >
                        {entry.resource.title}
                      </button>
                      <span className="shrink-0 text-[12px] text-[var(--muted)] tabular-nums">
                        {entry.modeLabel} · ~{entry.minutes} min
                      </span>
                    </li>
                  ))}
                </ul>
                {studyPlan.deferred.length > 0 && (
                  <p className="text-[12px] text-[var(--muted)]">
                    Remaining for next session: {studyPlan.deferred.map((d) => d.resource.title).join(", ")}
                  </p>
                )}
              </>
            )}
          </div>
        )}

        {linkedFacts.map((item) => (
          <FreshnessNotice
            key={item.fact.id}
            variant="slip"
            fact={item.fact}
            latestChange={item.latestChange}
            changes={item.changes}
          />
        ))}

        <div className="space-y-3 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-4">
          {progress.emptyDenominator ? (
            <p className="text-sm text-[var(--muted)]">{progress.emptyLabel}</p>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] font-medium">
                <span className="text-[var(--ink)] tabular-nums">
                  {completedRequiredCount} of {requiredResources.length} required readings complete ({progress.percentComplete}%)
                </span>
                <span className="text-[var(--muted)] tabular-nums">
                  {progress.allRequiredComplete
                    ? "0 minutes remaining"
                    : `${progress.remainingMinutes} min remaining${
                        progress.hasMissingTimeEstimates ? " (incomplete estimates)" : ""
                      }`}
                </span>
              </div>
              <HorizontalProgressBar
                value={completedRequiredCount}
                max={requiredResources.length}
                label="Prep Pack required progress"
                color={progress.allRequiredComplete ? "var(--success)" : "var(--primary)"}
                heightClass="h-2"
              />
              {progress.allRequiredComplete ? (
                <div className="flex items-center gap-2 rounded-[var(--radius-sm)] bg-[var(--success-bg)] px-3 py-2 text-[13px] font-medium text-[var(--success)]">
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>All required preparation marked complete.</span>
                </div>
              ) : (
                progress.nextUnfinishedResource && (
                  <div className="flex justify-end pt-1">
                    <Button
                      size="sm"
                      onClick={() => {
                        onClose();
                        onOpenResource(progress.nextUnfinishedResource);
                      }}
                      className="gap-1.5"
                    >
                      <span>Continue preparation</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                  </div>
                )
              )}
            </>
          )}
        </div>

        {requiredResources.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-[13px] font-semibold text-[var(--muted)]">
              Required preparation ({requiredResources.length})
            </h3>
            {requiredResources.map(renderItem)}
          </div>
        )}

        {optionalResources.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[13px] font-semibold text-[var(--muted)]">
              <span>Optional / related ({optionalResources.length})</span>
              <span className="font-normal tabular-nums">
                {progress.completedOptionalCount} of {optionalResources.length} checked
              </span>
            </div>
            {optionalResources.map(renderItem)}
          </div>
        )}

        {unavailableCount > 0 && (
          <div className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-muted)] px-3.5 py-2.5 text-[13px] text-[var(--muted)]">
            {unavailableCount}{" "}
            {unavailableCount === 1
              ? "linked item in this Prep Pack is currently unpublished or removed."
              : "linked items in this Prep Pack are currently unpublished or removed."}
          </div>
        )}
      </div>
    </Drawer>
  );
}
