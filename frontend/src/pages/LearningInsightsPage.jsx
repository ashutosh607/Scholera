import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Activity,
  BarChart3,
  EyeOff,
  GitBranch,
  Info,
  Lightbulb,
  MessageSquareWarning,
  Plus,
} from "lucide-react";
import { LearningPathView } from "@/components/learning/LearningPathView";
import { AnimatedNumber, MotionList } from "@/components/motion/MotionSystem";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/common/EmptyState";
import { HorizontalProgressBar } from "@/components/common/HorizontalProgressBar";
import { useCourseFlow } from "@/store/useCourseFlow";
import { getProfessorLearningInsights } from "@/utils/learningEngine";
import { formatDateTime } from "@/utils/format";

export function LearningInsightsPage() {
  const { state } = useCourseFlow();
  return <InsightsWorkspace key={state.activeCourseId} />;
}

function InsightsWorkspace() {
  const {
    state,
    activeCourse,
    recordProfessorIntervention,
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

  const [interventionNote, setInterventionNote] = useState("");
  const [interventionTargetId, setInterventionTargetId] = useState("");
  const [interventionType, setInterventionType] = useState("in_class_recap");
  const [interventionError, setInterventionError] = useState("");
  const [learningPathModalOpen, setLearningPathModalOpen] = useState(false);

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
    } catch (err) {
      setInterventionError(err.message || "Unable to save this teaching action.");
    }
  };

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
            Compare material completion against verified understanding, inspect learning gaps, and act on anonymized confusion hotspots.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setLearningPathModalOpen(true)}
            className="text-xs gap-1.5"
          >
            <GitBranch className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span>Learning Path</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate("/assessments")}
            className="text-xs gap-1.5"
          >
            <Lightbulb className="h-3.5 w-3.5 text-amber-500" />
            <span>Question Bank</span>
          </Button>
          <Button variant="outline" size="sm" onClick={() => navigate("/clarifications")}>
            Clarifications
          </Button>
        </div>
      </header>

      {insights.conceptInsights.length === 0 ? (
        <EmptyState
          icon={BarChart3}
          title="No concept analytics configured for this course"
          description="Add concepts and practice checks to see completion vs. understanding gaps and confusion hotspots."
        />
      ) : (
        <>
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-4 py-3 text-[13px] text-[var(--body)] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <strong>Students Assessed: <AnimatedNumber value={insights.assessmentCoverage || 0} suffix="%" /></strong> · {insights.assessedStudents || 0} of {insights.totalStudents || 0} unique students have recorded checks.
              {insights.hasSimulatedData && <p className="mt-0.5 text-[12px] text-[var(--muted)]">Demo cohort: completion records include {insights.simulatedStudents} simulated students. Verified understanding uses recorded assessment evidence only.</p>}
            </div>
            <span className="text-xs text-[var(--muted)] shrink-0 font-medium">
              Threshold: ≥{insights.minAssessmentThreshold} students/topic
            </span>
          </div>
          {/* 4 Summary Cards */}
          <section
            data-motion-summary=""
            aria-label="Course learning summary"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <div className="rounded-[var(--radius-feature)] border border-[var(--border)] bg-[var(--surface)] p-4 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-medium text-[var(--muted)]">
                  Avg Material Completion
                </span>
                <span title="Average percentage of learning resources opened and completed" className="text-[var(--muted)] cursor-help">
                  <Info className="h-3.5 w-3.5" />
                </span>
              </div>
              <div className="text-[24px] font-bold tabular-nums text-[var(--ink)]">
                <AnimatedNumber value={insights.avgCompletion} suffix="%" />
              </div>
              <p className="text-[12px] text-[var(--muted)]">Across {insights.totalStudents || 0} recorded students</p>
            </div>

            <div className="rounded-[var(--radius-feature)] border border-[var(--border)] bg-[var(--surface)] p-4 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-medium text-[var(--muted)]">
                  Verified Understanding
                </span>
                <span title="Percentage of students who answered practice questions independently without hint assistance" className="text-[var(--muted)] cursor-help">
                  <Info className="h-3.5 w-3.5" />
                </span>
              </div>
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
                  <div className="text-[16px] font-bold text-[var(--ink)] pt-1">
                    Not Enough Assessment Data
                  </div>
                  <p className="text-[12px] text-[var(--muted)]">
                    {insights.assessedStudents} of {insights.totalStudents} assessed · min {insights.minAssessmentThreshold}/concept
                  </p>
                </>
              )}
            </div>

            <div className="rounded-[var(--radius-feature)] border border-[var(--border)] bg-[var(--surface)] p-4 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-medium text-[var(--muted)]">
                  Learning Gap
                </span>
                <span title="The difference between material completion and verified mastery — highlights passive reading without retention" className="text-[var(--muted)] cursor-help">
                  <Info className="h-3.5 w-3.5" />
                </span>
              </div>
              {insights.hasSufficientCourseEvidence && insights.completionUnderstandingGap !== null ? (
                <>
                  <div className="text-[24px] font-bold tabular-nums text-[var(--correction)]">
                    <AnimatedNumber value={insights.completionUnderstandingGap} suffix=" pts" />
                  </div>
                  <p className="text-[12px] text-[var(--muted)]">Assessed cohort completion vs. verified mastery</p>
                </>
              ) : (
                <>
                  <div className="text-[16px] font-bold text-[var(--ink)] pt-1">
                    Not Enough Assessment Data
                  </div>
                  <p className="text-[12px] text-[var(--muted)]">Requires ≥{insights.minAssessmentThreshold} assessed students</p>
                </>
              )}
            </div>

            <div className="rounded-[var(--radius-feature)] border border-[var(--border)] bg-[var(--surface)] p-4 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-medium text-[var(--muted)]">
                  Active Confusion Hotspots
                </span>
                <span title="Number of course materials reported as confusing by at least 5 students (anonymous privacy threshold)" className="text-[var(--muted)] cursor-help">
                  <Info className="h-3.5 w-3.5" />
                </span>
              </div>
              <div className="text-[24px] font-bold tabular-nums text-[var(--accent)]">
                <AnimatedNumber value={insights.activeHotspotsCount} />
              </div>
              <p className="text-[12px] text-[var(--muted)]">
                {insights.interventionsCount} teaching improvement{insights.interventionsCount === 1 ? "" : "s"} logged
              </p>
            </div>
          </section>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
            {/* Completion vs Understanding Breakdown */}
            <section className="rounded-[var(--radius-feature)] border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4 lg:col-span-7 min-w-0">
              <h2 className="text-[16px] font-bold text-[var(--ink)] flex items-center gap-2">
                <Activity className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                <span>Completion vs. Verified Understanding</span>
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

          {/* Teaching Improvements Tracking */}
          <section className="rounded-[var(--radius-feature)] border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[16px] font-bold text-[var(--ink)]">
                Teaching Improvements
              </h2>
              <span className="text-[12px] text-[var(--muted)]">
                <AnimatedNumber value={insights.interventions.length} /> recorded improvement{insights.interventions.length === 1 ? "" : "s"}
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

          {/* Learning Path Modal */}
          {learningPathModalOpen && (
            <div
              className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs p-3 sm:p-6 md:p-8 flex justify-center items-start sm:items-center"
              role="dialog"
              aria-modal="true"
            >
              <div className="relative w-full max-w-4xl my-auto">
                <LearningPathView onClose={() => setLearningPathModalOpen(false)} />
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
