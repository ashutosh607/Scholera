import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Activity,
  AlertCircle,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  EyeOff,
  GitBranch,
  Lightbulb,
  MessageSquareWarning,
  Plus,
} from "lucide-react";
import { AnimatedAccordion, AnimatedNumber, MotionList } from "@/components/motion/MotionSystem";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/common/EmptyState";
import { HorizontalProgressBar } from "@/components/common/HorizontalProgressBar";
import { useCourseFlow } from "@/store/useCourseFlow";
import { getProfessorLearningInsights } from "@/utils/learningEngine";
import { formatDateTime } from "@/utils/format";
import { cn } from "@/lib/utils";

export function LearningInsightsPage() {
  const { state } = useCourseFlow();
  return <InsightsWorkspace key={state.activeCourseId} />;
}

function InsightsWorkspace() {
  const {
    state,
    activeCourse,
    recordProfessorIntervention,
    updateConceptPrerequisites,
    updateQuestionHints,
  } = useCourseFlow();
  const navigate = useNavigate();

  const courseId = state.activeCourseId;
  const insights = useMemo(
    () => getProfessorLearningInsights(state, courseId),
    [state, courseId]
  );

  const courseConcepts = useMemo(
    () => (state.concepts || []).filter((c) => c.courseId === courseId),
    [state.concepts, courseId]
  );
  const courseQuestions = useMemo(
    () => (state.conceptQuestions || []).filter((q) => q.courseId === courseId),
    [state.conceptQuestions, courseId]
  );

  const [interventionNote, setInterventionNote] = useState("");
  const [interventionTargetId, setInterventionTargetId] = useState("");
  const [interventionType, setInterventionType] = useState("in_class_recap");
  const [interventionError, setInterventionError] = useState("");
  const [dagError, setDagError] = useState("");
  const [dagSuccess, setDagSuccess] = useState("");
  const [dagOpen, setDagOpen] = useState(false);
  const [hintsOpen, setHintsOpen] = useState(false);
  const [hintsSavedMsg, setHintsSavedMsg] = useState("");
  const [editingQuestionId, setEditingQuestionId] = useState(courseQuestions[0]?.id || "");
  const [hintDrafts, setHintDrafts] = useState({});

  const handleAddIntervention = (e) => {
    e.preventDefault();
    if (!interventionNote.trim()) return;
    const targetConcept =
      courseConcepts.find((c) => c.id === interventionTargetId) || courseConcepts[0];
    setInterventionError("");
    try {
      recordProfessorIntervention({
      courseId,
      targetType: "concept",
      targetId: targetConcept?.id || "course",
      targetLabel: targetConcept?.title || activeCourse?.title || "Course",
      actionType: interventionType,
      note: interventionNote.trim(),
    });
    setInterventionNote("");
    } catch (err) { setInterventionError(err.message || "Unable to save this teaching action."); }
  };

  const handleTogglePrereq = (concept, prereqId) => {
    setDagError("");
    setDagSuccess("");
    const current = concept.prerequisiteIds || [];
    const next = current.includes(prereqId)
      ? current.filter((id) => id !== prereqId)
      : [...current, prereqId];
    try {
      updateConceptPrerequisites(concept.id, next);
      setDagSuccess(`Updated prerequisites for ${concept.shortLabel}.`);
    } catch (err) {
      setDagError(err.message || "Unable to update prerequisites.");
    }
  };

  const selectedQuestion =
    courseQuestions.find((q) => q.id === editingQuestionId) || courseQuestions[0] || null;

  if (state.role === "student") {
    return (
      <div className="space-y-4">
        <h1 className="text-[24px] font-bold text-[var(--ink)]">Professor Learning Insights</h1>
        <p className="text-[14px] text-[var(--muted)]">
          Switch to Professor mode in the sidebar to view cohort understanding and Confusion Radar.
        </p>
        <Button variant="accent" onClick={() => navigate("/my-learning")}>
          Open My Learning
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
            Learning Insights
          </h1>
          <p className="mt-1 text-[14px] text-[var(--body)]">
            Compare material completion against demonstrated understanding and act on anonymized confusion hotspots.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => navigate("/clarifications")}>
          Open Clarifications
        </Button>
      </header>

      {insights.conceptInsights.length === 0 ? (
        <EmptyState
          icon={BarChart3}
          title="No concept analytics configured for this course"
          description="Add concepts and practice checks to see completion vs. understanding gaps and confusion hotspots."
        />
      ) : (
        <>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-4 py-3 text-[13px] text-[var(--body)]">
            <strong>Assessment coverage: <AnimatedNumber value={insights.assessmentCoverage || 0} suffix="%" /></strong> · {insights.assessedStudents || 0} of {insights.totalStudents || 0} students have recorded checks.
            {insights.hasSimulatedData && <p className="mt-1 text-[12px] text-[var(--muted)]">Demo cohort: completion records include {insights.simulatedStudents} simulated students. Understanding uses recorded assessment evidence only.</p>}
          </div>
          {/* 4 Summary Cards */}
          <section
            data-motion-summary=""
            aria-label="Course learning summary"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <div className="rounded-[var(--radius-feature)] border border-[var(--border)] bg-[var(--surface)] p-4 space-y-1">
              <span className="text-[12px] font-medium text-[var(--muted)]">
                Avg material completion
              </span>
              <div className="text-[24px] font-bold tabular-nums text-[var(--ink)]">
                <AnimatedNumber value={insights.avgCompletion} suffix="%" />
              </div>
              <p className="text-[12px] text-[var(--muted)]">Across {insights.totalStudents || 0} recorded students</p>
            </div>

            <div className="rounded-[var(--radius-feature)] border border-[var(--border)] bg-[var(--surface)] p-4 space-y-1">
              <span className="text-[12px] font-medium text-[var(--muted)]">
                Demonstrated understanding
              </span>
              {insights.hasSufficientCourseEvidence ? (
                <>
                  <div className="text-[24px] font-bold tabular-nums text-[var(--success)]">
                    <AnimatedNumber value={insights.avgUnderstanding} suffix="%" />
                  </div>
                  <p className="text-[12px] text-[var(--muted)]">
                    Across {insights.sufficientConceptCount} concept{insights.sufficientConceptCount === 1 ? "" : "s"} with ≥{insights.minAssessmentThreshold} assessed
                  </p>
                </>
              ) : (
                <>
                  <div className="text-[18px] font-bold text-[var(--ink)] pt-1">
                    Insufficient evidence
                  </div>
                  <p className="text-[12px] text-[var(--muted)]">
                    {insights.assessedStudents} of {insights.totalStudents} assessed · min {insights.minAssessmentThreshold}/concept
                  </p>
                </>
              )}
            </div>

            <div className="rounded-[var(--radius-feature)] border border-[var(--border)] bg-[var(--surface)] p-4 space-y-1">
              <span className="text-[12px] font-medium text-[var(--muted)]">
                Completion–understanding gap
              </span>
              {insights.hasSufficientCourseEvidence && insights.completionUnderstandingGap !== null ? (
                <>
                  <div className="text-[24px] font-bold tabular-nums text-[var(--correction)]">
                    <AnimatedNumber value={insights.completionUnderstandingGap} suffix=" pts" />
                  </div>
                  <p className="text-[12px] text-[var(--muted)]">Assessed cohort completion vs. mastery</p>
                </>
              ) : (
                <>
                  <div className="text-[18px] font-bold text-[var(--ink)] pt-1">
                    Insufficient evidence
                  </div>
                  <p className="text-[12px] text-[var(--muted)]">Requires ≥{insights.minAssessmentThreshold} assessed students</p>
                </>
              )}
            </div>

            <div className="rounded-[var(--radius-feature)] border border-[var(--border)] bg-[var(--surface)] p-4 space-y-1">
              <span className="text-[12px] font-medium text-[var(--muted)]">
                Active confusion hotspots
              </span>
              <div className="text-[24px] font-bold tabular-nums text-[var(--accent)]">
                <AnimatedNumber value={insights.activeHotspotsCount} />
              </div>
              <p className="text-[12px] text-[var(--muted)]">
                {insights.interventionsCount} teaching intervention{insights.interventionsCount === 1 ? "" : "s"} logged
              </p>
            </div>
          </section>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
            {/* Completion vs Understanding Breakdown */}
            <section className="rounded-[var(--radius-feature)] border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4 lg:col-span-7 min-w-0">
              <h2 className="text-[16px] font-bold text-[var(--ink)] flex items-center gap-2">
                <Activity className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                <span>Completion vs. Demonstrated Understanding</span>
              </h2>
              <div className="space-y-3.5">
                {insights.conceptInsights.map((row) => (
                  <div
                    key={row.concept.id}
                    className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)]/40 p-3.5 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[14px] font-semibold text-[var(--ink)]">
                        {row.concept.title}
                      </span>
                      {row.assessmentState === "sufficient" ? (
                        <span className="text-[12px] font-semibold text-[var(--correction)]">
                          Gap: {row.gap} pts
                        </span>
                      ) : row.assessmentState === "insufficient_evidence" ? (
                        <span className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-0.5 text-[11.5px] font-medium text-[var(--muted)]">
                          Insufficient evidence
                        </span>
                      ) : (
                        <span className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-0.5 text-[11.5px] font-medium text-[var(--muted)]">
                          Not assessed
                        </span>
                      )}
                    </div>
                    <p className="text-[11.5px] text-[var(--muted)]">
                      {row.assessedStudents === 0
                        ? `0 of ${row.totalStudents} students assessed · Unassessed students are not evidence of misunderstanding.`
                        : row.assessmentState === "insufficient_evidence"
                        ? `${row.assessedStudents} of ${row.totalStudents} students assessed · ${row.demonstratedStudents} demonstrated (min ${row.minAssessmentThreshold} needed for class-wide gap).`
                        : `${row.assessedStudents} of ${row.totalStudents} students assessed (${row.assessmentCoverage}% coverage) · ${row.demonstratedStudents} of ${row.assessedStudents} demonstrated.`}
                    </p>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <div>
                        <div className="flex justify-between text-[11.5px] text-[var(--muted)] mb-1">
                          <span>Completed</span>
                          <span className="tabular-nums"><AnimatedNumber value={row.completionRate} suffix="%" /></span>
                        </div>
                        <HorizontalProgressBar
                          value={row.completionRate}
                          color="var(--accent)"
                          label={`${row.concept.title} completion`}
                        />
                      </div>
                      <div>
                        <div className="flex justify-between text-[11.5px] text-[var(--muted)] mb-1">
                          <span>Demonstrated</span>
                          <span className="tabular-nums">
                            {row.assessmentState === "sufficient" ? (
                              <AnimatedNumber value={row.demonstratedRate} suffix="%" />
                            ) : row.assessmentState === "insufficient_evidence" ? (
                              `${row.demonstratedStudents}/${row.assessedStudents} assessed`
                            ) : (
                              "Not assessed"
                            )}
                          </span>
                        </div>
                        <HorizontalProgressBar
                          value={row.assessmentState === "sufficient" ? row.demonstratedRate : 0}
                          color={row.assessmentState === "sufficient" ? "var(--success)" : "var(--border)"}
                          label={`${row.concept.title} demonstrated`}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Confusion Radar + Privacy Suppression */}
            <section className="rounded-[var(--radius-feature)] border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4 lg:col-span-5 lg:sticky lg:top-6 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[16px] font-bold text-[var(--ink)] flex items-center gap-2">
                  <MessageSquareWarning className="h-4 w-4 text-[var(--correction)]" aria-hidden="true" />
                  <span>Confusion Radar</span>
                </h2>
                <span className="text-[11.5px] text-[var(--muted)]">
                  Min sample: {insights.confusion.minSample}
                </span>
              </div>

              {insights.confusion.visibleHotspots.length === 0 ? (
                <p className="text-[13px] text-[var(--muted)]">
                  No materials currently meet the minimum sample threshold ({insights.confusion.minSample} responses).
                </p>
              ) : (
                <ul className="space-y-3">
                  {insights.confusion.visibleHotspots.map((spot) => (
                    <li
                      key={spot.resourceId}
                      className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)]/40 p-3.5 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-[13.5px] font-semibold text-[var(--ink)]">
                            {spot.resourceTitle}
                          </div>
                          <div className="text-[12px] text-[var(--muted)]">
                            {spot.conceptLabel} · {spot.totalResponses} anonymous ratings
                          </div>
                        </div>
                        <span className="rounded-full bg-[var(--correction-bg)] px-2.5 py-0.5 text-[11.5px] font-semibold text-[var(--correction)]">
                          <AnimatedNumber value={spot.confusingRate} suffix="%" /> unclear
                        </span>
                      </div>
                      {spot.difficultyCategories?.length > 0 && <p className="text-[12px] text-[var(--body)]">{spot.difficultyCategories.map(item => `${item.category}: ${item.count}`).join(" · ")}</p>}
                      {spot.topTopics.length > 0 && (
                        <ul className="space-y-1 text-[12px] text-[var(--body)]">
                          {spot.topTopics.map((t) => (
                            <li key={t.topic}>
                              • {t.topic} ({t.count})
                            </li>
                          ))}
                        </ul>
                      )}
                    </li>
                  ))}
                </ul>
              )}

              {insights.confusion.suppressedResourcesCount > 0 && (
                <div className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-muted)] p-3 flex items-start gap-2 text-[12px] text-[var(--muted)]">
                  <EyeOff className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    {insights.confusion.suppressedResourcesCount} material
                    {insights.confusion.suppressedResourcesCount === 1 ? " has" : "s have"} fewer than{" "}
                    {insights.confusion.minSample} responses and {insights.confusion.suppressedResourcesCount === 1 ? "is" : "are"} hidden to protect student anonymity.
                  </span>
                </div>
              )}
            </section>
          </div>

          {/* Teaching Actions & Intervention Tracking */}
          <section className="rounded-[var(--radius-feature)] border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[16px] font-bold text-[var(--ink)]">
                Teaching Actions & Intervention Log
              </h2>
              <span className="text-[12px] text-[var(--muted)]">
                <AnimatedNumber value={insights.interventions.length} /> logged action{insights.interventions.length === 1 ? "" : "s"}
              </span>
            </div>
            <form onSubmit={handleAddIntervention} className="grid grid-cols-1 gap-3 md:grid-cols-12">
              <select
                aria-label="Target concept"
                value={interventionTargetId || courseConcepts[0]?.id || ""}
                onChange={(e) => setInterventionTargetId(e.target.value)}
                className="min-w-0 w-full md:col-span-3 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[13px] text-[var(--ink)]"
              >
                {courseConcepts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.shortLabel}
                  </option>
                ))}
              </select>
              <select
                aria-label="Intervention type"
                value={interventionType}
                onChange={(e) => setInterventionType(e.target.value)}
                className="min-w-0 w-full md:col-span-3 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[13px] text-[var(--ink)]"
              >
                <option value="in_class_recap">In-class 5-min recap</option>
                <option value="material_revision">Material revision</option>
                <option value="worked_example">Add worked example</option>
                <option value="clarification">Publish clarification</option>
              </select>
              <input
                type="text"
                value={interventionNote}
                onChange={(e) => setInterventionNote(e.target.value)}
                placeholder="Describe the teaching action taken..."
                aria-label="Intervention description"
                className="min-w-0 w-full md:col-span-4 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-muted)]/40 px-3 py-2 text-[13px] text-[var(--ink)]"
              />
              <Button type="submit" variant="accent" size="sm" className="w-full md:col-span-2">
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>{["clarification", "worked_example"].includes(interventionType) ? "Publish" : "Log action"}</span>
              </Button>
            </form>
            {interventionError && <p role="alert" className="text-sm text-[var(--error)]">{interventionError}</p>}

            {insights.interventions.length > 0 && (
              <MotionList identity={insights.interventions.map((i) => i.id).join(":")}>
                <ul className="space-y-2">
                  {insights.interventions.map((item) => (
                    <li
                      key={item.id}
                      data-motion-item={item.id}
                      className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-muted)]/40 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[13px]"
                    >
                      <div className="min-w-0">
                        <span className="font-semibold text-[var(--ink)]">{item.targetLabel}</span>
                        <span className="mx-2 text-[var(--muted)]">·</span>
                        <span className="text-[var(--body)]">{item.note}</span>
                      </div>
                      <span className="text-[11.5px] text-[var(--muted)] shrink-0">
                        {formatDateTime(item.createdAt)}
                      </span>
                    </li>
                  ))}
                </ul>
              </MotionList>
            )}
          </section>

          {/* Expandable Concept Prerequisite & Hint Management */}
          <div className="space-y-4">
            <section className="rounded-[var(--radius-feature)] border border-[var(--border)] bg-[var(--surface)] p-5">
              <button
                type="button"
                aria-expanded={dagOpen}
                onClick={() => setDagOpen((v) => !v)}
                className="flex w-full items-center justify-between gap-3 text-left cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <GitBranch className="h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden="true" />
                  <div className="min-w-0">
                    <h2 className="text-[15.5px] font-bold text-[var(--ink)]">
                      Manage Concept Prerequisites (DAG)
                    </h2>
                    <p className="text-[12.5px] text-[var(--muted)]">
                      Configure prerequisite links across {courseConcepts.length} course concepts (cycle-protected).
                    </p>
                  </div>
                </div>
                <ChevronDown
                  className={cn(
                    "h-4 w-4 shrink-0 text-[var(--muted)] transition-transform duration-200",
                    dagOpen && "rotate-180"
                  )}
                  aria-hidden="true"
                />
              </button>

              <AnimatedAccordion open={dagOpen}>
                <div className="space-y-3 pt-4 border-t border-[var(--border)] mt-4">
                  {dagError && (
                    <div
                      role="alert"
                      className="flex items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--error)]/40 bg-[var(--error-bg)] p-3 text-[13px] text-[var(--error)]"
                    >
                      <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{dagError}</span>
                    </div>
                  )}
                  {dagSuccess && (
                    <div
                      role="status"
                      className="flex items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--success)]/40 bg-[var(--success-bg)] p-3 text-[13px] text-[var(--success)]"
                    >
                      <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{dagSuccess}</span>
                    </div>
                  )}
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    {courseConcepts.map((concept) => (
                      <div
                        key={concept.id}
                        className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-muted)]/30 p-3 space-y-2"
                      >
                        <div className="text-[13.5px] font-semibold text-[var(--ink)]">
                          {concept.title}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {courseConcepts
                            .filter((other) => other.id !== concept.id)
                            .map((other) => {
                              const active = (concept.prerequisiteIds || []).includes(other.id);
                              return (
                                <button
                                  key={other.id}
                                  type="button"
                                  onClick={() => handleTogglePrereq(concept, other.id)}
                                  aria-pressed={active}
                                  className={`rounded-full border px-2.5 py-0.5 text-[11.5px] font-medium transition-colors cursor-pointer ${
                                    active
                                      ? "border-[var(--accent)] bg-[var(--soft-blue)] text-[var(--accent)]"
                                      : "border-[var(--border)] bg-[var(--surface)] text-[var(--muted)]"
                                  }`}
                                >
                                  {other.shortLabel}
                                </button>
                              );
                            })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </AnimatedAccordion>
            </section>

            {selectedQuestion && (
              <section className="rounded-[var(--radius-feature)] border border-[var(--border)] bg-[var(--surface)] p-5">
                <button
                  type="button"
                  aria-expanded={hintsOpen}
                  onClick={() => setHintsOpen((v) => !v)}
                  className="flex w-full items-center justify-between gap-3 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Lightbulb className="h-4 w-4 shrink-0 text-[var(--correction)]" aria-hidden="true" />
                    <div className="min-w-0">
                      <h2 className="text-[15.5px] font-bold text-[var(--ink)]">
                        Manage 4-Stage Guided Practice Hints
                      </h2>
                      <p className="text-[12.5px] text-[var(--muted)]">
                        Edit Nudge, Concept hint, Worked step, and Full explanation for {courseQuestions.length} practice questions.
                      </p>
                    </div>
                  </div>
                  <ChevronDown
                    className={cn(
                      "h-4 w-4 shrink-0 text-[var(--muted)] transition-transform duration-200",
                      hintsOpen && "rotate-180"
                    )}
                    aria-hidden="true"
                  />
                </button>

                <AnimatedAccordion open={hintsOpen}>
                  <div className="space-y-3 pt-4 border-t border-[var(--border)] mt-4">
                    <div className="space-y-1">
                      <label htmlFor="insights-hint-question" className="text-[12px] font-medium text-[var(--muted)]">
                        Question
                      </label>
                      <select
                        id="insights-hint-question"
                        aria-label="Select question to edit hints"
                        value={selectedQuestion.id}
                        onChange={(e) => {
                          setEditingQuestionId(e.target.value);
                          setHintsSavedMsg("");
                        }}
                        className="w-full min-w-0 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[13px] text-[var(--ink)]"
                      >
                        {courseQuestions.map((q) => (
                          <option key={q.id} value={q.id}>
                            {q.prompt}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-2.5">
                      {(selectedQuestion.hints || []).map((h) => {
                        const key = `${selectedQuestion.id}-${h.stage}`;
                        const val = hintDrafts[key] !== undefined ? hintDrafts[key] : h.text;
                        return (
                          <div key={h.stage} className="space-y-1">
                            <label className="text-[12px] font-medium text-[var(--muted)]">
                              Stage {h.stage}: {h.label}
                            </label>
                            <input
                              type="text"
                              value={val}
                              onChange={(e) => {
                                setHintDrafts((prev) => ({ ...prev, [key]: e.target.value }));
                                setHintsSavedMsg("");
                              }}
                              className="w-full min-w-0 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[13px] text-[var(--ink)]"
                            />
                          </div>
                        );
                      })}
                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        <Button
                          variant="accent"
                          size="sm"
                          onClick={() => {
                            const updatedHints = (selectedQuestion.hints || []).map((h) => {
                              const key = `${selectedQuestion.id}-${h.stage}`;
                              return {
                                ...h,
                                text: hintDrafts[key] !== undefined ? hintDrafts[key] : h.text,
                              };
                            });
                            updateQuestionHints(selectedQuestion.id, updatedHints);
                            setHintsSavedMsg("Saved 4-stage hints for this question.");
                          }}
                        >
                          Save hints
                        </Button>
                        {hintsSavedMsg && (
                          <span role="status" className="text-[12.5px] font-medium text-[var(--success)]">
                            {hintsSavedMsg}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </AnimatedAccordion>
              </section>
            )}
          </div>
        </>
      )}
    </div>
  );
}
