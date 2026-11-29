import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  FilePenLine,
  Search,
  Users,
} from "lucide-react";
import { Drawer } from "@/components/common/Drawer";
import { Tabs } from "@/components/common/Tabs";
import { SoftDonutChart } from "@/components/common/SoftDonutChart";
import { HorizontalProgressBar } from "@/components/common/HorizontalProgressBar";
import { Button } from "@/components/ui/button";
import { formatFactDate, formatTimestamp } from "@/utils/format";
import {
  computeRequiredProgress,
  getClassReadinessSummary,
  getCorrectionAckStats,
  getEligibleCourseResources,
  getModuleProgressSummary,
  getPrepPackProgressSummary,
} from "@/utils/progress";
import { useCourseFlow } from "@/store/useCourseFlow";
import { getClarificationNavCounts, groupDifficultyReports } from "@/utils/learningRepair";
import { ClarificationWorkspaceTab } from "./ClarificationWorkspaceTab";

const PAGE_SIZE = 20;

export function ClassReadinessDrawer({
  open,
  onClose,
  initialTab = "overview",
  initialTargetKey = "",
  initialCorrectionId = "",
  course,
  students = [],
  modules = [],
  resources = [],
  prepPacks = [],
  facts = [],
  factLinks = [],
  factChanges = [],
  announcements = [],
  onOpenResource,
  onCorrectFact,
  onReplaceFile,
}) {
  if (!open || !course) return null;

  return (
    <ClassReadinessDrawerBody
      key={`${course.id}-${initialTab}-${initialTargetKey}-${initialCorrectionId}-${open}`}
      onClose={onClose}
      initialTab={initialTab}
      initialTargetKey={initialTargetKey}
      initialCorrectionId={initialCorrectionId}
      course={course}
      students={students}
      modules={modules}
      resources={resources}
      prepPacks={prepPacks}
      facts={facts}
      factLinks={factLinks}
      factChanges={factChanges}
      announcements={announcements}
      onOpenResource={onOpenResource}
      onCorrectFact={onCorrectFact}
      onReplaceFile={onReplaceFile}
    />
  );
}

function ClassReadinessDrawerBody({
  onClose,
  initialTab,
  initialTargetKey,
  initialCorrectionId,
  course,
  students,
  modules,
  resources,
  prepPacks,
  facts,
  factLinks,
  factChanges,
  announcements,
  onOpenResource,
  onCorrectFact,
  onReplaceFile,
}) {
  const { state } = useCourseFlow();
  const navigate = useNavigate();
  const courseId = course.id;
  const courseStateSlice = useMemo(
    () => ({ modules, resources, prepPacks, facts, factLinks, factChanges, announcements, courses: [course] }),
    [modules, resources, prepPacks, facts, factLinks, factChanges, announcements, course]
  );

  const { publishedModules, publishedResources, requiredResources } = useMemo(
    () => getEligibleCourseResources(courseStateSlice, courseId),
    [courseStateSlice, courseId]
  );

  const targets = useMemo(() => {
    const list = [];
    for (const pack of prepPacks.filter((p) => p.courseId === courseId)) {
      list.push({
        key: `pack:${pack.id}`,
        label: `Prep Pack · ${pack.title}`,
        resources: (pack.requiredResourceIds || [])
          .map((id) => publishedResources.find((r) => r.id === id))
          .filter(Boolean),
      });
    }
    for (const mod of publishedModules) {
      list.push({
        key: `mod:${mod.id}`,
        label: `Week ${String(mod.number).padStart(2, "0")} · ${mod.title}`,
        resources: publishedResources.filter((r) => r.moduleId === mod.id && r.required),
      });
    }
    list.push({
      key: "course:all",
      label: `All course required materials (${requiredResources.length})`,
      resources: requiredResources,
    });
    return list;
  }, [prepPacks, courseId, publishedResources, publishedModules, requiredResources]);

  const courseChanges = useMemo(
    () =>
      factChanges.filter((ch) =>
        facts.some((f) => f.id === ch.factId && f.courseId === courseId)
      ),
    [factChanges, facts, courseId]
  );

  const [activeTab, setActiveTab] = useState(initialTab);
  const [targetKey, setTargetKey] = useState(
    initialTargetKey || targets[0]?.key || "course:all"
  );
  const [selectedStudentId, setSelectedStudentId] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState("default");
  const [page, setPage] = useState(1);

  const [studentModuleFilter, setStudentModuleFilter] = useState("all");
  const [selectedCorrectionId, setSelectedCorrectionId] = useState(
    initialCorrectionId || courseChanges[0]?.id || ""
  );
  const [correctionFilter, setCorrectionFilter] = useState("all");
  const [corrPage, setCorrPage] = useState(1);

  const activeTarget = targets.find((t) => t.key === targetKey) || targets[0] || {
    key: "course:all",
    label: "Course required materials",
    resources: requiredResources,
  };

  const readiness = useMemo(
    () =>
      getClassReadinessSummary({
        students,
        targetResources: activeTarget.resources,
        courseId,
      }),
    [students, activeTarget.resources, courseId]
  );

  const filteredRoster = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let rows = readiness.studentRows.filter((row) => {
      if (statusFilter !== "all" && row.status !== statusFilter) return false;
      if (q) {
        const hay = `${row.student.name} ${row.student.displayId}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === "name") {
      rows = [...rows].sort((a, b) => a.student.name.localeCompare(b.student.name));
    } else if (sortBy === "most") {
      rows = [...rows].sort((a, b) => b.completedCount - a.completedCount);
    } else if (sortBy === "fewest") {
      rows = [...rows].sort((a, b) => a.completedCount - b.completedCount);
    }
    return rows;
  }, [readiness.studentRows, searchQuery, statusFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredRoster.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedRoster = filteredRoster.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const selectedStudent = selectedStudentId
    ? students.find((s) => s.id === selectedStudentId) || null
    : null;

  const activeCorrection =
    courseChanges.find((c) => c.id === selectedCorrectionId) || courseChanges[0] || null;
  const activeFact = useMemo(
    () => (activeCorrection ? facts.find((f) => f.id === activeCorrection.factId) || null : null),
    [activeCorrection, facts]
  );

  const activeFactResourceIds = useMemo(
    () =>
      activeFact
        ? Array.from(
            new Set(
              factLinks
                .filter((l) => l.factId === activeFact.id && l.entityType === "resource")
                .map((l) => l.entityId)
            )
          )
        : [],
    [activeFact, factLinks]
  );

  const correctionStats = useMemo(
    () => getCorrectionAckStats(activeCorrection, activeFact, activeFactResourceIds, students),
    [activeCorrection, activeFact, activeFactResourceIds, students]
  );

  const filteredCorrectionStudents = useMemo(() => {
    if (correctionFilter === "acknowledged") return correctionStats.acknowledgedStudents;
    if (correctionFilter === "pending") return correctionStats.notAcknowledgedStudents;
    if (correctionFilter === "priorDownload") return correctionStats.priorDownloadStudents;
    return students;
  }, [correctionFilter, correctionStats, students]);

  const corrTotalPages = Math.max(1, Math.ceil(filteredCorrectionStudents.length / PAGE_SIZE));
  const safeCorrPage = Math.min(corrPage, corrTotalPages);
  const pagedCorrStudents = filteredCorrectionStudents.slice(
    (safeCorrPage - 1) * PAGE_SIZE,
    safeCorrPage * PAGE_SIZE
  );

  const openDifficultiesCount = useMemo(
    () => groupDifficultyReports(state, courseId, { includeResolved: false }).length,
    [state, courseId]
  );

  const drawerTabs = [
    { id: "overview", label: "Overview & materials" },
    { id: "roster", label: "Student roster", count: students.length },
    { id: "corrections", label: "Corrections", count: courseChanges.length },
    { id: "difficulties", label: "Clarification workspace", count: openDifficultiesCount },
  ];

  const renderStudentDetail = (stu) => {
    const overallProgress = computeRequiredProgress(requiredResources, stu);
    const filteredModResources =
      studentModuleFilter === "all"
        ? requiredResources
        : requiredResources.filter((r) => r.moduleId === studentModuleFilter);
    const scopedProgress = computeRequiredProgress(filteredModResources, stu);

    const w14Pack = prepPacks.find((p) => p.courseId === courseId);
    const w14Progress = w14Pack ? getPrepPackProgressSummary(courseStateSlice, w14Pack, stu) : null;

    const courseAnnouncements = announcements.filter(
      (a) => a.courseId === courseId && a.status === "published" && a.requiresAcknowledgement
    );

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              setSelectedStudentId(null);
              setStudentModuleFilter("all");
            }}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--link)] hover:underline cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to student roster</span>
          </button>
          <span className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 py-0.5 text-[12px] text-[var(--muted)]">
            Read-only professor inspection · Demo simulation
          </span>
        </div>

        <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)]/60 p-4 space-y-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-[19px] font-semibold text-[var(--ink)]">{stu.name}</h3>
            <span className="text-[13px] font-semibold text-[var(--primary)] tabular-nums">
              {stu.displayId} · {course.code}
            </span>
          </div>
          {overallProgress.emptyDenominator ? (
            <p className="text-sm text-[var(--muted)]">{overallProgress.emptyLabel}</p>
          ) : (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm tabular-nums">
                <span>
                  <strong className="text-[var(--ink)]">
                    {overallProgress.completedCount} of {overallProgress.totalRequired}
                  </strong>{" "}
                  required course materials marked complete ({overallProgress.percentComplete}%)
                </span>
                <span className="inline-flex items-center gap-1 text-[13px] text-[var(--muted)]">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {overallProgress.remainingMinutes} min remaining
                    {overallProgress.hasMissingTimeEstimates ? " (partial estimate)" : ""}
                  </span>
                </span>
              </div>
              <HorizontalProgressBar
                value={overallProgress.completedCount}
                max={overallProgress.totalRequired}
                label="Student overall course completion"
              />
            </div>
          )}
        </div>

        {/* Active Prep Pack summary */}
        {w14Pack && w14Progress && !w14Progress.emptyDenominator && (
          <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold text-[var(--ink)]">
                Current Prep Pack: {w14Pack.title}
              </span>
              <span className="text-[13px] font-medium text-[var(--ink)] tabular-nums">
                {w14Progress.completedCount} of {w14Progress.totalRequired} required
              </span>
            </div>
            <HorizontalProgressBar
              value={w14Progress.completedCount}
              max={w14Progress.totalRequired}
              label="Student Prep Pack completion"
              color={w14Progress.allRequiredComplete ? "var(--success)" : "var(--primary)"}
              heightClass="h-1.5"
            />
          </div>
        )}

        {/* Filter by Module & Material Breakdown */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-sm font-semibold text-[var(--ink)]">Required materials detail</h4>
            <select
              aria-label="Filter student materials by module"
              value={studentModuleFilter}
              onChange={(e) => setStudentModuleFilter(e.target.value)}
              className="h-9 rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-2.5 text-[13px] text-[var(--ink)]"
            >
              <option value="all">All modules ({requiredResources.length})</option>
              {publishedModules.map((m) => (
                <option key={m.id} value={m.id}>
                  Week {String(m.number).padStart(2, "0")} · {m.title}
                </option>
              ))}
            </select>
          </div>

          {scopedProgress.emptyDenominator ? (
            <p className="text-sm text-[var(--muted)]">{scopedProgress.emptyLabel}</p>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-3 space-y-2">
                <div className="text-[13px] font-semibold text-[var(--success)]">
                  Completed ({scopedProgress.completedResources.length})
                </div>
                {scopedProgress.completedResources.length === 0 ? (
                  <p className="text-[13px] text-[var(--muted)]">No completions recorded in this scope.</p>
                ) : (
                  <ul className="max-h-44 space-y-1 overflow-y-auto text-[13px] text-[var(--ink)]">
                    {scopedProgress.completedResources.map((r) => (
                      <li key={r.id} className="flex items-start gap-1.5">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--success)]" aria-hidden="true" />
                        <span>{r.title}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-3 space-y-2">
                <div className="text-[13px] font-semibold text-[var(--ink)]">
                  Not marked complete ({scopedProgress.unfinishedResources.length})
                </div>
                {scopedProgress.unfinishedResources.length === 0 ? (
                  <p className="text-[13px] text-[var(--muted)]">None remaining in this scope.</p>
                ) : (
                  <ul className="max-h-44 space-y-1 overflow-y-auto text-[13px] text-[var(--muted)]">
                    {scopedProgress.unfinishedResources.map((r) => {
                      const opened = stu.openedIds?.includes(r.id);
                      return (
                        <li key={r.id} className="flex items-start justify-between gap-2">
                          <span>{r.title}</span>
                          {opened && (
                            <span className="shrink-0 text-[11px] font-medium text-[var(--link)]">
                              Opened
                            </span>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Recorded Activity, Acknowledgements & Module Breakdown */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-3.5 space-y-2">
            <h4 className="text-sm font-semibold text-[var(--ink)]">Recorded activity</h4>
            {(() => {
              const openedCount = stu.openedIds?.length || 0;
              const downloadCount = Object.keys(stu.priorDownloadIds || {}).length;
              const annOpenCount = stu.announcementOpenedIds?.length || 0;
              return (
                <p className="text-[13px] text-[var(--muted)] tabular-nums">
                  {openedCount} {openedCount === 1 ? "material" : "materials"} opened ·{" "}
                  {downloadCount} recorded{" "}
                  {downloadCount === 1 ? "download request" : "download requests"} ·{" "}
                  {annOpenCount} {annOpenCount === 1 ? "announcement" : "announcements"} opened
                </p>
              );
            })()}
            {courseChanges.length > 0 && (
              <div className="border-t border-[var(--border)] pt-2 space-y-1 text-[13px]">
                <span className="font-semibold text-[var(--ink)]">Correction acknowledgements:</span>
                {courseChanges.map((ch) => {
                  const acked = Boolean(stu.acknowledgedCorrections?.[ch.id]);
                  const factLabel = facts.find((f) => f.id === ch.factId)?.label || ch.factId;
                  return (
                    <div key={ch.id} className="flex items-center justify-between gap-2">
                      <span className="truncate text-[var(--muted)]">
                        {factLabel} (Rev {ch.revision})
                      </span>
                      <span
                        className={
                          acked
                            ? "font-semibold text-[var(--success)]"
                            : "text-[var(--muted)]"
                        }
                      >
                        {acked ? "Acknowledged" : "Not recorded"}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-3.5 space-y-2">
            <h4 className="text-sm font-semibold text-[var(--ink)]">
              Announcement acknowledgements
            </h4>
            {courseAnnouncements.length === 0 ? (
              <p className="text-[13px] text-[var(--muted)]">
                No announcements currently require explicit acknowledgement.
              </p>
            ) : (
              <ul className="space-y-1 text-[13px]">
                {courseAnnouncements.map((ann) => {
                  const acked = stu.announcementAckIds?.includes(ann.id);
                  return (
                    <li key={ann.id} className="flex items-center justify-between gap-2">
                      <span className="truncate text-[var(--ink)]">{ann.title}</span>
                      <span
                        className={
                          acked
                            ? "shrink-0 font-semibold text-[var(--success)]"
                            : "shrink-0 text-[var(--muted)]"
                        }
                      >
                        {acked ? "Acknowledged" : "Not yet"}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>

        {/* Compact Module-by-Module Summary */}
        {publishedModules.length > 0 && (
          <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-3.5 space-y-2">
            <h4 className="text-sm font-semibold text-[var(--ink)]">Module progress summary</h4>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {publishedModules.map((mod) => {
                const modProg = getModuleProgressSummary(courseStateSlice, courseId, mod.id, stu);
                return (
                  <div key={mod.id} className="flex items-center justify-between gap-2 text-[12px]">
                    <span className="truncate text-[var(--ink)]">
                      {String(mod.number).padStart(2, "0")} · {mod.title}
                    </span>
                    <span className="shrink-0 font-medium text-[var(--muted)] tabular-nums">
                      {modProg.emptyDenominator
                        ? "—"
                        : `${modProg.completedCount}/${modProg.totalRequired}`}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <Drawer
      open
      onClose={onClose}
      title="Class readiness & student progress"
      subtitle={`${course.code} · ${students.length} enrolled demo students (simulated)`}
      widthClass="max-w-3xl"
    >
      {selectedStudent ? (
        renderStudentDetail(selectedStudent)
      ) : (
        <div className="space-y-5">
          <div className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-muted)] px-3.5 py-2.5 text-[12px] text-[var(--muted)] leading-relaxed">
            <strong className="font-semibold text-[var(--ink)]">Prototype scope notice:</strong>{" "}
            {students.length}-student cohort data, role switching, and email-like delivery counts are simulated locally in this browser demo. Completion reflects student-marked or click-recorded study actions and does not prove offline reading or mastery.
          </div>

          <Tabs
            tabs={drawerTabs}
            activeTab={activeTab}
            onChange={setActiveTab}
            ariaLabel="Class readiness sections"
          />

          {/* Shared Target Selector for Overview & Roster */}
          {(activeTab === "overview" || activeTab === "roster") && targets.length > 0 && (
            <div className="flex flex-col gap-2 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)] p-3.5 sm:flex-row sm:items-center sm:justify-between">
              <label
                htmlFor="drawer-target-select"
                className="text-[13px] font-semibold text-[var(--ink)]"
              >
                Scope (module or Prep Pack)
              </label>
              <select
                id="drawer-target-select"
                value={activeTarget.key}
                onChange={(e) => {
                  setTargetKey(e.target.value);
                  setPage(1);
                }}
                className="h-9 w-full sm:w-80 rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-2.5 text-[13px] text-[var(--ink)]"
              >
                {targets.map((t) => (
                  <option key={t.key} value={t.key}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          {activeTab === "overview" && (
            <div className="space-y-5">
              {readiness.emptyDenominator ? (
                <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)] p-5 text-sm text-[var(--muted)]">
                  {readiness.emptyLabel}
                </div>
              ) : (
                <>
                  <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3">
                    <SoftDonutChart
                      segments={[
                        { label: "All required complete", value: readiness.completeCount, color: "#2F3B4B" },
                        { label: "Partially complete", value: readiness.partialCount, color: "#B3CCE0" },
                        { label: "No recorded completion", value: readiness.noneCount, color: "#E5E7EB" },
                      ]}
                      total={readiness.totalStudents}
                      centerValue={`${readiness.completePercent}%`}
                      centerLabel={`${readiness.completeCount} of ${readiness.totalStudents}`}
                      ariaSummary={`${readiness.completeCount} of ${readiness.totalStudents} completed all required items for ${activeTarget.label}.`}
                      size={132}
                      strokeWidth={14}
                    />
                    <p className="border-t border-[var(--border)] pt-2.5 text-[13px] text-[var(--muted)]">
                      Simulated cohort distribution derived from individual student records. Missing recorded completion may reflect offline reading or different study preferences rather than lack of engagement.
                    </p>
                  </div>

                  {/* Learning difficulties concise summary + View clarifications link */}
                  {(() => {
                    const navCounts = getClarificationNavCounts(state, courseId);
                    const pendingCount = navCounts.professorPendingCount;
                    return (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)] px-3.5 py-2.5 text-[13px]">
                        <span className="text-[var(--ink)]">
                          <strong className="font-semibold tabular-nums">{pendingCount}</strong>{" "}
                          {pendingCount === 1 ? "unanswered question" : "unanswered questions"} in Clarifications
                        </span>
                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() => {
                            onClose();
                            navigate("/clarifications");
                          }}
                        >
                          View clarifications
                        </Button>
                      </div>
                    );
                  })()}

                  {/* Resource-wise Class Preparation */}
                  <section className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-[17px] font-semibold text-[var(--ink)]">
                        Completion by required material
                      </h3>
                      <Button size="xs" variant="outline" onClick={() => setActiveTab("roster")}>
                        <Users className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Browse {students.length} students</span>
                      </Button>
                    </div>

                    <div className="divide-y divide-[var(--border)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)]">
                      {readiness.resourceBreakdown.map(({ resource, completedCount, totalStudents, percent }) => (
                        <div key={resource.id} className="p-3.5 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onOpenResource?.(resource);
                              }}
                              className="text-left text-sm font-semibold text-[var(--link)] hover:underline cursor-pointer"
                            >
                              {resource.title}
                            </button>
                            <span className="text-[13px] font-medium text-[var(--ink)] tabular-nums">
                              {completedCount} of {totalStudents} students ({percent}%)
                            </span>
                          </div>
                          <HorizontalProgressBar
                            value={completedCount}
                            max={totalStudents}
                            label={`${resource.title} class completion`}
                          />
                        </div>
                      ))}
                    </div>
                  </section>
                </>
              )}
            </div>
          )}

          {activeTab === "roster" && (
            <div className="space-y-4">
              {/* Filter Controls */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
                <div className="relative sm:col-span-5">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    aria-label="Search student name or demo ID"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setPage(1);
                    }}
                    placeholder="Search name or demo ID..."
                    className="h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] pl-9 pr-3 text-sm text-[var(--ink)]"
                  />
                </div>

                <select
                  aria-label="Filter by preparation status"
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setPage(1);
                  }}
                  className="h-10 rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-2.5 text-sm text-[var(--ink)] sm:col-span-4"
                >
                  <option value="all">All statuses ({readiness.studentRows.length})</option>
                  <option value="complete">All required complete ({readiness.completeCount})</option>
                  <option value="partial">Partially complete ({readiness.partialCount})</option>
                  <option value="none">No recorded completion ({readiness.noneCount})</option>
                </select>

                <select
                  aria-label="Sort students"
                  value={sortBy}
                  onChange={(e) => {
                    setSortBy(e.target.value);
                    setPage(1);
                  }}
                  className="h-10 rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-2.5 text-sm text-[var(--ink)] sm:col-span-3"
                >
                  <option value="default">Cohort order</option>
                  <option value="name">Name (A–Z)</option>
                  <option value="most">Most complete</option>
                  <option value="fewest">Fewest complete</option>
                </select>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-[var(--muted)] tabular-nums">
                <span>
                  Showing {pagedRoster.length} of {filteredRoster.length} matching students
                </span>
                <span>Page {safePage} of {totalPages}</span>
              </div>

              {pagedRoster.length === 0 ? (
                <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)] p-5 text-center text-sm text-[var(--muted)]">
                  No students match that search or filter.
                </div>
              ) : (
                <div className="divide-y divide-[var(--border)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)]">
                  {pagedRoster.map((row) => {
                    const ackCount =
                      (row.student.announcementAckIds?.length || 0) +
                      Object.keys(row.student.acknowledgedCorrections || {}).length;
                    return (
                      <div
                        key={row.student.id}
                        className="flex flex-col gap-2.5 p-3.5 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-baseline gap-2">
                            <span className="text-sm font-semibold text-[var(--ink)]">
                              {row.student.name}
                            </span>
                            <span className="text-[12px] font-medium text-[var(--muted)] tabular-nums">
                              {row.student.displayId}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-[var(--muted)] tabular-nums">
                            {row.totalRequired === 0 ? (
                              <span>No required materials yet</span>
                            ) : (
                              <span>
                                {row.completedCount} of {row.totalRequired} complete ·{" "}
                                {row.remainingCount} remaining
                              </span>
                            )}
                            <span>·</span>
                            <span>
                              {ackCount} {ackCount === 1 ? "acknowledgement" : "acknowledgements"}
                            </span>
                          </div>
                          {row.totalRequired > 0 && (
                            <div className="max-w-xs pt-0.5">
                              <HorizontalProgressBar
                                value={row.completedCount}
                                max={row.totalRequired}
                                label={`${row.student.name} progress`}
                                color={row.status === "complete" ? "var(--success)" : "var(--primary)"}
                                heightClass="h-1.5"
                              />
                            </div>
                          )}
                        </div>

                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() => setSelectedStudentId(row.student.id)}
                          className="shrink-0"
                        >
                          View details
                        </Button>
                      </div>
                    );
                  })}
                </div>
              )}

              {totalPages > 1 && (
                <div className="flex items-center justify-between pt-1">
                  <Button
                    variant="outline"
                    size="xs"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Previous</span>
                  </Button>
                  <span className="text-[13px] text-[var(--muted)] tabular-nums">
                    Page {safePage} / {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="xs"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    <span>Next</span>
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                </div>
              )}
            </div>
          )}

          {activeTab === "corrections" && (
            <div className="space-y-4">
              {courseChanges.length === 0 ? (
                <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)] p-5 text-sm text-[var(--muted)]">
                  No deadline or course-fact corrections have been published yet in this course. Publish a correction (for example, on Week 08 Lab 7) to inspect revision-specific student acknowledgement counts and prior recorded downloads.
                </div>
              ) : (
                <>
                  {courseChanges.length > 1 && (
                    <div>
                      <label
                        htmlFor="correction-select"
                        className="block text-[13px] font-medium text-[var(--ink)]"
                      >
                        Select correction revision
                      </label>
                      <select
                        id="correction-select"
                        value={activeCorrection?.id || ""}
                        onChange={(e) => {
                          setSelectedCorrectionId(e.target.value);
                          setCorrPage(1);
                        }}
                        className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
                      >
                        {courseChanges.map((ch) => {
                          const fl = facts.find((f) => f.id === ch.factId)?.label || ch.factId;
                          return (
                            <option key={ch.id} value={ch.id}>
                              {fl} (Rev {ch.revision}: {formatFactDate(ch.oldValue)} →{" "}
                              {formatFactDate(ch.newValue)})
                            </option>
                          );
                        })}
                      </select>
                    </div>
                  )}

                  {activeCorrection && activeFact && (
                    <div className="rounded-[var(--radius-md)] border border-[var(--correction-border)] bg-[var(--correction-bg)] p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 font-semibold text-[var(--correction)]">
                          <FilePenLine className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>
                            {activeFact.label} (Revision {activeCorrection.revision})
                          </span>
                        </div>
                        <span className="text-[13px] text-[var(--muted)] tabular-nums">
                          {formatTimestamp(activeCorrection.publishedAt)}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 gap-2 rounded-[var(--radius-sm)] border border-[var(--correction-border)] bg-[var(--surface)] p-3 text-sm sm:grid-cols-2 tabular-nums">
                        <div>
                          <span className="block text-[12px] text-[var(--muted)]">Previous fact</span>
                          <span className="font-medium text-[var(--ink)]">
                            {formatFactDate(activeCorrection.oldValue)}
                          </span>
                        </div>
                        <div>
                          <span className="block text-[12px] text-[var(--muted)]">
                            Authoritative current fact
                          </span>
                          <span className="font-semibold text-[var(--primary)]">
                            {formatFactDate(activeFact.value)}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] font-medium tabular-nums">
                          <span className="text-[var(--ink)]">
                            {correctionStats.acknowledgedCount} of {correctionStats.totalStudents}{" "}
                            simulated students acknowledged
                          </span>
                          <span className="text-[var(--muted)]">
                            {correctionStats.notAcknowledgedCount} not yet acknowledged
                          </span>
                        </div>
                        <HorizontalProgressBar
                          value={correctionStats.acknowledgedCount}
                          max={correctionStats.totalStudents}
                          label="Correction acknowledgement rate"
                          color="var(--success)"
                        />
                      </div>

                      <div className="flex items-start gap-2 rounded-[var(--radius-sm)] border border-[var(--correction-border)] bg-[var(--surface)] px-3 py-2 text-[13px] text-[var(--ink)]">
                        <Download className="mt-0.5 h-4 w-4 shrink-0 text-[var(--correction)]" aria-hidden="true" />
                        <span>
                          <strong>{correctionStats.priorDownloadCount}</strong>{" "}
                          {correctionStats.priorDownloadCount === 1 ? "student has" : "students have"}{" "}
                          a recorded download request predating this correction (note: a prior download request does not prove whether a student retained or read the file).
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Filtered student acknowledgement list */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <select
                      aria-label="Filter correction roster"
                      value={correctionFilter}
                      onChange={(e) => {
                        setCorrectionFilter(e.target.value);
                        setCorrPage(1);
                      }}
                      className="h-9 rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-2.5 text-sm text-[var(--ink)]"
                    >
                      <option value="all">All students ({students.length})</option>
                      <option value="acknowledged">
                        Acknowledged ({correctionStats.acknowledgedCount})
                      </option>
                      <option value="pending">
                        Not yet acknowledged ({correctionStats.notAcknowledgedCount})
                      </option>
                      <option value="priorDownload">
                        Prior download before correction ({correctionStats.priorDownloadCount})
                      </option>
                    </select>
                    <span className="text-[13px] text-[var(--muted)] tabular-nums">
                      Page {safeCorrPage} of {corrTotalPages}
                    </span>
                  </div>

                  <div className="divide-y divide-[var(--border)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)]">
                    {pagedCorrStudents.map((stu) => {
                      const acked = activeCorrection && stu.acknowledgedCorrections?.[activeCorrection.id];
                      const hadPrior = activeFactResourceIds.some((resId) => {
                        const dl = stu.priorDownloadIds?.[resId];
                        if (!dl || !activeCorrection) return false;
                        return new Date(dl.at).getTime() < new Date(activeCorrection.publishedAt).getTime();
                      });
                      return (
                        <div
                          key={stu.id}
                          className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-sm"
                        >
                          <div className="min-w-0">
                            <span className="font-semibold text-[var(--ink)]">{stu.name}</span>{" "}
                            <span className="text-[12px] text-[var(--muted)] tabular-nums">
                              {stu.displayId}
                            </span>
                            {hadPrior && (
                              <span className="ml-2 text-[12px] text-[var(--correction)]">
                                · Prior download recorded
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <span
                              className={
                                acked
                                  ? "text-[13px] font-semibold text-[var(--success)]"
                                  : "text-[13px] text-[var(--muted)]"
                              }
                            >
                              {acked ? "Acknowledged" : "Pending"}
                            </span>
                            <Button
                              variant="outline"
                              size="xs"
                              onClick={() => setSelectedStudentId(stu.id)}
                            >
                              View details
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {corrTotalPages > 1 && (
                    <div className="flex items-center justify-between pt-1">
                      <Button
                        variant="outline"
                        size="xs"
                        disabled={safeCorrPage <= 1}
                        onClick={() => setCorrPage((p) => Math.max(1, p - 1))}
                      >
                        <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Previous</span>
                      </Button>
                      <Button
                        variant="outline"
                        size="xs"
                        disabled={safeCorrPage >= corrTotalPages}
                        onClick={() => setCorrPage((p) => Math.min(corrTotalPages, p + 1))}
                      >
                        <span>Next</span>
                        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {activeTab === "difficulties" && (
            <ClarificationWorkspaceTab
              course={course}
              resources={resources}
              onOpenResource={(res) => {
                onClose();
                onOpenResource?.(res);
              }}
              onCorrectFact={(res) => {
                onClose();
                onCorrectFact?.(res);
              }}
              onReplaceFile={(res) => {
                onClose();
                onReplaceFile?.(res);
              }}
            />
          )}
        </div>
      )}
    </Drawer>
  );
}
