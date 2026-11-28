import { PrepPackIllustration } from "@/components/common/AcademicIllustrations";
import { FreshnessNotice } from "@/components/freshness/FreshnessNotice";
import { Button } from "@/components/ui/button";
import { formatShortDate } from "@/utils/format";

export function PrepPackPanel({
  prepPack,
  prepFact,
  submissionFact,
  submissionChange,
  completedCount = 0,
  totalRequired = 0,
  onOpen,
}) {
  if (!prepPack) return null;

  return (
    <section
      aria-label="Prepare for next class"
      className="flex flex-col justify-between gap-4 rounded-[var(--radius-feature)] border border-[var(--border)] bg-[var(--selected)] p-4 sm:flex-row sm:items-center sm:p-5"
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
            Prepare for next class
          </span>
          {prepFact && (
            <span className="text-xs font-medium text-[var(--muted)]">
              · {formatShortDate(prepFact.value)}
            </span>
          )}
        </div>

        <h2 className="mt-1 font-editorial text-[22px] font-semibold leading-snug text-[var(--ink)]">
          {prepPack.title}
        </h2>

        <p className="mt-1 text-sm text-[var(--muted)]">
          {totalRequired} required {totalRequired === 1 ? "reading" : "readings"} ·{" "}
          {prepPack.estimatedMinutes} min
          {completedCount > 0 ? ` · ${completedCount} of ${totalRequired} reviewed` : ""}
        </p>

        {submissionFact && submissionChange && (
          <div className="mt-2">
            <FreshnessNotice
              variant="row"
              fact={submissionFact}
              latestChange={submissionChange}
            />
          </div>
        )}

        <div className="mt-3.5">
          <Button onClick={onOpen}>View preparation</Button>
        </div>
      </div>

      <div className="hidden shrink-0 sm:block">
        <PrepPackIllustration className="h-24 w-28" />
      </div>
    </section>
  );
}
