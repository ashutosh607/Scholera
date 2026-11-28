import { ArrowRight } from "lucide-react";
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

  const headingParts = prepPack.title.split("—").map((s) => s.trim());
  const shortTitle = headingParts[0] || prepPack.title;
  const subDetail = headingParts[1] || "";

  return (
    <section
      aria-label="Prepare for next class"
      className="relative flex flex-col justify-between gap-4 rounded-[var(--radius-feature)] border border-[var(--border)] bg-[var(--surface-muted)] px-5 py-4 sm:min-h-[148px] sm:flex-row sm:items-center sm:px-6"
      style={{ boxShadow: "var(--shadow-feature)" }}
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--primary)]">
          <span>Prepare for next class</span>
          {prepFact && (
            <span className="tabular-nums">· {formatShortDate(prepFact.value)}</span>
          )}
        </div>

        <h2 className="mt-1 text-[21px] sm:text-[22px] font-semibold leading-snug tracking-tight text-[var(--ink)]">
          {shortTitle}
        </h2>

        <p className="mt-1 text-sm text-[var(--muted)] tabular-nums">
          {subDetail ? `${subDetail} · ` : ""}
          {totalRequired} {totalRequired === 1 ? "reading" : "readings"} ·{" "}
          {prepPack.estimatedMinutes} min
          {completedCount > 0 ? (
            <span className="font-medium text-[var(--success)]">
              {" "}
              · {completedCount} of {totalRequired} complete
            </span>
          ) : null}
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
          <Button onClick={onOpen} className="gap-1.5">
            <span>View preparation</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </div>

      <div className="hidden shrink-0 sm:block">
        <PrepPackIllustration className="h-28 w-44" />
      </div>
    </section>
  );
}
