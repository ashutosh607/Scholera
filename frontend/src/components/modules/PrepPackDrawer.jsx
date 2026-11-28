import { CheckCircle2, Circle, Clock } from "lucide-react";
import { Drawer } from "@/components/common/Drawer";
import { FileTile } from "@/components/common/FileTile";
import { FreshnessNotice } from "@/components/freshness/FreshnessNotice";
import { Button } from "@/components/ui/button";
import { useCourseFlow } from "@/store/useCourseFlow";
import { formatFactDate } from "@/utils/format";

export function PrepPackDrawer({ open, onClose, prepPack, onOpenResource }) {
  const { state, getLinkedFactsForEntity, toggleComplete } = useCourseFlow();

  if (!prepPack) return null;

  const packResources = prepPack.resourceIds
    .map((id) => state.resources.find((r) => r.id === id && r.status === "published"))
    .filter(Boolean);
  const unavailableCount = Math.max(0, prepPack.resourceIds.length - packResources.length);

  const requiredSet = new Set(prepPack.requiredResourceIds || []);
  const requiredResources = packResources.filter((r) => requiredSet.has(r.id));
  const optionalResources = packResources.filter((r) => !requiredSet.has(r.id));

  const completedRequiredCount = requiredResources.filter((r) =>
    state.completedResourceIds.includes(r.id)
  ).length;

  const prepFact = state.facts.find((f) => f.id === prepPack.prepFactId);
  const linkedFacts = getLinkedFactsForEntity("prepPack", prepPack.id).filter(
    (item) => item.fact.id !== prepPack.prepFactId
  );

  const renderItem = (res) => {
    const isCompleted = state.completedResourceIds.includes(res.id);
    const resFacts = getLinkedFactsForEntity("resource", res.id);
    return (
      <div
        key={res.id}
        className="flex flex-col gap-2 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-3 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex min-w-0 items-start gap-3">
          <button
            type="button"
            onClick={() => toggleComplete(res.id)}
            aria-label={
              isCompleted ? `Unmark ${res.title} as complete` : `Mark ${res.title} as complete`
            }
            aria-pressed={isCompleted}
            className="mt-0.5 shrink-0 text-[var(--success)] cursor-pointer"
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
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[var(--muted)] tabular-nums">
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
        <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] bg-[var(--selected)] px-2 py-0.5 text-xs font-semibold text-[var(--primary)]">
          Class Preparation Pack
        </span>
      }
      widthClass="max-w-xl"
    >
      <div className="space-y-5">
        <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)] p-4 text-sm">
          <p className="leading-relaxed text-[var(--ink)]">{prepPack.instructions}</p>
          <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-[var(--muted)]">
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
        </div>

        {linkedFacts.map((item) => (
          <FreshnessNotice
            key={item.fact.id}
            variant="slip"
            fact={item.fact}
            latestChange={item.latestChange}
            changes={item.changes}
          />
        ))}

        <div>
          <div className="flex items-center justify-between text-xs font-medium text-[var(--muted)]">
            <span>Voluntary preparation checklist</span>
            <span className="font-semibold text-[var(--success)] tabular-nums">
              {completedRequiredCount} of {requiredResources.length} required checked
            </span>
          </div>
          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[var(--surface-muted)] border border-[var(--border)]">
            <div
              className="h-full bg-[var(--success)] transition-all duration-200"
              style={{
                width:
                  requiredResources.length > 0
                    ? `${Math.round((completedRequiredCount / requiredResources.length) * 100)}%`
                    : "0%",
              }}
            />
          </div>
        </div>

        {requiredResources.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-[var(--muted)]">
              Required preparation ({requiredResources.length})
            </h3>
            {requiredResources.map(renderItem)}
          </div>
        )}

        {optionalResources.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-[var(--muted)]">
              Optional / related ({optionalResources.length})
            </h3>
            {optionalResources.map(renderItem)}
          </div>
        )}

        {unavailableCount > 0 && (
          <div className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-muted)] px-3.5 py-2.5 text-xs text-[var(--muted)]">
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
