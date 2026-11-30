import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  BookCheck,
  Brain,
  CheckCircle2,
  Clock,
  Compass,
  GitBranch,
  GraduationCap,
  NotebookPen,
  RefreshCw,
  ShieldAlert,
  BookOpenCheck,
  X,
} from "lucide-react";
import { Tabs } from "@/components/common/Tabs";
import { EmptyState } from "@/components/common/EmptyState";
import { HorizontalProgressBar } from "@/components/common/HorizontalProgressBar";
import { Button } from "@/components/ui/button";
import { GuidedPracticeQuestion } from "@/components/learning/GuidedPracticeQuestion";
import { ConceptMap } from "@/components/learning/ConceptMap";
import { RecallSession } from "@/components/learning/RecallSession";
import { PrepPackDrawer } from "@/components/modules/PrepPackDrawer";
import { AnimatedNumber, MotionList } from "@/components/motion/MotionSystem";
import { usePanelMotion } from "@/components/motion/hooks";
import { useCourseFlow } from "@/store/useCourseFlow";
import {
  getLearningToday,
  addDaysIso,
  getConfidenceCalibration,
  getNextBestActions,
  getPrerequisiteRescue,
  getRetentionQueue,
  getUnderstandingSummary,
} from "@/utils/learningEngine";
import { formatDateTime } from "@/utils/format";
import { cn } from "@/lib/utils";

const STATUS_META = {
  demonstrated: {
    label: "Demonstrated",
    badgeClass: "bg-[var(--success-bg)] text-[var(--success)] border-[var(--success)]/30",
  },
  needs_review: {
    label: "Needs review",
    badgeClass: "bg-[var(--correction-bg)] text-[var(--correction)] border-[var(--correction-border)]",
  },
  recheck_required: {
    label: "Recheck required",
    badgeClass: "bg-[var(--error-bg)] text-[var(--error)] border-[var(--error)]/30",
  },
  not_assessed: {
    label: "Not assessed",
    badgeClass: "bg-[var(--surface-muted)] text-[var(--muted)] border-[var(--border)]",
  },
};

export function MyLearningPage() {
  const { state } = useCourseFlow();
  return <LearningWorkspace key={state.activeCourseId} />;
}

function LearningWorkspace() {
  const {
    state,
    activeCourse,
    submitLearningAttempt,
    saveMistakeNote,
    setExternalLearning,
    decideRecommendation,
    saveOrPublishPrepPack,
  } = useCourseFlow();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTab = searchParams.get("tab") || "overview";
  const activeTab = ["overview", "concepts", "practice", "mistakes"].includes(initialTab) ? initialTab : "overview";
  const selectedConceptId = searchParams.get("concept");
  const setSelectedConceptId = id => setSearchParams({ tab: "concepts", concept: id });
  const [practiceSelection, setPracticeSelection] = useState(null);
  const activePracticeQuestionId = practiceSelection?.query === searchParams.toString() ? practiceSelection.id : null;
  const setActivePracticeQuestionId = id => setPracticeSelection({ id, query: searchParams.toString() });
  const [mistakeNotesDraft, setMistakeNotesDraft] = useState({});
  const [resolvingMistakeId, setResolvingMistakeId] = useState(null);
  const [mistakeSearch, setMistakeSearch] = useState("");
  const [mistakeFilter, setMistakeFilter] = useState("all");
  const [recoveryPackId, setRecoveryPackId] = useState(null);
  const [recallFilter, setRecallFilter] = useState("due");
  const contentRef = usePanelMotion(activeTab);

  const courseId = state.activeCourseId;
  const understanding = useMemo(
    () => getUnderstandingSummary(state, courseId, "demo-student", getLearningToday()),
    [state, courseId]
  );
  const calibration = useMemo(
    () => getConfidenceCalibration(state, courseId, "demo-student"),
    [state, courseId]
  );
  const retention = useMemo(
    () => getRetentionQueue(state, courseId, "demo-student", getLearningToday()),
    [state, courseId]
  );
  const nextActions = useMemo(
    () => getNextBestActions(state, courseId, "demo-student", getLearningToday()),
    [state, courseId]
  );

  const courseQuestions = useMemo(
    () => (state.conceptQuestions || []).filter((q) => q.courseId === courseId),
    [state.conceptQuestions, courseId]
  );
  const courseMistakes = useMemo(
    () =>
      (state.mistakeNotebook || []).filter(
        (m) => m.courseId === courseId && m.studentId === "demo-student"
      ),
    [state.mistakeNotebook, courseId]
  );

  const handleTabChange = (tabId) => {
    setActivePracticeQuestionId(null);
    setSearchParams({ tab: tabId });
  };

  const activeConceptStatus =
    understanding.conceptStatuses.find((c) => c.concept.id === selectedConceptId) ||
    understanding.conceptStatuses.find((c) => c.status === "needs_review") ||
    understanding.conceptStatuses[0] ||
    null;

  const activeRescue = activeConceptStatus
    ? getPrerequisiteRescue(state, courseId, activeConceptStatus.concept.id, "demo-student")
    : null;

  const activePracticeQuestion =
    courseQuestions.find((q) => q.id === activePracticeQuestionId) ||
    retention.dueItems.find(item => item.concept.id === searchParams.get("concept"))?.question ||
    courseQuestions.find((q) => q.conceptId === searchParams.get("concept")) ||
    retention.dueItems[0]?.question ||
    courseQuestions[0] ||
    null;

  const filteredMistakes = courseMistakes.filter(m => {
    const question = courseQuestions.find(q => q.id === m.questionId);
    const concept = understanding.conceptStatuses.find(c => c.concept.id === m.conceptId)?.concept;
    return (mistakeFilter === "all" || m.status === mistakeFilter) &&
      `${question?.prompt || ""} ${concept?.title || ""} ${m.note || ""}`.toLowerCase().includes(mistakeSearch.toLowerCase());
  });
  const createRecoveryPack = () => {
    const confirmed = activeRescue?.weakPrerequisites.filter(w => w.gapConfidence === "confirmed") || [];
    const ids = new Set(confirmed.map(w => w.concept.id));
    const resources = state.resources.filter(r => r.courseId === courseId && r.status === "published" && (state.materialConceptLinks?.[r.id] || []).some(id => ids.has(id)));
    if (!resources.length) return;
    const id = `recovery-demo-student-${activeConceptStatus.concept.id}`;
    saveOrPublishPrepPack({ id, courseId, purpose: "recovery", moduleId: activeConceptStatus.concept.moduleId, title: `Recovery: ${activeConceptStatus.concept.shortLabel}`, subtitle: "Practice foundations identified by your checks", instructions: "Review these resources, then attempt an independent follow-up check in My Learning.", requiredResourceIds: resources.map(r => r.id), status: "published" });
    setRecoveryPackId(id);
  };

  if (state.role === "professor") {
    return (
      <div className="space-y-6">
        <header>
          <h1 className="text-[24px] font-bold tracking-tight text-[var(--ink)]">
            Student Learning Preview
          </h1>
          <p className="mt-1 text-[14px] text-[var(--muted)]">
            Switch to Student mode in the sidebar to interact with My Learning, or open Learning Insights for class-wide analytics.
          </p>
        </header>
        <Button variant="accent" onClick={() => navigate("/learning-insights")}>
          Open Professor Learning Insights
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[12.5px] font-medium text-[var(--muted)]">
            {activeCourse?.code} · {activeCourse?.title}
          </p>
          <h1 className="mt-0.5 text-[24px] sm:text-[28px] font-bold tracking-tight text-[var(--ink)]">
            My Learning
          </h1>
          <p className="mt-1 text-[14px] text-[var(--body)]">
            Track what you have completed, what you can demonstrate, and what to revise next.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => navigate("/study-plan")}>
            <Clock className="h-4 w-4" aria-hidden="true" />
            <span>Study Plan</span>
          </Button>
          {retention.totalDue > 0 && (
            <Button
              variant="accent"
              size="sm"
              onClick={() => handleTabChange("practice")}
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>Daily Recall ({retention.totalDue} due)</span>
            </Button>
          )}
        </div>
      </header>

      <Tabs
        activeTab={activeTab}
        onChange={handleTabChange}
        ariaLabel="My Learning sections"
        tabs={[
          { id: "overview", label: "Overview" },
          { id: "concepts", label: "Concept Map", count: understanding.totalConcepts },
          { id: "practice", label: "Practice & Recall", count: retention.totalDue },
          {
            id: "mistakes",
            label: "Mistake Notebook",
            count: courseMistakes.filter((m) => m.status === "open").length,
          },
        ]}
      />

      {understanding.totalConcepts === 0 ? (
        <EmptyState
          icon={Brain}
          title="No concept graph configured for this course yet"
          description="Your instructor has not mapped concepts or practice checks for this course yet. Required materials and announcements remain available."
          action={
            <Button variant="outline" onClick={() => navigate("/modules")}>
              Go to Modules
            </Button>
          }
        />
      ) : (
        <div ref={contentRef}>
          {activeTab === "overview" && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="space-y-6 lg:col-span-8 min-w-0">
                {/* 3-Indicator Understanding Layer */}
                <section
                  data-motion-summary=""
                  className="rounded-[var(--radius-feature)] border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-[16px] font-bold text-[var(--ink)]">
                      Understanding Layer
                    </h2>
                    <span className="text-[12.5px] text-[var(--muted)]">
                      {understanding.notAssessedCount} concepts not assessed yet
                    </span>
                  </div>
                  <p className="text-[12px] leading-relaxed text-[var(--muted)]">Completion tracks required materials. Demonstrated understanding needs two different independent checks, or one check after recorded external study. Recently verified reflects a successful independent check in the last seven days, after any conceptual correction.</p>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)]/60 p-3.5 space-y-2">
                      <span className="text-[12px] font-medium text-[var(--muted)]">
                        Materials completed
                      </span>
                      <div className="text-[22px] font-bold tabular-nums text-[var(--ink)]">
                        <AnimatedNumber value={understanding.completedPercent} suffix="%" />
                      </div>
                      <HorizontalProgressBar
                        value={understanding.completedCount}
                        max={Math.max(1, understanding.totalRequired)}
                        color="var(--accent)"
                        label="Materials completed"
                      />
                      <p className="text-[11.5px] text-[var(--muted)]">
                        {understanding.completedCount} of {understanding.totalRequired} required items
                      </p>
                    </div>

                    <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)]/60 p-3.5 space-y-2">
                      <span className="text-[12px] font-medium text-[var(--muted)]">
                        Demonstrated understanding
                      </span>
                      <div className="text-[22px] font-bold tabular-nums text-[var(--success)]">
                        <AnimatedNumber value={understanding.demonstratedPercent} suffix="%" />
                      </div>
                      <HorizontalProgressBar
                        value={understanding.demonstratedCount}
                        max={Math.max(1, understanding.totalConcepts)}
                        color="var(--success)"
                        label="Demonstrated understanding"
                      />
                      <p className="text-[11.5px] text-[var(--muted)]">
                        {understanding.demonstratedCount} of {understanding.totalConcepts} concepts verified
                      </p>
                    </div>

                    <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)]/60 p-3.5 space-y-2">
                      <span className="text-[12px] font-medium text-[var(--muted)]">
                        Recently verified (7d)
                      </span>
                      <div className="text-[22px] font-bold tabular-nums text-[var(--ink)]">
                        <AnimatedNumber value={understanding.recentlyVerifiedPercent} suffix="%" />
                      </div>
                      <HorizontalProgressBar
                        value={understanding.recentlyVerifiedCount}
                        max={Math.max(1, understanding.totalConcepts)}
                        color="var(--purple)"
                        label="Recently verified"
                      />
                      <p className="text-[11.5px] text-[var(--muted)]">
                        {understanding.recentlyVerifiedCount} concepts checked this week
                      </p>
                    </div>
                  </div>
                </section>

                {/* Next Best Action Engine */}
                <section className="rounded-[var(--radius-feature)] border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Compass className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                      <h2 className="text-[16px] font-bold text-[var(--ink)]">
                        Next Best Actions
                      </h2>
                    </div>
                    <span className="text-[12px] text-[var(--muted)]">
                      Suggested for you
                    </span>
                  </div>

                  {nextActions.length === 0 ? (
                    <p className="text-[13.5px] text-[var(--muted)]">
                      You are caught up on all active recommendations for today.
                    </p>
                  ) : (
                    <MotionList identity={nextActions.map(a => a.id).join(':')}>
                    <ul className="space-y-2.5">
                      {nextActions.map((act) => (
                        <li
                          key={act.id}
                          data-motion-item={act.id}
                          className="flex flex-col gap-3 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)]/40 p-3.5 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="space-y-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-[14px] font-semibold text-[var(--ink)]">
                                {act.title}
                              </span>
                              <span className="rounded-full bg-[var(--soft-blue)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent)]">
                                ~{act.estimatedMinutes} min
                              </span>
                            </div>
                            <p className="text-[12.5px] text-[var(--body)]">{act.reason}</p>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                            <Button
                              variant="accent"
                              size="sm"
                              onClick={() => navigate(act.targetRoute)}
                            >
                              <span>Start</span>
                              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                decideRecommendation(act.id, "deferred", addDaysIso(getLearningToday(), 2))
                              }
                            >
                              Defer
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`Dismiss ${act.title}`}
                              onClick={() => decideRecommendation(act.id, "dismissed")}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        </li>
                      ))}
                    </ul>
                    </MotionList>
                  )}
                </section>
              </div>

              {/* Right Column: Confidence Calibration + External Learning */}
              <div className="space-y-6 lg:col-span-4 min-w-0">
                <section className="rounded-[var(--radius-feature)] border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
                  <div className="flex items-center gap-2">
                    <GraduationCap className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                    <h2 className="text-[15.5px] font-bold text-[var(--ink)]">
                      Confidence Calibration
                    </h2>
                  </div>
                  {calibration.sampleSize === 0 ? (
                    <p className="text-[13px] text-[var(--muted)]">
                      Rate your confidence on practice checks to compare expectation vs. accuracy.
                    </p>
                  ) : (
                    <>
                      <div className="grid grid-cols-2 gap-3 rounded-[var(--radius-sm)] bg-[var(--surface-muted)] p-3">
                        <div>
                          <div className="text-[11.5px] text-[var(--muted)]">Avg confidence</div>
                          <div className="text-[19px] font-bold tabular-nums text-[var(--ink)]">
                            <AnimatedNumber value={calibration.avgConfidence} suffix="%" />
                          </div>
                        </div>
                        <div>
                          <div className="text-[11.5px] text-[var(--muted)]">Actual accuracy</div>
                          <div className="text-[19px] font-bold tabular-nums text-[var(--success)]">
                            <AnimatedNumber value={calibration.actualAccuracy} suffix="%" />
                          </div>
                        </div>
                      </div>
                      <p className="text-[13px] font-medium text-[var(--ink)]">
                        {calibration.label}{" "}
                        <span className="text-[var(--muted)] font-normal">
                          (gap {calibration.signedGap > 0 ? `+${calibration.signedGap}` : calibration.signedGap}% · n={calibration.sampleSize})
                        </span>
                      </p>
                      <p className="text-[11.5px] text-[var(--muted)]">
                        Private self-reflection only. Confidence ratings are never used for grading.
                      </p>
                    </>
                  )}
                </section>

                <section className="rounded-[var(--radius-feature)] border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
                  <div className="flex items-center gap-2">
                    <BookCheck className="h-4 w-4 text-[var(--success)]" aria-hidden="true" />
                    <h2 className="text-[15.5px] font-bold text-[var(--ink)]">
                      Prior / External Learning
                    </h2>
                  </div>
                  <p className="text-[12.5px] text-[var(--body)]">
                    Already studied a topic outside class? Mark it here, then pass one quick check to verify understanding.
                  </p>
                  <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                    {understanding.conceptStatuses.map((cs) => (
                      <div
                        key={cs.concept.id}
                        className="flex items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-[var(--border)] px-3 py-2"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-[13px] font-medium text-[var(--ink)]">
                            {cs.concept.shortLabel}
                          </div>
                          <div className="text-[11px] text-[var(--muted)]">
                            {cs.externalStatus === "verified"
                              ? "Verified via check"
                              : cs.externalStatus === "self_assessed"
                              ? "Self-assessed (check recommended)"
                              : STATUS_META[cs.status]?.label}
                          </div>
                        </div>
                        {cs.externalStatus ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              setExternalLearning({ conceptId: cs.concept.id, status: null })
                            }
                          >
                            Clear
                          </Button>
                        ) : (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              setExternalLearning({
                                conceptId: cs.concept.id,
                                status: "self_assessed",
                              })
                            }
                          >
                            Mark studied
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            </div>
          )}

          {activeTab === "concepts" && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="space-y-3 lg:col-span-7 min-w-0">
                <h2 className="text-[16px] font-bold text-[var(--ink)] flex items-center gap-2">
                  <GitBranch className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                  <span>Course Concept Dependency Graph</span>
                </h2>
                <ConceptMap items={understanding.conceptStatuses} selectedId={activeConceptStatus?.concept.id} onSelect={setSelectedConceptId} />
                <div aria-label="Concept list" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {understanding.conceptStatuses.map((cs) => {
                    const meta = STATUS_META[cs.status] || STATUS_META.not_assessed;
                    const isSelected = activeConceptStatus?.concept.id === cs.concept.id;
                    return (
                      <button
                        key={cs.concept.id}
                        type="button"
                        onClick={() => setSelectedConceptId(cs.concept.id)}
                        aria-pressed={isSelected}
                        className={cn(
                          "text-left rounded-[var(--radius-md)] border p-4 transition-colors space-y-2",
                          isSelected
                            ? "border-[var(--accent)] bg-[var(--soft-blue)]/50"
                            : "border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-muted)]/60"
                        )}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <span className="text-[14px] font-semibold text-[var(--ink)]">
                            {cs.concept.title}
                          </span>
                          <span
                            className={cn(
                              "shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-semibold",
                              meta.badgeClass
                            )}
                          >
                            {meta.label}
                          </span>
                        </div>
                        <p className="text-[12.5px] text-[var(--body)] line-clamp-2">
                          {cs.concept.description}
                        </p>
                        <div className="flex flex-wrap items-center gap-3 text-[11.5px] text-[var(--muted)]">
                          <span>
                            {cs.attemptCount > 0
                              ? `${cs.accuracy}% accuracy · ${cs.attemptCount} checks (${cs.assistedAttemptCount || 0} assisted)`
                              : "No checks yet"}
                          </span>
                          <span>
                            Prereqs: {cs.concept.prerequisiteIds.length}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="lg:col-span-5 min-w-0 space-y-4">
                {activeConceptStatus && (
                  <section className="rounded-[var(--radius-feature)] border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
                    <div>
                      <h3 className="text-[16px] font-bold text-[var(--ink)]">
                        {activeConceptStatus.concept.title}
                      </h3>
                      <p className="mt-1 text-[13px] text-[var(--body)]">
                        {activeConceptStatus.concept.description}
                      </p>
                    </div>
                    <Button variant="accent" size="sm" onClick={() => setSearchParams({tab:"practice",concept:activeConceptStatus.concept.id})}>Practice this concept</Button>
                    <div className="space-y-2">
                      {state.resources.filter(r => r.courseId === courseId && r.status === "published" && (state.materialConceptLinks?.[r.id] || []).includes(activeConceptStatus.concept.id)).map(r => <button key={r.id} type="button" onClick={() => navigate(`/modules?resource=${r.id}`)} className="block text-left text-[13px] text-[var(--accent)] underline underline-offset-4">{r.title}</button>)}
                    </div>

                    {activeRescue?.needed ? (
                      <div className="rounded-[var(--radius-md)] border border-[var(--correction-border)] bg-[var(--correction-bg)]/50 p-4 space-y-3">
                        <div className="flex items-start gap-2">
                          <ShieldAlert
                            className="mt-0.5 h-4 w-4 shrink-0 text-[var(--correction)]"
                            aria-hidden="true"
                          />
                          <div>
                            <h4 className="text-[13.5px] font-bold text-[var(--ink)]">
                              Prerequisite Rescue Recommended (~{activeRescue.recoveryMinutes} min)
                            </h4>
                            <p className="text-[12.5px] text-[var(--body)]">
                              A diagnostic can check whether these foundations would help with{" "}
                              {activeConceptStatus.concept.shortLabel}:
                            </p>
                          </div>
                        </div>
                        <ul className="space-y-1.5 text-[12.5px]">
                          {activeRescue.weakPrerequisites.map((wp) => (
                            <li
                              key={wp.concept.id}
                              className="flex items-center justify-between rounded-[var(--radius-xs)] bg-[var(--surface)] px-3 py-1.5 border border-[var(--border)]"
                            >
                              <span className="font-medium text-[var(--ink)]">
                                {wp.concept.title}
                              </span>
                              <span className="text-[11.5px] text-[var(--correction)]">
                                {wp.gapConfidence === "confirmed" ? "Gap supported by checks" : "Suspected gap · check first"}
                              </span>
                            </li>
                          ))}
                        </ul>
                        {activeRescue.diagnosticQuestions[0] && (
                          <GuidedPracticeQuestion
                            question={activeRescue.diagnosticQuestions[0]}
                            conceptTitle={activeRescue.weakPrerequisites[0]?.concept.shortLabel}
                            mode="diagnostic"
                            onSubmitAttempt={submitLearningAttempt}
                          />
                        )}
                        {activeRescue.weakPrerequisites.some(w => w.gapConfidence === "confirmed") && (
                          <Button variant="outline" size="sm" onClick={createRecoveryPack}>Open Recovery Prep Pack</Button>
                        )}
                      </div>
                    ) : (
                      <div className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-muted)]/60 p-3 text-[13px] text-[var(--body)]">
                        <CheckCircle2
                          className="mr-1.5 inline h-4 w-4 text-[var(--success)]"
                          aria-hidden="true"
                        />
                        {activeConceptStatus.concept.prerequisiteIds.length ? "No prerequisite follow-up is currently suggested." : "This is a foundational concept with no prerequisites."}
                      </div>
                    )}
                  </section>
                )}
              </div>
            </div>
          )}

          {activeTab === "practice" && (
            <div className="space-y-5">
            <RecallSession courseId={courseId} retention={retention} questions={courseQuestions} onSubmitAttempt={submitLearningAttempt} />
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-4 min-w-0">
                <section className="rounded-[var(--radius-feature)] border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3">
                  <h2 className="text-[15px] font-bold text-[var(--ink)]">
                    Daily Recall Queue ({retention.totalDue} due)
                  </h2>
                  <div className="flex gap-2" aria-label="Recall queue filter">{["due", "upcoming"].map(filter => <button key={filter} type="button" aria-pressed={recallFilter === filter} onClick={() => setRecallFilter(filter)} className={cn("rounded-lg border px-3 py-1.5 text-xs",recallFilter === filter ? "border-[var(--accent)] text-[var(--accent)] bg-[var(--soft-blue)]" : "border-[var(--border)] text-[var(--muted)]")}>{filter === "due" ? "Due now" : "Upcoming"}</button>)}</div>
                  {(recallFilter === "due" ? retention.dueItems : retention.upcomingItems).length === 0 ? (
                    <p className="text-[12.5px] text-[var(--muted)]">
                      {recallFilter === "due" ? "No spaced recall items are due right now." : "No upcoming reviews scheduled yet. Independent practice builds your review queue."}
                    </p>
                  ) : (
                    <ul className="space-y-2">
                      {(recallFilter === "due" ? retention.dueItems : retention.upcomingItems).map((item) => (
                        <li key={item.concept.id}>
                          <button
                            type="button"
                            onClick={() =>
                              item.question && setActivePracticeQuestionId(item.question.id)
                            }
                            className="w-full text-left rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-muted)]/60 p-3 hover:border-[var(--accent)] transition-colors"
                          >
                            <div className="text-[13.5px] font-semibold text-[var(--ink)]">
                              {item.concept.shortLabel}
                            </div>
                            <div className="text-[11.5px] text-[var(--muted)]">
                              {item.daysSinceLast}d ago · Next review {item.dueDate}
                            </div>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>

                <section className="rounded-[var(--radius-feature)] border border-[var(--border)] bg-[var(--surface)] p-4 space-y-2">
                  <h2 className="text-[15px] font-bold text-[var(--ink)]">All Practice Checks</h2>
                  <div className="space-y-1.5 max-h-80 overflow-y-auto pr-1">
                    {courseQuestions.map((q) => {
                      const concept = understanding.conceptStatuses.find(
                        (c) => c.concept.id === q.conceptId
                      )?.concept;
                      return (
                        <button
                          key={q.id}
                          type="button"
                          onClick={() => setActivePracticeQuestionId(q.id)}
                          className={cn(
                            "w-full text-left rounded-[var(--radius-sm)] border px-3 py-2 text-[12.5px] transition-colors",
                            activePracticeQuestion?.id === q.id
                              ? "border-[var(--accent)] bg-[var(--soft-blue)] text-[var(--ink)] font-semibold"
                              : "border-[var(--border)] bg-[var(--surface)] text-[var(--body)] hover:bg-[var(--surface-muted)]"
                          )}
                        >
                          <div className="text-[11px] text-[var(--muted)]">
                            {concept?.shortLabel}
                          </div>
                          <div className="line-clamp-2">{q.prompt}</div>
                        </button>
                      );
                    })}
                  </div>
                </section>
              </div>

              <div className="lg:col-span-8 min-w-0">
                {activePracticeQuestion ? (
                  <GuidedPracticeQuestion
                    key={activePracticeQuestion.id}
                    question={activePracticeQuestion}
                    conceptTitle={
                      understanding.conceptStatuses.find(
                        (c) => c.concept.id === activePracticeQuestion.conceptId
                      )?.concept.shortLabel
                    }
                    mode={
                      retention.dueItems.some(
                        (d) => d.question?.id === activePracticeQuestion.id
                      )
                        ? "recall"
                        : "practice"
                    }
                    onSubmitAttempt={payload => { setActivePracticeQuestionId(activePracticeQuestion.id); return submitLearningAttempt(payload); }}
                  />
                ) : (
                  <EmptyState
                    icon={BookOpenCheck}
                    title="No practice checks available"
                    description="Select a concept or check back once questions are published."
                  />
                )}
                {activePracticeQuestion && courseQuestions.some(q => q.conceptId === activePracticeQuestion.conceptId && q.id !== activePracticeQuestion.id) && <Button className="mt-3" variant="outline" size="sm" onClick={() => setActivePracticeQuestionId(courseQuestions.find(q => q.conceptId === activePracticeQuestion.conceptId && q.id !== activePracticeQuestion.id).id)}>Try an alternative check</Button>}
              </div>
            </div>
            </div>
          )}

          {activeTab === "mistakes" && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-3">
                <input aria-label="Search mistakes" value={mistakeSearch} onChange={e => setMistakeSearch(e.target.value)} placeholder="Search concepts, questions or notes" className="min-w-0 flex-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm" />
                <select aria-label="Filter mistakes" value={mistakeFilter} onChange={e => setMistakeFilter(e.target.value)} className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm"><option value="all">All mistakes</option><option value="open">Needs follow-up</option><option value="resolved">Improvement demonstrated</option></select>
              </div>
              {filteredMistakes.length === 0 ? (
                <EmptyState
                  icon={NotebookPen}
                  title={courseMistakes.length ? "No matching mistakes" : "Your Mistake Notebook is empty"}
                  description={courseMistakes.length ? "Try another search or filter. Your learning history is preserved." : "Incorrect practice or recall checks are automatically captured here so you can reflect and re-verify later."}
                />
              ) : (
                <div className="space-y-3">
                  {filteredMistakes.map((mistake) => {
                    const q = courseQuestions.find((item) => item.id === mistake.questionId);
                    const concept = understanding.conceptStatuses.find(
                      (c) => c.concept.id === mistake.conceptId
                    )?.concept;
                    const followup = courseQuestions.find(item => item.conceptId === mistake.conceptId && item.id !== mistake.questionId);
                    const draftNote =
                      mistakeNotesDraft[mistake.id] !== undefined
                        ? mistakeNotesDraft[mistake.id]
                        : mistake.note || "";

                    return (
                      <article
                        key={mistake.id}
                        className="rounded-[var(--radius-feature)] border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="rounded-full bg-[var(--soft-blue)] px-2.5 py-0.5 text-[11.5px] font-semibold text-[var(--accent)]">
                              {concept?.shortLabel || "Concept"}
                            </span>
                            <span
                              className={cn(
                                "rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold",
                                mistake.status === "resolved"
                                  ? "bg-[var(--success-bg)] text-[var(--success)]"
                                  : "bg-[var(--correction-bg)] text-[var(--correction)]"
                              )}
                            >
                              {mistake.status === "resolved" ? "Resolved with evidence" : "Needs follow-up"}
                            </span>
                          </div>
                          <span className="text-[12px] text-[var(--muted)]">
                            {formatDateTime(mistake.createdAt)}
                          </span>
                        </div>

                        {q && (
                          <div className="space-y-1">
                            <p className="text-[14px] font-semibold text-[var(--ink)]">{q.prompt}</p>
                            <p className="text-[12.5px] text-[var(--error)]">
                              Your earlier choice: {(() => {
                                const opt = q.options?.[mistake.selectedIndex];
                                if (!opt) return "Unknown";
                                return typeof opt === "object" ? (opt.text || opt.label || JSON.stringify(opt)) : String(opt);
                              })()}
                            </p>
                          </div>
                        )}

                        <div className="space-y-1.5">
                          <label
                            htmlFor={`mistake-note-${mistake.id}`}
                            className="block text-[12px] font-medium text-[var(--muted)]"
                          >
                            Personal reflection note
                          </label>
                          <div className="flex flex-col gap-2 sm:flex-row">
                            <input
                              id={`mistake-note-${mistake.id}`}
                              type="text"
                              value={draftNote}
                              onChange={(e) =>
                                setMistakeNotesDraft((prev) => ({
                                  ...prev,
                                  [mistake.id]: e.target.value,
                                }))
                              }
                              placeholder="What tripped you up, and what rule should you remember?"
                              className="flex-1 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-muted)]/40 px-3 py-2 text-[13px] text-[var(--ink)]"
                            />
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => saveMistakeNote(mistake.id, draftNote)}
                            >
                              Save note
                            </Button>
                          </div>
                        </div>

                        {mistake.status === "open" && q && (
                          <div>
                            {resolvingMistakeId === mistake.id ? (
                              <GuidedPracticeQuestion
                                question={followup || q}
                                conceptTitle={concept?.shortLabel}
                                mode="practice"
                                onSubmitAttempt={submitLearningAttempt}
                                onComplete={(res) => {
                                  if (res?.isCorrect && res.independent) setResolvingMistakeId(null);
                                }}
                              />
                            ) : (
                              <Button
                                variant="accent"
                                size="sm"
                                onClick={() => setResolvingMistakeId(mistake.id)}
                              >
                                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Verify understanding to resolve</span>
                              </Button>
                            )}
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}
      <PrepPackDrawer open={Boolean(recoveryPackId)} onClose={() => setRecoveryPackId(null)} prepPack={state.prepPacks.find(p => p.id === recoveryPackId)} onOpenResource={resource => navigate(`/modules?resource=${resource.id}`)} />
    </div>
  );
}
