import { useNavigate } from "react-router-dom";
import { AnimatedNumber } from "@/components/motion/MotionSystem";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  CalendarDays,
  ChartNoAxesColumn,
  ChevronDown,
  Clock,
  Compass,
  Megaphone,
  Plus,
} from "lucide-react";
import { LearningProgressCard } from "./LearningProgressCard";
import { OverviewAction, OverviewCard, OverviewStats } from "./OverviewCard";
import { HorizontalProgressBar } from "@/components/common/HorizontalProgressBar";
import {
  getClassReadinessSummary,
  getModuleProgressSummary,
  getPrepPackProgressSummary,
} from "@/utils/progress";
import { buildPersonalRevisionQueue, groupDifficultyReports } from "@/utils/learningRepair";
import {
  getLearningToday,
  getNextBestActions,
  getRetentionQueue,
  getUnderstandingSummary,
} from "@/utils/learningEngine";
import { deadlineTime } from "@/utils/overview";
import { formatFactDisplayValue, formatTimestamp, isDateFactKind } from "@/utils/format";

export function CourseOverview({
  state,
  courseId,
  modules,
  resources,
  currentModule,
  summary,
  student,
  students,
  nextStudyResource,
  changes,
  isLibraryView = false,
  onOpenResource,
  onDetails,
  onChecklist,
  onPrepPackEditor,
  onFilter,
  onUpload,
  onAnnouncement,
  onAnalytics,
  onCorrect,
}) {
  const navigate = useNavigate();
  const isStudent = state.role === "student";
  const [wide, setWide] = useState(() => window.matchMedia("(min-width: 1320px)").matches);
  const [expanded, setExpanded] = useState(false);
  const [now, setNow] = useState(Date.now);

  const understanding = isStudent
    ? getUnderstandingSummary(state, courseId, "demo-student", getLearningToday())
    : null;
  const nextBestActions = isStudent
    ? getNextBestActions(state, courseId, "demo-student", getLearningToday())
    : [];
  const retentionQueue = isStudent
    ? getRetentionQueue(state, courseId, "demo-student", getLearningToday())
    : { totalDue: 0 };

  useEffect(() => {
    const media = window.matchMedia("(min-width: 1320px)");
    const update = () => setWide(media.matches);
    media.addEventListener("change", update);
    const timer = setInterval(() => setNow(Date.now()), 60000);
    return () => {
      media.removeEventListener("change", update);
      clearInterval(timer);
    };
  }, []);

  const moduleResources = resources.filter((r) => r.moduleId === currentModule?.id);
  const moduleProgress = getModuleProgressSummary(state, courseId, currentModule?.id, student);
  const pack = state.prepPacks.find(
    (p) =>
      p.courseId === courseId &&
      p.moduleId === currentModule?.id &&
      (!isStudent || p.status !== "draft")
  );
  const prep = pack ? getPrepPackProgressSummary(state, pack, student) : null;
  const readiness = getClassReadinessSummary({
    students,
    targetResources: moduleResources,
    courseId,
  });
  const targetKey = `mod:${currentModule?.id}`;
  const openDifficultiesCount = !isStudent
    ? groupDifficultyReports(state, courseId, { includeResolved: false }).length
    : 0;
  const personalRevisionQueue = isStudent
    ? buildPersonalRevisionQueue(state, courseId)
    : [];

  const deadlines = state.facts
    .filter((f) => f.courseId === courseId && isDateFactKind(f.kind))
    .map((fact) => ({
      fact,
      resource: resources.find((r) =>
        state.factLinks.some(
          (l) => l.factId === fact.id && l.entityType === "resource" && l.entityId === r.id
        )
      ),
    }))
    .filter(
      ({ fact, resource }) =>
        !isStudent ||
        resource ||
        state.prepPacks.some(
          (p) =>
            p.courseId === courseId &&
            p.status !== "draft" &&
            modules.some((m) => m.id === p.moduleId) &&
            [p.prepFactId, p.submissionFactId].includes(fact.id)
        )
    )
    .sort((a, b) => deadlineTime(a.fact) - deadlineTime(b.fact));

  const upcoming = deadlines.find(({ fact }) => deadlineTime(fact) >= now) || null;
  const draftCount = resources.filter((r) => r.status === "draft").length;
  const continueResource = moduleProgress.unfinishedResources[0] || nextStudyResource;
  const recentIds = new Set(
    state.accessRecords
      .filter((a) => a.studentId === "demo-student")
      .map((a) => a.resourceId)
  );
  const chooseFilter = (preset) => {
    onFilter(preset);
    setExpanded(false);
  };

  return (
    <aside
      className="course-overview"
      aria-label={isStudent ? "Student course overview" : "Professor course overview"}
    >
      <button
        type="button"
        className="overview-toggle"
        aria-expanded={wide || expanded}
        aria-controls="course-overview-body"
        onClick={() => setExpanded(!expanded)}
      >
        <span>Course overview</span>
        <ChevronDown className="h-4 w-4" aria-hidden="true" />
      </button>

      <div
        id="course-overview-body"
        hidden={!wide && !expanded}
        className="overview-body"
        role="region"
        aria-label="Course overview panel"
      >
        {isStudent && isLibraryView && wide ? (
          <OverviewCard title="Library summary">
            <p className="text-[12.5px] leading-relaxed text-[var(--muted)]">
              Access your bookmarked readings and recently opened study materials across all modules.
            </p>
            <OverviewAction icon={BookOpen} onClick={() => chooseFilter("byModule")}>
              Back to all modules
            </OverviewAction>
          </OverviewCard>
        ) : (
          <>
            {isStudent ? (
              <>
                <LearningProgressCard
                  summary={summary}
                  understanding={understanding}
                  nextStudyResource={continueResource}
                  onContinueStudying={onOpenResource}
                  onOpenDetails={onDetails}
                />
                {nextBestActions[0] && (
                  <OverviewCard title="Next best action">
                    <p className="text-[13.5px] font-semibold text-[var(--ink)]">
                      {nextBestActions[0].title}
                    </p>
                    <p className="text-[12.5px] text-[var(--body)]">
                      {nextBestActions[0].reason}
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[12px] text-[var(--muted)]">
                      <span>~{nextBestActions[0].estimatedMinutes} min</span>
                      {retentionQueue.totalDue > 0 && (
                        <span>{retentionQueue.totalDue} recall due</span>
                      )}
                    </div>
                    <OverviewAction
                      icon={Compass}
                      onClick={() => navigate(nextBestActions[0].targetRoute || "/my-learning")}
                    >
                      Open recommended item
                    </OverviewAction>
                    <OverviewAction
                      icon={ArrowRight}
                      onClick={() => navigate("/study-plan")}
                    >
                      View Study Plan
                    </OverviewAction>
                  </OverviewCard>
                )}
              </>
            ) : (
              <OverviewCard title="Course overview">
                <OverviewStats
                  items={[
                    ["Modules", modules.length],
                    ["Materials", resources.length],
                    ["Published", resources.filter((r) => r.status === "published").length],
                  ]}
                />
                <p className="text-[12.5px] text-[var(--muted)]">
                  {modules.filter((m) => m.status === "published").length} of {modules.length} modules
                  published · {draftCount} draft materials
                </p>
              </OverviewCard>
            )}

            <OverviewCard title={isStudent ? "Current module" : "Module insights"}>
              {currentModule ? (
                <>
                  <p className="font-semibold text-[var(--ink)]">
                    Week {String(currentModule.number).padStart(2, "0")} · {currentModule.title}
                  </p>
                  {isStudent ? (
                    <>
                      {moduleProgress.emptyDenominator ? (
                        <p className="text-[var(--muted)]">{moduleProgress.emptyLabel}</p>
                      ) : (
                        <>
                          <p className="text-[12.5px] text-[var(--muted)] tabular-nums">
                            {moduleProgress.completedCount} of {moduleProgress.totalRequired} required
                            materials complete · {moduleProgress.percentComplete}%
                          </p>
                          <HorizontalProgressBar
                            value={moduleProgress.percentComplete}
                            color={
                              moduleProgress.percentComplete === 100
                                ? "var(--success)"
                                : "var(--accent)"
                            }
                            label="Current module progress"
                            heightClass="h-1.5"
                          />
                        </>
                      )}
                      {prep ? (
                        <div className="border-t border-[var(--border)]/70 pt-2.5 space-y-1">
                          <p className="text-[12.5px] font-medium text-[var(--body)]">
                            Preparation checklist · {prep.completedCount} of {prep.totalRequired} complete
                          </p>
                          <OverviewAction onClick={() => onChecklist(pack)}>
                            Preparation checklist
                          </OverviewAction>
                        </div>
                      ) : (
                        <p className="text-[12.5px] text-[var(--muted)]">
                          No class preparation pack for this module yet.
                        </p>
                      )}
                    </>
                  ) : (
                    <>
                      <p className="capitalize text-[12.5px] text-[var(--muted)]">
                        {currentModule.status} · {moduleResources.length} materials ·{" "}
                        {moduleResources.filter((r) => r.status === "draft").length} drafts
                      </p>
                      <h4 className="font-semibold text-[var(--ink)]">Class readiness</h4>
                      <p className="text-[12px] text-[var(--muted)]">
                        Simulated cohort ({students.length} records, including interactive demo student).
                      </p>
                      {readiness.emptyDenominator || !students.length ? (
                        <p className="text-[var(--muted)]">
                          {readiness.emptyLabel || "No student engagement available."}
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {[
                            ["All required complete", readiness.completeCount, "var(--success)"],
                            ["Partially complete", readiness.partialCount, "var(--accent)"],
                            ["No completion recorded", readiness.noneCount, "var(--muted)"],
                          ].map(([label, count, color]) => (
                            <div key={label}>
                              <div className="mb-1 flex justify-between text-[12.5px]">
                                <span className="text-[var(--body)]">{label}</span>
                                <span className="font-medium tabular-nums text-[var(--ink)]">
                                  <AnimatedNumber value={count} duration={.8} /> / {students.length}
                                </span>
                              </div>
                              <HorizontalProgressBar
                                value={count}
                                max={students.length}
                                color={color}
                                label={`${label} students in current module`}
                                heightClass="h-1.5"
                              />
                            </div>
                          ))}
                        </div>
                      )}
                      <OverviewAction onClick={() => onAnalytics(targetKey)}>
                        View student progress
                      </OverviewAction>
                      {onPrepPackEditor && (
                        <OverviewAction
                          icon={BookOpen}
                          onClick={() => onPrepPackEditor(pack || null, currentModule.id)}
                        >
                          {pack ? "Edit preparation pack" : "Create preparation pack"}
                        </OverviewAction>
                      )}
                    </>
                  )}
                </>
              ) : (
                <p className="text-[var(--muted)]">No module selected.</p>
              )}
            </OverviewCard>

            <OverviewCard title="Upcoming deadline">
              {upcoming ? (
                <div className="flex items-start gap-3">
                  <div
                    aria-hidden="true"
                    className="flex w-11 shrink-0 flex-col items-center justify-center rounded-[var(--radius-sm)] border border-[var(--correction-border)] bg-[var(--correction-bg)] py-1 text-center"
                  >
                    <span className="text-[10px] font-semibold uppercase tracking-wide text-[var(--correction)]">
                      {formatFactDisplayValue(upcoming.fact).split(" ")[1] || "DUE"}
                    </span>
                    <span className="text-[15px] font-bold leading-tight text-[var(--ink)] tabular-nums">
                      {formatFactDisplayValue(upcoming.fact).split(" ")[0] || "—"}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="font-semibold leading-snug text-[var(--ink)]">
                      {upcoming.fact.label}
                    </p>
                    <p className="text-[12px] text-[var(--muted)]">
                      <time dateTime={upcoming.fact.value}>
                        {formatFactDisplayValue(upcoming.fact)}
                      </time>
                      {upcoming.fact.timeLabel ? ` · ${upcoming.fact.timeLabel}` : ""}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-[var(--muted)]">No upcoming deadlines.</p>
              )}
              {upcoming?.resource && (
                <OverviewAction onClick={() => onOpenResource(upcoming.resource)}>
                  View related material
                </OverviewAction>
              )}
              {!isStudent && deadlines.some((d) => d.resource) && (
                <details>
                  <summary className="min-h-9 cursor-pointer py-2 font-semibold text-[var(--link)]">
                    Manage deadlines
                  </summary>
                  {deadlines
                    .filter((d) => d.resource)
                    .map(({ fact, resource }) => (
                      <OverviewAction
                        key={fact.id}
                        onClick={() => onCorrect(resource)}
                        icon={CalendarDays}
                      >
                        Edit deadline: {fact.label}
                      </OverviewAction>
                    ))}
                </details>
              )}
            </OverviewCard>

            {isStudent && (
              <OverviewCard title="Recent course changes">
                {changes.length === 0 ? (
                  <p className="text-[var(--muted)]">You are caught up on recent updates.</p>
                ) : (
                  <ul className="space-y-2.5">
                    {changes.slice(0, 2).map((item) => (
                      <li key={item.id} className="space-y-0.5 text-[12px]">
                        {item.resource ? (
                          <button
                            type="button"
                            onClick={() => onOpenResource(item.resource)}
                            className="text-left font-semibold text-[var(--link)] hover:underline cursor-pointer"
                          >
                            {item.title}
                          </button>
                        ) : (
                          <span className="font-semibold text-[var(--ink)]">{item.title}</span>
                        )}
                        <p className="text-[var(--muted)]">
                          {item.detail}
                          {item.date ? ` · ${formatTimestamp(item.date)}` : ""}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
                <OverviewAction onClick={() => chooseFilter("whatsNew")}>
                  View all changes ({changes.length})
                </OverviewAction>
              </OverviewCard>
            )}

            {/* Quick access only shown when sidebar is collapsed (mobile/tablet) or for Professor tools */}
            {(!wide || !isStudent) && (
              <OverviewCard title={isStudent ? "Quick access" : "Publishing tools"}>
                {isStudent ? (
                  <>
                    <OverviewAction
                      icon={Bookmark}
                      count={resources.filter((r) => state.bookmarkedResourceIds.includes(r.id)).length}
                      onClick={() => chooseFilter("saved")}
                    >
                      Saved materials
                    </OverviewAction>
                    <OverviewAction
                      icon={Clock}
                      count={resources.filter((r) => recentIds.has(r.id)).length}
                      onClick={() => chooseFilter("recent")}
                    >
                      Recently opened
                    </OverviewAction>
                    <OverviewAction
                      icon={Megaphone}
                      count={changes.length}
                      onClick={() => chooseFilter("whatsNew")}
                    >
                      What&apos;s new
                    </OverviewAction>
                    {personalRevisionQueue.length > 0 && (
                      <OverviewAction
                        count={personalRevisionQueue.length}
                        onClick={() => chooseFilter("whatsNew")}
                      >
                        Needs review
                      </OverviewAction>
                    )}
                  </>
                ) : (
                  <>
                    {draftCount > 0 ? (
                      <OverviewAction count={draftCount} onClick={() => chooseFilter("drafts")}>
                        Review draft materials
                      </OverviewAction>
                    ) : (
                      <p className="text-[var(--muted)]">No draft materials pending publication.</p>
                    )}
                    <OverviewAction icon={Plus} onClick={onUpload}>
                      Add learning materials
                    </OverviewAction>
                    <OverviewAction icon={Megaphone} onClick={onAnnouncement}>
                      Create announcement
                    </OverviewAction>
                    <OverviewAction icon={ChartNoAxesColumn} onClick={() => onAnalytics(targetKey)}>
                      View analytics
                    </OverviewAction>
                    <OverviewAction
                      count={openDifficultiesCount}
                      onClick={() => onAnalytics(targetKey, "difficulties")}
                    >
                      Review difficulties
                    </OverviewAction>
                    {state.factChanges.some((c) =>
                      state.facts.some((f) => f.id === c.factId && f.courseId === courseId)
                    ) && (
                      <OverviewAction onClick={() => onAnalytics(targetKey, "corrections")}>
                        View acknowledgements
                      </OverviewAction>
                    )}
                  </>
                )}
              </OverviewCard>
            )}
          </>
        )}
      </div>
    </aside>
  );
}
