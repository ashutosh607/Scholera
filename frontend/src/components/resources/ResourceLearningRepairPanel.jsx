import { useState } from "react";
import { AnimatedAccordion } from "@/components/motion/MotionSystem";
import { useNavigate } from "react-router-dom";
import { BookOpenCheck, CheckCircle2, HelpCircle, Lock, MessageSquarePlus, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GuidedPracticeQuestion } from "@/components/learning/GuidedPracticeQuestion";
import { useCourseFlow } from "@/store/useCourseFlow";
import { formatDateTime } from "@/utils/format";
import {
  DIFFICULTY_CATEGORIES,
  FOLLOWUP_OPTIONS,
  UNDERSTANDING_OPTIONS,
  getAnchorGuideForFormat,
  getPublishedClarificationsForResource,
} from "@/utils/learningRepair";

export function ResourceLearningRepairPanel({ resource, mod }) {
  const {
    state,
    setResourceUnderstanding,
    submitDifficultyReport,
    updateDifficultyReport,
    withdrawDifficultyReport,
    submitClarificationFollowup,
    submitConfusionReport,
    submitLearningAttempt,
  } = useCourseFlow();

  const navigate = useNavigate();
  const isStudent = state.role === "student";
  const understanding = state.studentUnderstanding?.[resource.id]?.status || null;
  const publishedClarifications = getPublishedClarificationsForResource(state, resource.id);

  // Privacy boundary: Student view only sees demo-student's own active requests, never peer notes
  const myOpenReports = isStudent
    ? (state.difficultyReports || []).filter(
        (rep) =>
          rep.studentId === "demo-student" &&
          rep.resourceId === resource.id &&
          ["open", "awaiting_response", "under_review", "followup_needed"].includes(rep.status)
      )
    : [];

  const [formOpen, setFormOpen] = useState(false);
  const [location, setLocation] = useState("");
  const [category, setCategory] = useState("concept");
  const [note, setNote] = useState("");
  const [formError, setFormError] = useState("");
  const [formFeedback, setFormFeedback] = useState("");
  const [lastSubmittedThreadId, setLastSubmittedThreadId] = useState("");
  const [editingReportId, setEditingReportId] = useState(null);
  const [editLocation, setEditLocation] = useState("");
  const [editNote, setEditNote] = useState("");
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [confusionTopicNote, setConfusionTopicNote] = useState(() => state.confusionReports?.find(r => r.studentId === "demo-student" && r.resourceId === resource.id)?.topicNote || "");
  const [confusionCategory, setConfusionCategory] = useState(() => state.confusionReports?.find(r => r.studentId === "demo-student" && r.resourceId === resource.id)?.difficultyCategory || "");
  const [confusionSavedMsg, setConfusionSavedMsg] = useState("");
  const [showConceptCheck, setShowConceptCheck] = useState(false);

  const myConfusionReport = isStudent
    ? (state.confusionReports || []).find(
        (r) => r.studentId === "demo-student" && r.resourceId === resource.id
      )
    : null;
  const linkedConceptIds = state.materialConceptLinks?.[resource.id] || [];
  const linkedQuestions = isStudent
    ? (state.conceptQuestions || []).filter(
        (q) => q.resourceId === resource.id || linkedConceptIds.includes(q.conceptId)
      )
    : [];
  const activeRecheck = isStudent
    ? (state.knowledgeRechecks || []).find(
        (rec) =>
          rec.affectedStudentIds?.includes("demo-student") &&
          !rec.completedByStudentIds?.includes("demo-student") &&
          (rec.resourceId === resource.id || linkedConceptIds.includes(rec.conceptId))
      )
    : null;
  const completedRecheck = !activeRecheck && isStudent && (state.knowledgeRechecks || []).find(rec => rec.courseId === resource.courseId && rec.completedByStudentIds?.includes("demo-student") && (rec.resourceId === resource.id || linkedConceptIds.includes(rec.conceptId)));

  const anchorGuide = getAnchorGuideForFormat(resource.formatKey || resource.fileType || "pdf");

  const handleSelectUnderstanding = (key) => {
    setResourceUnderstanding(resource.id, key);
    if (key === "clarification") {
      setFormOpen(true);
      setFormError("");
      setFormFeedback("");
    }
  };

  const handleSubmitReport = (e) => {
    e.preventDefault();
    setFormError("");
    setFormFeedback("");
    try {
      const result = submitDifficultyReport({
        resourceId: resource.id,
        location,
        category,
        note,
      });
      if (!result.ok) {
        setFormError(result.error || "Could not submit request.");
        return;
      }
      setLocation("");
      setNote("");
      setFormOpen(false);
      setLastSubmittedThreadId(result.report?.id || "");
      setFormFeedback("Clarification request sent to your instructor.");
    } catch (err) {
      setFormError(err.message || "Unable to save request right now. Your text is preserved.");
    }
  };

  const handleSaveEdit = (reportId) => {
    if (!editNote.trim()) return;
    updateDifficultyReport(reportId, {
      location: editLocation,
      note: editNote,
    });
    setEditingReportId(null);
  };

  return (
    <div className="space-y-3">
      {/* Published Professor Clarifications */}
      {publishedClarifications.length > 0 && (
        <div className="space-y-2.5">
          {publishedClarifications.map((clr) => {
            const existingFollowup = (state.clarificationFollowups || []).find(
              (f) => f.clarificationId === clr.id && f.studentId === "demo-student"
            );
            const selectedAns = selectedAnswers[clr.id] ?? null;

            return (
              <div
                key={clr.id}
                className="rounded-[var(--radius-md)] border border-[var(--primary)]/30 bg-[var(--selected)] p-3.5 text-sm space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--primary)]">
                    <HelpCircle className="h-4 w-4" aria-hidden="true" />
                    <span>Professor&apos;s explanation</span>
                  </span>
                  <span className="text-[12px] text-[var(--muted)] tabular-nums">
                    For v{clr.resourceVersion} · {formatDateTime(clr.publishedAt)}
                  </span>
                </div>

                <div>
                  <p className="font-semibold text-[var(--ink)]">{clr.title}</p>
                  {clr.location && (
                    <p className="text-[12px] text-[var(--muted)]">Applies to: {clr.location}</p>
                  )}
                  <p className="mt-1.5 whitespace-pre-wrap text-[14px] leading-relaxed text-[var(--ink)]">
                    {clr.explanation}
                  </p>
                </div>

                {clr.isSuperseded && (
                  <p className="rounded-[var(--radius-sm)] border border-[var(--correction-border)] bg-[var(--correction-bg)] px-2.5 py-1.5 text-[12px] font-medium text-[var(--correction)]">
                    Note: This explanation was written for Version {clr.resourceVersion}. The file has since been updated to Version {clr.supersededByVersion}.
                  </p>
                )}

                {clr.selfCheck && (
                  <div className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface)] p-3 space-y-2">
                    <p className="text-[12px] font-semibold uppercase tracking-wide text-[var(--muted)]">
                      Quick self-check (optional, ungraded)
                    </p>
                    <p className="text-[13px] font-medium text-[var(--ink)]">{clr.selfCheck.question}</p>
                    <div className="space-y-1">
                      {clr.selfCheck.options.map((opt, idx) => {
                        const isPicked = selectedAns === idx;
                        const isRight = idx === clr.selfCheck.correctIndex;
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setSelectedAnswers((prev) => ({ ...prev, [clr.id]: idx }))}
                            className={`flex w-full items-center justify-between rounded-[var(--radius-sm)] border px-2.5 py-1.5 text-left text-[13px] cursor-pointer ${
                              isPicked
                                ? isRight
                                  ? "border-[var(--success)] bg-[var(--success-bg)] text-[var(--success)] font-medium"
                                  : "border-[var(--correction-border)] bg-[var(--correction-bg)] text-[var(--correction)]"
                                : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--surface-muted)]"
                            }`}
                          >
                            <span>{opt}</span>
                            {isPicked && <span>{isRight ? "Correct" : "Review hint"}</span>}
                          </button>
                        );
                      })}
                    </div>
                    {selectedAns !== null && clr.selfCheck.explanation && (
                      <p className="text-[12px] text-[var(--muted)]">{clr.selfCheck.explanation}</p>
                    )}
                  </div>
                )}

                {isStudent && (
                  <div className="border-t border-[var(--border)] pt-2.5">
                    <p className="text-[12px] font-medium text-[var(--ink)]">
                      Did this clarification help?
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {FOLLOWUP_OPTIONS.map((opt) => {
                        const active = existingFollowup?.outcome === opt.key;
                        return (
                          <Button
                            key={opt.key}
                            variant={active ? "primary" : "outline"}
                            size="xs"
                            onClick={() =>
                              submitClarificationFollowup({
                                clarificationId: clr.id,
                                outcome: opt.key,
                                selfCheckAnswerIndex: selectedAns,
                              })
                            }
                          >
                            {opt.label}
                          </Button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Student "How did this material go?" & Contextual Clarification Request */}
      {isStudent && (
        <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-subtle)] p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[13px] font-semibold text-[var(--ink)]">How did this material go?</p>
              <p className="text-[12px] text-[var(--muted)]">
                Optional check-in to organize your review or ask your professor for clarification.
              </p>
            </div>
            {!formOpen && (
              <Button
                variant="outline"
                size="xs"
                onClick={() => {
                  setFormOpen(true);
                  setFormError("");
                  setFormFeedback("");
                }}
              >
                <MessageSquarePlus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Request clarification</span>
              </Button>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {UNDERSTANDING_OPTIONS.map((opt) => {
              const active = understanding === opt.key;
              return (
                <Button
                  key={opt.key}
                  variant={active ? "primary" : "outline"}
                  size="xs"
                  onClick={() => handleSelectUnderstanding(opt.key)}
                  aria-pressed={active}
                >
                  {opt.key === "understood" && active && (
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{opt.label}</span>
                </Button>
              );
            })}
          </div>

          {formFeedback && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]" role="status">
              <span className="font-medium text-[var(--success)]">{formFeedback}</span>
              <button
                type="button"
                onClick={() =>
                  navigate("/clarifications", { state: { threadId: lastSubmittedThreadId } })
                }
                className="font-semibold text-[var(--link)] hover:underline cursor-pointer"
              >
                View my question →
              </button>
            </div>
          )}

          {formOpen && (
            <form
              onSubmit={handleSubmitReport}
              className="mt-2 space-y-3 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface)] p-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[var(--muted)]">
                <span>
                  Attached context:{" "}
                  <strong className="font-medium text-[var(--ink)]">
                    {mod ? `Module ${mod.number}` : "Module"} · {resource.title} · v{resource.version || 1}
                  </strong>
                </span>
                <span className="inline-flex items-center gap-1 text-[12px] text-[var(--muted)]">
                  <Lock className="h-3 w-3" aria-hidden="true" />
                  <span>Private to instructor</span>
                </span>
              </div>

              {formError && (
                <p role="alert" className="text-[13px] font-medium text-[var(--error)]">
                  {formError}
                </p>
              )}

              <div className="grid gap-2.5 sm:grid-cols-2">
                <div>
                  <label htmlFor="clarify-location" className="block text-[12px] font-medium text-[var(--ink)]">
                    Where did you get stuck?
                  </label>
                  <input
                    id="clarify-location"
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder={anchorGuide.placeholder}
                    className="mt-1 h-9 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-2.5 text-sm text-[var(--ink)]"
                  />
                </div>
                <div>
                  <label htmlFor="clarify-category" className="block text-[12px] font-medium text-[var(--ink)]">
                    Difficulty type
                  </label>
                  <select
                    id="clarify-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="mt-1 h-9 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-2.5 text-sm text-[var(--ink)]"
                  >
                    {DIFFICULTY_CATEGORIES.map((cat) => (
                      <option key={cat.key} value={cat.key}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="clarify-note" className="block text-[12px] font-medium text-[var(--ink)]">
                  What is unclear?
                </label>
                <textarea
                  id="clarify-note"
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Describe the step, concept, or instruction that needs clarification..."
                  className="mt-1 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] p-2.5 text-sm text-[var(--ink)]"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] text-[var(--muted)]">
                  Simulated local session · Only your instructor sees your individual note.
                </span>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="xs" onClick={() => setFormOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" size="xs">
                    Send clarification request
                  </Button>
                </div>
              </div>
            </form>
          )}

          {myOpenReports.length > 0 && (
            <div className="space-y-1.5 border-t border-[var(--border)] pt-2">
              <p className="text-[12px] font-medium text-[var(--muted)]">
                Your open clarification requests ({myOpenReports.length})
              </p>
              {myOpenReports.map((rep) => (
                <div
                  key={rep.id}
                  className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface)] px-2.5 py-2 text-[13px]"
                >
                  {editingReportId === rep.id ? (
                    <div className="space-y-2">
                      <input
                        type="text"
                        value={editLocation}
                        onChange={(e) => setEditLocation(e.target.value)}
                        aria-label="Edit section or location"
                        className="h-8 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] px-2 text-[13px]"
                      />
                      <textarea
                        rows={2}
                        value={editNote}
                        onChange={(e) => setEditNote(e.target.value)}
                        aria-label="Edit clarification request note"
                        className="w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] p-2 text-[13px]"
                      />
                      <div className="flex justify-end gap-1.5">
                        <Button variant="outline" size="xs" onClick={() => setEditingReportId(null)}>
                          Cancel
                        </Button>
                        <Button size="xs" onClick={() => handleSaveEdit(rep.id)}>
                          Save
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-medium text-[var(--ink)]">{rep.location}</p>
                        <p className="text-[var(--muted)]">{rep.note}</p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingReportId(rep.id);
                            setEditLocation(rep.location || "");
                            setEditNote(rep.note || "");
                          }}
                          aria-label="Edit clarification request"
                          className="rounded p-1 text-[var(--muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--ink)] cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => withdrawDifficultyReport(rep.id)}
                          aria-label="Withdraw clarification request"
                          className="rounded p-1 text-[var(--muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--error)] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Confusion Radar inline prompt */}
          <div className="space-y-2 border-t border-[var(--border)] pt-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[12.5px] font-semibold text-[var(--ink)]">
                How clear was this material?
              </p>
              {myConfusionReport && (
                <span className="text-[11.5px] text-[var(--muted)]">
                  Saved: {myConfusionReport.rating.replace("_", " ")}
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[
                { key: "clear", label: "Clear" },
                { key: "somewhat_confusing", label: "Somewhat confusing" },
                { key: "very_confusing", label: "Very confusing" },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => {
                    submitConfusionReport({
                      courseId: resource.courseId,
                      resourceId: resource.id,
                      moduleId: resource.moduleId,
                      rating: opt.key,
                      topicNote: confusionTopicNote,
                      difficultyCategory: confusionCategory,
                    });
                    setConfusionSavedMsg("Feedback saved. Only privacy-protected aggregates are shown to your instructor.");
                  }}
                  aria-pressed={myConfusionReport?.rating === opt.key}
                  className={`rounded-full border px-3 py-1 text-[12px] font-medium transition-colors ${
                    myConfusionReport?.rating === opt.key
                      ? "border-[var(--accent)] bg-[var(--soft-blue)] text-[var(--accent)]"
                      : "border-[var(--border)] bg-[var(--surface)] text-[var(--body)] hover:bg-[var(--surface-muted)]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <AnimatedAccordion open={Boolean(myConfusionReport && myConfusionReport.rating !== "clear")}>
            <div className="space-y-2">
            <select aria-label="Optional difficulty category" value={confusionCategory} onChange={e => setConfusionCategory(e.target.value)} className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-2 text-[12px]">
              <option value="">Difficulty category (optional)</option><option value="concept">Concept</option><option value="example">Worked example</option><option value="notation">Notation</option><option value="prerequisite">Prerequisite knowledge</option><option value="instructions">Instructions</option>
            </select>
            <input
              type="text"
              value={confusionTopicNote}
              onChange={(e) => setConfusionTopicNote(e.target.value)}
              placeholder="Optional: which section or concept felt unclear?"
              aria-label="Confusing section or topic note"
              className="w-full rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-[12.5px] text-[var(--ink)]"
            />
            <Button size="xs" variant="outline" onClick={() => { submitConfusionReport({courseId:resource.courseId,resourceId:resource.id,moduleId:resource.moduleId,rating:myConfusionReport.rating,topicNote:confusionTopicNote,difficultyCategory:confusionCategory}); setConfusionSavedMsg("Feedback details updated."); }}>Save feedback details</Button>
            </div>
            </AnimatedAccordion>
            {confusionSavedMsg && (
              <p role="status" className="text-[11.5px] text-[var(--success)]">{confusionSavedMsg}</p>
            )}
          </div>

          {/* Knowledge Freshness Recheck Notice */}
          {activeRecheck && (
            <div
              role="status"
              className="rounded-[var(--radius-sm)] border border-[var(--correction-border)] bg-[var(--correction-bg)]/60 p-3 text-[12.5px] space-y-1"
            >
              <p className="font-semibold text-[var(--ink)]">
                Conceptual correction recheck requested
              </p>
              <p className="text-[var(--body)]">{activeRecheck.summary}</p>
            </div>
          )}

          {/* Think-First Guided Concept Check */}
          {completedRecheck && <p role="status" className="rounded-lg bg-[var(--success-bg)] p-3 text-[12.5px] text-[var(--success)]"><CheckCircle2 className="mr-1.5 inline h-4 w-4" aria-hidden="true" />Current-version understanding checked independently. Your earlier attempts remain in learning history.</p>}
          {linkedQuestions.length > 0 && (
            <div className="space-y-2 border-t border-[var(--border)] pt-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[var(--ink)]">
                  <BookOpenCheck className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                  <span>Quick concept check (with progressive hints)</span>
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={() => setShowConceptCheck((v) => !v)}
                >
                  {showConceptCheck ? "Hide check" : "Practice concept"}
                </Button>
              </div>
              {showConceptCheck && (
                <GuidedPracticeQuestion
                  question={linkedQuestions[0]}
                  conceptTitle={mod?.title}
                  mode={activeRecheck ? "recheck" : "practice"}
                  onSubmitAttempt={submitLearningAttempt}
                />
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
