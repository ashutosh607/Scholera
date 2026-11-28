import {
  Check,
  CheckCircle2,
  Pin,
  Users,
  Edit3,
} from "lucide-react";
import { FileTile } from "@/components/common/FileTile";
import { FreshnessNotice } from "@/components/freshness/FreshnessNotice";
import { Button } from "@/components/ui/button";
import { formatTimestamp } from "@/utils/format";
import { cn } from "@/lib/utils";

const CATEGORY_LABELS = {
  general: "General update",
  material: "New material",
  preparation: "Class preparation",
  deadline_change: "Deadline change",
  cancellation: "Class cancellation",
  rescheduled: "Class rescheduled",
  exam: "Exam preparation",
};

export function AnnouncementItem({
  announcement,
  role = "student",
  isRead = false,
  isAcknowledged = false,
  linkedResources = [],
  unavailableResourceCount = 0,
  linkedFacts = [],
  prepPack = null,
  onToggleRead,
  onToggleAcknowledge,
  onOpenResource,
  onOpenPrepPack,
  onEditDraft,
}) {
  const isDraft = announcement.status === "draft";
  const isCorrection = announcement.category === "deadline_change" || Boolean(announcement.factChangeId);

  return (
    <article
      className={cn(
        "border-b border-[var(--border)] bg-[var(--surface)] px-4 py-4 transition-colors duration-120 last:border-b-0 sm:px-5",
        role === "student" && !isRead && "border-l-[3px] border-l-[var(--primary)]",
        isDraft && "bg-[var(--surface-muted)]/60"
      )}
    >
      {/* Top meta row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {announcement.pinned && (
            <span className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] bg-[var(--selected)] px-2 py-0.5 font-semibold text-[var(--primary)]">
              <Pin className="h-3 w-3" aria-hidden="true" />
              <span>Pinned</span>
            </span>
          )}

          {isCorrection ? (
            <span className="inline-flex items-center rounded-[var(--radius-sm)] border border-[var(--correction-border)] bg-[var(--correction-bg)] px-2 py-0.5 font-semibold text-[var(--correction)]">
              {CATEGORY_LABELS[announcement.category] || "Correction"}
            </span>
          ) : (
            <span className="inline-flex items-center rounded-[var(--radius-sm)] bg-[var(--surface-muted)] px-2 py-0.5 font-medium text-[var(--muted)]">
              {CATEGORY_LABELS[announcement.category] || "Update"}
            </span>
          )}

          {announcement.priority === "important" && !isCorrection && (
            <span className="inline-flex items-center rounded-[var(--radius-sm)] bg-[var(--selected)] px-2 py-0.5 font-semibold text-[var(--primary)]">
              Important
            </span>
          )}

          {isDraft && (
            <span className="inline-flex items-center rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-2 py-0.5 font-semibold text-[var(--muted)]">
              Draft · Hidden from students
            </span>
          )}

          {role === "student" && !isRead && (
            <span className="inline-flex items-center gap-1 font-semibold text-[var(--primary)]">
              <span className="h-2 w-2 rounded-full bg-[var(--primary)]" aria-hidden="true" />
              <span>Unread</span>
            </span>
          )}
        </div>

        <span className="text-xs text-[var(--muted)]">
          {announcement.author} · {formatTimestamp(announcement.publishedAt)}
        </span>
      </div>

      {/* Title & Original Message (immutable wording preserved) */}
      <h3 className="mt-2 text-[18px] font-semibold leading-snug tracking-tight text-[var(--ink)] [overflow-wrap:anywhere]">
        {announcement.title}
      </h3>
      <p className="mt-1.5 max-w-[68ch] whitespace-pre-line text-[15px] leading-relaxed text-[var(--ink)] [overflow-wrap:anywhere]">
        {announcement.message}
      </p>

      {/* Historical announcement current-value notice (if linked fact was corrected AFTER this announcement or is linked to it) */}
      {!announcement.factChangeId &&
        linkedFacts.map((item) => (
          <FreshnessNotice
            key={item.fact.id}
            variant="historical"
            fact={item.fact}
            latestChange={item.latestChange}
          />
        ))}

      {/* Linked Resources & Prep Pack */}
      {(linkedResources.length > 0 || unavailableResourceCount > 0 || prepPack) && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {prepPack && onOpenPrepPack && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onOpenPrepPack(prepPack)}
              className="border-[var(--primary)]/25 bg-[var(--selected)] text-[var(--primary)]"
            >
              <span>Open Prep Pack: {prepPack.title}</span>
            </Button>
          )}
          {linkedResources.map((res) => (
            <button
              key={res.id}
              type="button"
              onClick={() => onOpenResource?.(res)}
              className="inline-flex min-h-9 items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 py-1 text-xs font-medium text-[var(--ink)] hover:border-[var(--border-control)] hover:bg-[var(--selected)] cursor-pointer"
            >
              <FileTile type={res.fileType} size="sm" className="h-6 w-6" />
              <span>{res.title}</span>
            </button>
          ))}
          {unavailableResourceCount > 0 && (
            <span className="inline-flex min-h-9 items-center rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 py-1 text-xs text-[var(--muted)]">
              {unavailableResourceCount}{" "}
              {unavailableResourceCount === 1
                ? "linked material is no longer available"
                : "linked materials are no longer available"}
            </span>
          )}
        </div>
      )}

      {/* Footer actions */}
      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)]/60 pt-3">
        {role === "student" ? (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="ghost"
              size="xs"
              onClick={() => onToggleRead?.(announcement.id, !isRead)}
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isRead ? "Mark as unread" : "Mark as read"}</span>
            </Button>

            {announcement.requiresAcknowledgement && (
              <Button
                variant={isAcknowledged ? "success" : "outline"}
                size="xs"
                onClick={() => onToggleAcknowledge?.(announcement.id)}
                aria-pressed={isAcknowledged}
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isAcknowledged ? "Acknowledged" : "Acknowledge notice"}</span>
              </Button>
            )}
          </div>
        ) : (
          <div className="flex w-full flex-wrap items-center justify-between gap-2 text-xs text-[var(--muted)]">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1 text-[var(--primary)] font-medium">
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {announcement.audienceCount || 200} students with access (demo simulation)
                </span>
              </span>
            </div>

            {isDraft && onEditDraft && (
              <Button variant="outline" size="xs" onClick={() => onEditDraft(announcement)}>
                <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Edit &amp; publish</span>
              </Button>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
