import { useMotionReduced } from "@/components/motion/preferences";
import { AnimatedAccordion } from "@/components/motion/MotionSystem";
import { motion, useIsPresent } from "motion/react";
import { useState } from "react";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Pin,
  Users,
  Edit3,
} from "lucide-react";
import { FileTile } from "@/components/common/FileTile";
import { HorizontalProgressBar } from "@/components/common/HorizontalProgressBar";
import { FreshnessNotice } from "@/components/freshness/FreshnessNotice";
import { Button } from "@/components/ui/button";
import { formatFactDate, formatTimestamp } from "@/utils/format";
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
  stats = null,
  correctionInfo = null,
  impact = null,
  acknowledgedCorrections = {},
  onToggleRead,
  onToggleAcknowledge,
  onAcknowledgeCorrection,
  onOpenCorrectionStats,
  onOpenResource,
  onOpenPrepPack,
  onEditDraft,
}) {
  const [showStatsDetails, setShowStatsDetails] = useState(false);
  const present = useIsPresent();
  const reduced = useMotionReduced();
  const isDraft = announcement.status === "draft";
  const isCorrection = announcement.category === "deadline_change" || Boolean(announcement.factChangeId);

  const isPinnedOrImportant = announcement.pinned || announcement.priority === "important";

  return (
    <motion.article initial={false} exit={{ opacity: 0, height: 0, transition: { duration: reduced ? 0 : .16 } }} inert={!present ? true : undefined} aria-hidden={!present ? true : undefined} data-motion-item={announcement.id}
      id={`announcement-${announcement.id}`}
      className={cn(
        "scroll-mt-20 rounded-[var(--radius-feature)] border px-5 py-5 sm:px-6 sm:py-6 transition-colors duration-150",
        isDraft
          ? "border-[var(--border)] bg-[var(--surface-muted)]/70"
          : isPinnedOrImportant
          ? "border-[var(--powder)] bg-[var(--soft-blue)]/50"
          : "border-[var(--border)] bg-[var(--surface)]",
        role === "student" && !isRead && !isDraft && "border-l-[3px] border-l-[var(--accent)]",
        role === "student" && isAcknowledged && !isPinnedOrImportant && "opacity-90"
      )}
      style={{ boxShadow: "var(--shadow-feature)" }}
    >
      {/* Top meta row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-[12.5px]">
          {announcement.pinned && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--soft-blue)] border border-[var(--powder)] px-2.5 py-0.5 font-semibold text-[var(--accent)]">
              <Pin className="h-3 w-3" aria-hidden="true" />
              <span>Pinned</span>
            </span>
          )}

          {isCorrection ? (
            <span className="inline-flex items-center rounded-full border border-[var(--correction-border)] bg-[var(--correction-bg)] px-2.5 py-0.5 font-semibold text-[var(--correction)]">
              {CATEGORY_LABELS[announcement.category] || "Correction"}
            </span>
          ) : (
            <span className="inline-flex items-center rounded-full bg-[var(--surface-muted)] px-2.5 py-0.5 font-medium text-[var(--body)]">
              {CATEGORY_LABELS[announcement.category] || "Update"}
            </span>
          )}

          {announcement.priority === "important" && !isCorrection && (
            <span className="inline-flex items-center rounded-full bg-[var(--soft-blue)] px-2.5 py-0.5 font-semibold text-[var(--accent)]">
              Important
            </span>
          )}

          {role === "student" && impact?.badge && (
            <span
              title={impact.reason}
              className={cn(
                "inline-flex items-center rounded-full border px-2.5 py-0.5 font-medium",
                impact.tone === "warning"
                  ? "border-[var(--correction-border)] bg-[var(--correction-bg)] text-[var(--correction)]"
                  : impact.tone === "accent"
                  ? "border-[var(--powder)] bg-[var(--soft-blue)] text-[var(--accent)]"
                  : impact.tone === "success"
                  ? "border-[var(--success)]/30 bg-[var(--success-bg)] text-[var(--success)]"
                  : "border-[var(--border)] bg-[var(--surface-muted)] text-[var(--muted)]"
              )}
            >
              {impact.badge}
            </span>
          )}

          {isDraft && (
            <span className="inline-flex items-center rounded-full border border-[var(--border-control)] bg-[var(--surface)] px-2.5 py-0.5 font-semibold text-[var(--muted)]">
              Draft · Hidden from students
            </span>
          )}

          {role === "student" && !isRead && (
            <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--accent)]">
              <span className="h-2 w-2 rounded-full bg-[var(--accent)]" aria-hidden="true" />
              <span>Unread</span>
            </span>
          )}
        </div>

        <span className="text-[12.5px] text-[var(--muted)]">
          {announcement.author} · {formatTimestamp(announcement.publishedAt)}
        </span>
      </div>

      {/* Title & Original Message (immutable wording preserved) */}
      <h3 className="mt-3 text-[17.5px] sm:text-[18.5px] font-semibold leading-snug tracking-tight text-[var(--ink)] [overflow-wrap:anywhere]">
        {announcement.title}
      </h3>
      <p className="mt-2 max-w-[70ch] whitespace-pre-line text-[14.5px] leading-[1.6] text-[var(--body)] [overflow-wrap:anywhere]">
        {announcement.message}
      </p>

      {(announcement.eventDate || announcement.timeLabel || announcement.location) && (
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-[var(--radius-sm)] bg-[var(--surface-muted)] px-3 py-2 text-[13px] text-[var(--body)]">
          {announcement.eventDate && (
            <span className="font-medium text-[var(--ink)]">{announcement.eventDate}</span>
          )}
          {announcement.timeLabel && <span>{announcement.timeLabel}</span>}
          {announcement.location && <span>{announcement.location}</span>}
        </div>
      )}

      {/* Historical announcement current-value notice (if linked fact was corrected AFTER this announcement or is linked to it) */}
      {linkedFacts.map((item) => (
        <FreshnessNotice
          key={item.fact.id}
          variant={announcement.factChangeId ? "slip" : "historical"}
          fact={item.fact}
          latestChange={item.latestChange}
          acknowledgedCorrection={
            role === "student" && item.latestChange
              ? acknowledgedCorrections?.[item.latestChange.id] || null
              : null
          }
          onAcknowledgeCorrection={
            role === "student" && item.latestChange && onAcknowledgeCorrection
              ? () =>
                  onAcknowledgeCorrection(
                    item.latestChange.id,
                    item.fact.id,
                    item.latestChange.revision
                  )
              : undefined
          }
        />
      ))}

      {/* Linked Resources & Prep Pack */}
      {(linkedResources.length > 0 || unavailableResourceCount > 0 || prepPack) && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {prepPack && onOpenPrepPack && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onOpenPrepPack(prepPack)}
              className="border-transparent bg-[var(--soft-blue)] text-[var(--accent)] hover:bg-[var(--powder)]/60"
            >
              <span>Open Prep Pack: {prepPack.title}</span>
            </Button>
          )}
          {linkedResources.map((res) => (
            <button
              key={res.id}
              type="button"
              onClick={() => onOpenResource?.(res)}
              className="inline-flex min-h-9 items-center gap-2 rounded-[var(--radius-sm)] bg-[var(--surface-muted)] px-3 py-1.5 text-[13px] font-medium text-[var(--ink)] transition-colors duration-150 hover:bg-[var(--soft-blue)] hover:text-[var(--accent)] cursor-pointer"
            >
              <FileTile type={res.fileType} size="sm" className="h-6 w-6" />
              <span>{res.title}</span>
            </button>
          ))}
          {unavailableResourceCount > 0 && (
            <span className="inline-flex min-h-9 items-center rounded-[var(--radius-sm)] bg-[var(--surface-muted)] px-3 py-1.5 text-[13px] text-[var(--muted)]">
              {unavailableResourceCount}{" "}
              {unavailableResourceCount === 1
                ? "linked material is no longer available"
                : "linked materials are no longer available"}
            </span>
          )}
        </div>
      )}

      {/* Footer actions */}
      <div className="mt-4 border-t border-[var(--border)]/60 pt-3.5">
        {role === "student" ? (
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="ghost"
              size="xs"
              onClick={() => onToggleRead?.(announcement.id, !isRead)}
              className="text-[var(--body)] hover:text-[var(--ink)]"
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isRead ? "Mark as unread" : "Mark as read"}</span>
            </Button>

            {announcement.requiresAcknowledgement && (
              <Button
                variant="outline"
                size="xs"
                onClick={() => onToggleAcknowledge?.(announcement.id)}
                aria-pressed={isAcknowledged}
                data-completed={isAcknowledged}
                className={cn(
                  isAcknowledged
                    ? "border-[var(--success)]/25 bg-[var(--success-bg)] text-[var(--success)] hover:bg-[var(--success-bg)]/80"
                    : "border-[var(--border-control)] text-[var(--ink)] hover:bg-[var(--soft-blue)] hover:border-[var(--powder)] hover:text-[var(--accent)]"
                )}
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isAcknowledged ? "Acknowledged" : "Acknowledge notice"}</span>
              </Button>
            )}
          </div>
        ) : (
          <div className="space-y-2.5 text-[13px] text-[var(--muted)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 tabular-nums">
                <span className="inline-flex items-center gap-1.5 font-medium text-[var(--primary)]">
                  <Users className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {stats?.audienceCount ?? announcement.audienceCount ?? 200} students with access
                  </span>
                </span>
                {!isDraft && stats && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{stats.uniqueOpenCount} unique opens</span>
                    {announcement.requiresAcknowledgement && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>
                          {stats.acknowledgedCount} of {stats.audienceCount} acknowledged
                        </span>
                      </>
                    )}
                    {stats.prepPackReadiness && !stats.prepPackReadiness.emptyDenominator && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>
                          {stats.prepPackReadiness.completeCount} of{" "}
                          {stats.prepPackReadiness.totalStudents} Prep Pack ready
                        </span>
                      </>
                    )}
                    {correctionInfo?.stats && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-[var(--correction)]">
                          {correctionInfo.stats.acknowledgedCount} of{" "}
                          {correctionInfo.stats.totalStudents} saw correction
                        </span>
                      </>
                    )}
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {!isDraft && stats && (
                  <button
                    type="button"
                    aria-expanded={showStatsDetails}
                    onClick={() => setShowStatsDetails((prev) => !prev)}
                    className="inline-flex min-h-8 items-center gap-1 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 py-1 text-[13px] font-medium text-[var(--ink)] hover:border-[var(--border-control)] cursor-pointer"
                  >
                    <span>Activity details</span>
                    {showStatsDetails ? (
                      <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </button>
                )}

                {isDraft && onEditDraft && (
                  <Button variant="outline" size="xs" onClick={() => onEditDraft(announcement)}>
                    <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Edit &amp; publish</span>
                  </Button>
                )}
              </div>
            </div>

            {!isDraft && stats && (
              <AnimatedAccordion open={showStatsDetails} className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)]/70 p-3.5 space-y-3 text-[13px] text-[var(--ink)]">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2 tabular-nums">
                      <span className="text-[var(--muted)]">Unique opens (simulated cohort)</span>
                      <span className="font-semibold">
                        {stats.uniqueOpenCount} / {stats.audienceCount}
                      </span>
                    </div>
                    <HorizontalProgressBar
                      value={stats.uniqueOpenCount}
                      max={stats.audienceCount}
                      label="Announcement unique opens"
                      heightClass="h-1.5"
                    />
                  </div>

                  {announcement.requiresAcknowledgement && (
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2 tabular-nums">
                        <span className="text-[var(--muted)]">Notice acknowledgements</span>
                        <span className="font-semibold">
                          {stats.acknowledgedCount} / {stats.audienceCount}
                        </span>
                      </div>
                      <HorizontalProgressBar
                        value={stats.acknowledgedCount}
                        max={stats.audienceCount}
                        label="Notice acknowledgements"
                        color="var(--success)"
                        heightClass="h-1.5"
                      />
                    </div>
                  )}

                  {stats.prepPackReadiness && !stats.prepPackReadiness.emptyDenominator && (
                    <div className="space-y-1 sm:col-span-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 tabular-nums">
                        <span className="text-[var(--muted)]">
                          Linked Prep Pack readiness ({prepPack?.title?.split("—")[0]?.trim() || "Prep Pack"})
                        </span>
                        <span className="font-semibold">
                          {stats.prepPackReadiness.completeCount} complete ·{" "}
                          {stats.prepPackReadiness.partialCount} partial ·{" "}
                          {stats.prepPackReadiness.noneCount} not started
                        </span>
                      </div>
                      <HorizontalProgressBar
                        value={stats.prepPackReadiness.completeCount}
                        max={stats.prepPackReadiness.totalStudents}
                        label="Linked Prep Pack student completion"
                        heightClass="h-1.5"
                      />
                    </div>
                  )}
                </div>

                {correctionInfo?.stats && correctionInfo?.change && (
                  <div className="border-t border-[var(--border)] pt-2.5 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 tabular-nums">
                      <div>
                        <span className="font-semibold text-[var(--correction)]">
                          Correction notice tracking
                        </span>
                        <span className="ml-2 text-[var(--muted)]">
                          ({formatFactDate(correctionInfo.change.oldValue)} →{" "}
                          {formatFactDate(correctionInfo.change.newValue)})
                        </span>
                      </div>
                      {onOpenCorrectionStats && (
                        <button
                          type="button"
                          onClick={() => onOpenCorrectionStats(correctionInfo.change.id)}
                          className="inline-flex items-center gap-1 font-semibold text-[var(--link)] hover:underline cursor-pointer"
                        >
                          <span>View acknowledgement roster</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 tabular-nums">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[var(--muted)]">Students acknowledged correction</span>
                          <span className="font-semibold">
                            {correctionInfo.stats.acknowledgedCount} of{" "}
                            {correctionInfo.stats.totalStudents}
                          </span>
                        </div>
                        <HorizontalProgressBar
                          value={correctionInfo.stats.acknowledgedCount}
                          max={correctionInfo.stats.totalStudents}
                          label="Correction acknowledgements"
                          color="var(--success)"
                          heightClass="h-1.5"
                        />
                      </div>
                      <div className="flex items-center justify-between rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5">
                        <span className="text-[var(--muted)]">Downloaded file prior to correction</span>
                        <span className="font-semibold text-[var(--ink)]">
                          {correctionInfo.stats.priorDownloadCount}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </AnimatedAccordion>
            )}
          </div>
        )}
      </div>
    </motion.article>
  );
}
