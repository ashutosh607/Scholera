import { AnimatedNumber } from "@/components/motion/MotionSystem";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Bell,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  FileEdit,
  HelpCircle,
  Megaphone,
  Pin,
} from "lucide-react";
import { OverviewCard } from "@/components/progress/OverviewCard";
import { formatFactDisplayValue, isDateFactKind } from "@/utils/format";
import { deadlineTime } from "@/utils/overview";
import { cn } from "@/lib/utils";

export function AnnouncementsOverview({
  role = "student",
  courseId,
  announcements = [],
  readAnnouncementIds = [],
  facts = [],
  factLinks = [],
  resources = [],
  activeTab = "all",
  onSelectTab,
  onOpenResource,
  onFocusAnnouncement,
}) {
  const navigate = useNavigate();
  const isStudent = role === "student";
  const [wide, setWide] = useState(() => window.matchMedia("(min-width: 1280px)").matches);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(min-width: 1280px)");
    const update = () => setWide(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  const summaryRows = useMemo(() => {
    if (isStudent) {
      const published = announcements.filter((a) => a.status === "published");
      return [
        {
          id: "all",
          label: "Total announcements",
          count: published.length,
          icon: Megaphone,
          tone: "neutral",
        },
        {
          id: "unread",
          label: "Unread",
          count: published.filter((a) => !readAnnouncementIds.includes(a.id)).length,
          icon: Bell,
          tone: "accent",
        },
        {
          id: "important",
          label: "Important",
          count: published.filter((a) => a.pinned || a.priority === "important").length,
          icon: Pin,
          tone: "accent",
        },
        {
          id: "action",
          label: "Action required",
          count: published.filter((a) => a.requiresAcknowledgement || a.prepPackId).length,
          icon: CheckCircle2,
          tone: "amber",
        },
      ];
    }

    const published = announcements.filter((a) => a.status === "published");
    const drafts = announcements.filter((a) => a.status === "draft");
    const corrections = announcements.filter(
      (a) => a.category === "deadline_change" || Boolean(a.factChangeId)
    );
    const ackRequired = published.filter((a) => a.requiresAcknowledgement).length;

    return [
      {
        id: "all",
        label: "Published",
        count: published.length,
        icon: Megaphone,
        tone: "neutral",
      },
      {
        id: "drafts",
        label: "Drafts",
        count: drafts.length,
        icon: FileEdit,
        tone: "amber",
      },
      {
        id: "corrections",
        label: "Corrections",
        count: corrections.length,
        icon: Bell,
        tone: "accent",
      },
      {
        id: "all-ack",
        tabTarget: "all",
        label: "Requesting ack",
        count: ackRequired,
        icon: CheckCircle2,
        tone: "success",
      },
    ];
  }, [isStudent, announcements, readAnnouncementIds]);

  const importantDates = useMemo(() => {
    const courseFacts = facts
      .filter((f) => f.courseId === courseId && isDateFactKind(f.kind))
      .map((fact) => {
        const linkedAnnouncement = announcements.find((a) => {
          if (isStudent && a.status !== "published") return false;
          if (a.linkedFactIds?.includes(fact.id)) return true;
          return factLinks.some(
            (l) => l.factId === fact.id && l.entityType === "announcement" && l.entityId === a.id
          );
        });
        const linkedResource = resources.find(
          (r) =>
            r.courseId === courseId &&
            (!isStudent || r.status === "published") &&
            factLinks.some(
              (l) => l.factId === fact.id && l.entityType === "resource" && l.entityId === r.id
            )
        );
        return {
          fact,
          linkedAnnouncement: linkedAnnouncement || null,
          linkedResource: linkedResource || null,
          isDeadline: fact.kind === "deadline",
          ts: deadlineTime(fact),
        };
      })
      .filter((item) => !isStudent || item.linkedAnnouncement || item.linkedResource)
      .sort((a, b) => a.ts - b.ts);

    return courseFacts.slice(0, 4);
  }, [facts, factLinks, announcements, resources, courseId, isStudent]);

  const panelContent = (
    <div className="space-y-4">
      {/* At a glance */}
      <OverviewCard title="At a glance">
        <div className="space-y-1">
          {summaryRows.map((row) => {
            const Icon = row.icon;
            const targetTab = row.tabTarget || row.id;
            const isActive = !row.tabTarget && activeTab === targetTab;
            return (
              <button
                key={row.id}
                type="button"
                onClick={() => onSelectTab?.(targetTab)}
                className={cn(
                  "flex w-full items-center justify-between gap-2.5 rounded-[var(--radius-sm)] px-2.5 py-2 text-[13px] transition-colors duration-150 cursor-pointer",
                  isActive
                    ? "bg-[var(--soft-blue)] font-semibold text-[var(--accent)]"
                    : "text-[var(--body)] hover:bg-[var(--surface-muted)] hover:text-[var(--ink)]"
                )}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <Icon
                    className={cn(
                      "h-4 w-4 shrink-0",
                      isActive
                        ? "text-[var(--accent)]"
                        : row.tone === "amber"
                        ? "text-[var(--correction)]"
                        : row.tone === "success"
                        ? "text-[var(--success)]"
                        : "text-[var(--muted)]"
                    )}
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />
                  <span className="truncate">{row.label}</span>
                </span>
                <span
                  className={cn(
                    "shrink-0 rounded-full px-2 py-0.5 text-[12px] font-semibold tabular-nums",
                    isActive
                      ? "bg-white text-[var(--accent)]"
                      : row.count > 0 && row.tone === "amber"
                      ? "bg-[var(--correction-bg)] text-[var(--correction)]"
                      : "bg-[var(--surface-muted)] text-[var(--ink)]"
                  )}
                >
                  <AnimatedNumber value={row.count} />
                </span>
              </button>
            );
          })}
        </div>
      </OverviewCard>

      {/* Important dates */}
      <OverviewCard title="Important dates">
        {importantDates.length === 0 ? (
          <p className="text-[12.5px] text-[var(--muted)]">
            No scheduled deadlines or dates for this course yet.
          </p>
        ) : (
          <ul className="space-y-3">
            {importantDates.map(({ fact, linkedAnnouncement, linkedResource, isDeadline }) => {
              const formatted = formatFactDisplayValue(fact);
              const parts = formatted.split(" ");
              const day = parts[0] || "—";
              const month = parts[1] || "";

              return (
                <li key={fact.id} className="flex items-start gap-3">
                  <div
                    aria-hidden="true"
                    className={cn(
                      "flex w-11 shrink-0 flex-col items-center justify-center rounded-[var(--radius-sm)] border py-1 text-center",
                      isDeadline
                        ? "border-[var(--correction-border)] bg-[var(--correction-bg)]"
                        : "border-[var(--powder)] bg-[var(--soft-blue)]"
                    )}
                  >
                    <span
                      className={cn(
                        "text-[10px] font-semibold uppercase tracking-wide",
                        isDeadline ? "text-[var(--correction)]" : "text-[var(--accent)]"
                      )}
                    >
                      {month || "DATE"}
                    </span>
                    <span className="text-[14.5px] font-bold leading-tight text-[var(--ink)] tabular-nums">
                      {day}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="text-[13px] font-semibold leading-snug text-[var(--ink)]">
                      {fact.label}
                    </div>
                    {fact.timeLabel && (
                      <div className="text-[12px] text-[var(--muted)]">{fact.timeLabel}</div>
                    )}
                    {linkedResource ? (
                      <button
                        type="button"
                        onClick={() => onOpenResource?.(linkedResource)}
                        className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--accent)] hover:underline cursor-pointer"
                      >
                        <span>Open {linkedResource.title}</span>
                        <ArrowRight className="h-3 w-3" aria-hidden="true" />
                      </button>
                    ) : linkedAnnouncement ? (
                      <button
                        type="button"
                        onClick={() => onFocusAnnouncement?.(linkedAnnouncement.id)}
                        className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--accent)] hover:underline cursor-pointer"
                      >
                        <span>View notice</span>
                        <ArrowRight className="h-3 w-3" aria-hidden="true" />
                      </button>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </OverviewCard>

      {/* Quick access */}
      <OverviewCard title="Quick access">
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => navigate("/modules")}
            className="overview-action"
          >
            <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="flex-1 text-left">Course modules</span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => navigate("/clarifications")}
            className="overview-action"
          >
            <HelpCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="flex-1 text-left">Clarifications</span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </button>
        </div>
      </OverviewCard>
    </div>
  );

  return (
    <aside
      className="announcements-sidebar"
      aria-label={isStudent ? "Announcement overview" : "Professor announcement overview"}
    >
      {/* Mobile / Tablet collapsible toggle */}
      {!wide && (
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-expanded={mobileOpen}
          className="overview-toggle"
        >
          <span>Announcements overview &amp; dates</span>
          <ChevronDown
            className={cn("h-4 w-4 transition-transform duration-150", mobileOpen && "rotate-180")}
            aria-hidden="true"
          />
        </button>
      )}

      <div hidden={!wide && !mobileOpen} className={cn(!wide && "mt-3")}>
        {panelContent}
      </div>
    </aside>
  );
}
