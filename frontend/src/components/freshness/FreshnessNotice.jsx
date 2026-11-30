import { useState } from "react";
import { AnimatedAccordion } from "@/components/motion/MotionSystem";
import { CheckCircle2, FilePenLine, History, AlertTriangle, ChevronDown, ChevronUp } from "lucide-react";
import { formatFactDisplayValue, formatTimestamp, isDateFactKind } from "@/utils/format";
import { cn } from "@/lib/utils";

/**
 * Reusable Freshness Layer notice component (Soft Academic & Amber Errata).
 * Variants:
 *  - "row": compact inline notice for module rows, search results, and Prep Packs
 *  - "slip": full academic errata slip rendered above PDF preview/download
 *  - "historical": live current-value notice appended to historical announcements
 */
export function FreshnessNotice({
  variant = "row",
  fact,
  latestChange,
  changes = [],
  page,
  staleInfo,
  author = "Prof. Sharma",
  acknowledgedCorrection = null,
  onAcknowledgeCorrection,
  className,
}) {
  const [showHistory, setShowHistory] = useState(false);

  if (!fact) return null;

  const isCorrected = Boolean(latestChange) && fact.revision > 1;

  if (variant === "row") {
    const shortCurr = formatFactDisplayValue(fact, fact.value, true);
    const shortPrev = latestChange ? formatFactDisplayValue(fact, latestChange.oldValue, true) : "";
    const prefix =
      fact.kind === "deadline"
        ? "Due "
        : fact.kind === "prep_date"
        ? "Prep "
        : fact.kind === "class_date"
        ? "Class "
        : "";

    if (!isCorrected) {
      return (
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-muted)] px-2 py-0.5 text-[13px] font-medium text-[var(--ink)] tabular-nums",
            className
          )}
        >
          <span>
            {prefix}
            {shortCurr}
            {!isDateFactKind(fact.kind) && fact.label ? ` · ${fact.label}` : ""}
          </span>
        </span>
      );
    }

    return (
      <span
        className={cn(
          "inline-flex flex-wrap items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--correction-border)] bg-[var(--correction-bg)] px-2 py-0.5 text-[13px] font-medium text-[var(--correction)] tabular-nums",
          className
        )}
      >
        <FilePenLine className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
        <span>Corrected</span>
        <span aria-hidden="true">·</span>
        <span className="font-semibold text-[var(--primary)]">
          {prefix}
          {shortCurr}
        </span>
        <span className="text-[var(--muted)]">
          (previously {shortPrev})
        </span>
      </span>
    );
  }

  if (variant === "historical") {
    if (!isCorrected) return null;
    return (
      <div
        role="note"
        aria-label="Current course fact update"
        className={cn(
          "mt-3 rounded-[var(--radius-sm)] border border-[var(--correction-border)] bg-[var(--correction-bg)] px-3.5 py-2.5 text-sm",
          className
        )}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-semibold text-[var(--correction)]">
            <FilePenLine className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            <span>Current-value notice ({fact.label})</span>
          </div>
          <span className="text-[13px] font-medium text-[var(--muted)] tabular-nums">
            Updated {formatTimestamp(fact.updatedAt)}
          </span>
        </div>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm tabular-nums">
          <span>
            <span className="text-[var(--muted)]">Previous: </span>
            <span className="text-[var(--ink)]">
              {formatFactDisplayValue(fact, latestChange.oldValue, false)}
            </span>
          </span>
          <span>
            <span className="text-[var(--muted)]">Current: </span>
            <strong className="font-semibold text-[var(--primary)]">
              {formatFactDisplayValue(fact, fact.value, false)}
              {fact.timeLabel ? ` (${fact.timeLabel})` : ""}
            </strong>
          </span>
        </div>
        {latestChange.note && (
          <p className="mt-1 text-[13px] text-[var(--ink)]">{latestChange.note}</p>
        )}
        {(onAcknowledgeCorrection || acknowledgedCorrection) && (
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--correction-border)]/70 pt-2">
            {acknowledgedCorrection ? (
              <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--success)] tabular-nums">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  Correction acknowledged ({formatTimestamp(acknowledgedCorrection.acknowledgedAt)})
                </span>
              </span>
            ) : (
              <button
                type="button"
                onClick={onAcknowledgeCorrection}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-3 py-1.5 text-[13px] font-semibold text-[var(--ink)] hover:bg-[var(--selected)] cursor-pointer"
              >
                <CheckCircle2 className="h-3.5 w-3.5 text-[var(--primary)]" aria-hidden="true" />
                <span>I&apos;ve seen this correction</span>
              </button>
            )}
          </div>
        )}
      </div>
    );
  }

  if (!isCorrected) {
    return (
      <div
        className={cn(
          "rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)] px-4 py-3 text-sm",
          className
        )}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-medium text-[var(--ink)]">{fact.label}</span>
          <span className="font-semibold text-[var(--primary)] tabular-nums">
            {formatFactDisplayValue(fact, fact.value, false)}
            {fact.timeLabel ? ` · ${fact.timeLabel}` : ""}
          </span>
        </div>
        {page && (
          <p className="mt-1 text-[13px] text-[var(--muted)]">
            Referenced on Page {page} of this document.
          </p>
        )}
      </div>
    );
  }

  return (
    <section
      aria-label="Professor correction notice"
      data-freshness-reveal=""
      className={cn(
        "rounded-[var(--radius-md)] border border-[var(--correction-border)] bg-[var(--correction-bg)] p-4 text-sm",
        className
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-semibold text-[var(--correction)]">
          <FilePenLine className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          <span>Professor&apos;s correction</span>
        </div>
        <span className="text-[13px] text-[var(--muted)] tabular-nums">
          Published by {latestChange.actorId || author} · {formatTimestamp(latestChange.publishedAt)}
        </span>
      </div>

      <div className="mt-2.5 grid grid-cols-1 gap-2 rounded-[var(--radius-sm)] border border-[var(--correction-border)] bg-[var(--surface)] px-3 py-2.5 sm:grid-cols-2">
        <div>
          <span className="block text-[13px] font-medium text-[var(--muted)]">
            Previous {fact.kind === "deadline" ? "deadline" : "value"}
          </span>
          <span className="text-sm font-medium text-[var(--ink)] tabular-nums">
            {formatFactDisplayValue(fact, latestChange.oldValue, false)}
          </span>
        </div>
        <div>
          <span className="block text-[13px] font-medium text-[var(--muted)]">
            Current {fact.kind === "deadline" ? "deadline" : "value"}
          </span>
          <span className="text-[15px] font-semibold text-[var(--primary)] tabular-nums">
            {formatFactDisplayValue(fact, fact.value, false)}
            {fact.timeLabel ? ` · ${fact.timeLabel}` : ""}
          </span>
        </div>
      </div>

      {latestChange.note && (
        <p className="mt-2.5 text-sm leading-relaxed text-[var(--ink)]">
          {page && !latestChange.note.toLowerCase().includes(`page ${page}`)
            ? `Page ${page} of the original document contains the previous information. `
            : ""}
          {latestChange.note}
          {latestChange.reason ? ` Reason: ${latestChange.reason}` : ""}
        </p>
      )}

      <p className="mt-2 text-[13px] font-medium text-[var(--ink)]">
        The original PDF file remains unchanged; please follow the current{" "}
        {fact.kind === "deadline" ? "deadline" : "value"} above.
      </p>

      {staleInfo && (
        <div className="mt-2.5 flex items-start gap-2 rounded-[var(--radius-sm)] border border-[var(--correction-border)] bg-[var(--surface)] px-3 py-2 text-[13px] text-[var(--ink)]">
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0 text-[var(--correction)]"
            strokeWidth={2}
            aria-hidden="true"
          />
          <div>
            <p className="font-semibold text-[var(--correction)]">
              1 correction since your recorded download ({formatTimestamp(staleInfo.downloadAt)}
              {staleInfo.illustrative ? " · seeded demo example" : ""})
            </p>
            <p className="mt-0.5 text-[var(--muted)]">
              Your earlier download may contain outdated information. The original PDF was not modified; download again to update your record.
            </p>
          </div>
        </div>
      )}

      {changes.length > 0 && (
        <div className="mt-3">
          <button
            type="button"
            onClick={() => setShowHistory((v) => !v)}
            aria-expanded={showHistory}
            className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--correction)] hover:underline cursor-pointer"
          >
            <History className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {showHistory ? "Hide correction history" : `View correction history (${changes.length})`}
            </span>
            {showHistory ? (
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>

          <AnimatedAccordion open={showHistory}>
            <ul className="mt-2 space-y-1.5 border-t border-[var(--correction-border)] pt-2">
              {changes.map((chg) => (
                <li key={chg.id} className="text-[13px] text-[var(--ink)] tabular-nums">
                  <span className="font-semibold">Rev {chg.revision}:</span>{" "}
                  {formatFactDisplayValue(fact, chg.oldValue, false)} →{" "}
                  <span className="font-semibold text-[var(--primary)]">
                    {formatFactDisplayValue(fact, chg.newValue, false)}
                  </span>{" "}
                  <span className="text-[var(--muted)]">
                    ({formatTimestamp(chg.publishedAt)})
                  </span>
                  {chg.note ? ` — ${chg.note}` : ""}
                </li>
              ))}
            </ul>
          </AnimatedAccordion>
        </div>
      )}

      {(onAcknowledgeCorrection || acknowledgedCorrection) && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--correction-border)] pt-2.5">
          {acknowledgedCorrection ? (
            <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--success)] tabular-nums">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                Correction acknowledged ({formatTimestamp(acknowledgedCorrection.acknowledgedAt)})
              </span>
            </span>
          ) : (
            <button
              type="button"
              onClick={onAcknowledgeCorrection}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-3 py-1.5 text-[13px] font-semibold text-[var(--ink)] hover:bg-[var(--selected)] cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4 text-[var(--primary)]" aria-hidden="true" />
              <span>I&apos;ve seen this correction</span>
            </button>
          )}
        </div>
      )}
    </section>
  );
}
