import { useState } from "react";
import {
  Save,
  Send,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function FormalAssessmentBuilder({
  initialAssessment = null,
  questions = [],
  concepts = [],
  courseId = "cs201",
  onSave,
  onCancel,
}) {
  const [title, setTitle] = useState(
    initialAssessment?.title || "Midterm Concept Readiness Check"
  );
  const [description, setDescription] = useState(
    initialAssessment?.description ||
      "Formal self-paced readiness check covering core algorithmic invariants."
  );
  const [type, setType] = useState(initialAssessment?.type || "formal");
  const [selectedQuestionIds, setSelectedQuestionIds] = useState(
    initialAssessment?.questionIds || []
  );
  const [timeLimitMinutes, setTimeLimitMinutes] = useState(
    initialAssessment?.timeLimitMinutes || 20
  );
  const [isTimed, setIsTimed] = useState(Boolean(initialAssessment?.timeLimitMinutes));
  const [dueDate, setDueDate] = useState(
    initialAssessment?.dueDate || "2026-12-10"
  );
  const [allowedAttempts, setAllowedAttempts] = useState(
    initialAssessment?.allowedAttempts || 2
  );
  const [passingPercentage, setPassingPercentage] = useState(
    initialAssessment?.passingPercentage || 75
  );
  const [shuffleQuestions, setShuffleQuestions] = useState(
    Boolean(initialAssessment?.shuffleQuestions)
  );
  const [shuffleOptions, setShuffleOptions] = useState(
    Boolean(initialAssessment?.shuffleOptions)
  );
  const [resultsVisibility, setResultsVisibility] = useState(
    initialAssessment?.resultsVisibility || "immediate"
  );
  const [errorMsg, setErrorMsg] = useState("");

  const publishedQuestions = questions.filter(
    (q) => q.courseId === courseId && q.status === "published"
  );

  const handleToggleQuestion = (id) => {
    if (selectedQuestionIds.includes(id)) {
      setSelectedQuestionIds(selectedQuestionIds.filter((qid) => qid !== id));
    } else {
      setSelectedQuestionIds([...selectedQuestionIds, id]);
    }
  };

  const handleSubmit = (targetStatus = "published") => {
    setErrorMsg("");
    if (!title.trim()) {
      setErrorMsg("Please enter an assessment title.");
      return;
    }
    if (selectedQuestionIds.length === 0) {
      setErrorMsg("Please select at least 1 question for this assessment.");
      return;
    }

    const assessmentData = {
      id: initialAssessment?.id || `asmt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      courseId,
      title: title.trim(),
      description: description.trim(),
      type,
      questionIds: selectedQuestionIds,
      totalMarks: selectedQuestionIds.length,
      timeLimitMinutes: isTimed ? Number(timeLimitMinutes) : null,
      dueDate,
      allowedAttempts: Number(allowedAttempts) || 1,
      passingPercentage: Number(passingPercentage) || 70,
      shuffleQuestions,
      shuffleOptions,
      resultsVisibility,
      status: targetStatus,
    };

    onSave(assessmentData);
  };

  return (
    <div className="flex flex-col max-h-[88vh] rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl overflow-hidden">
      {/* Pinned Sticky Header */}
      <div className="flex items-center justify-between border-b border-[var(--border)] px-6 py-4 shrink-0 bg-[var(--surface)]">
        <div>
          <h2 className="text-base font-bold text-[var(--ink)]">
            {initialAssessment ? "Edit Assessment" : "Build Formal Assessment"}
          </h2>
          <p className="text-xs text-[var(--muted)]">
            Configure graded quizzes or readiness examinations selected from the Question Bank.
          </p>
        </div>

        {onCancel && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onCancel}
            aria-label="Cancel editing"
            className="h-8 w-8 text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-muted)] cursor-pointer rounded-full"
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* Scrollable Form Body */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {errorMsg && (
          <div className="rounded-lg border border-[var(--error)]/40 bg-[var(--error-bg)] p-3 text-xs text-[var(--error)]">
            {errorMsg}
          </div>
        )}

        {/* Basic Settings */}
        <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold text-[var(--ink)] block mb-1">
              Assessment Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Midterm Practice Examination"
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs text-[var(--ink)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-[var(--ink)] block mb-1">
              Assessment Type
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs text-[var(--ink)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
            >
              <option value="formal">Formal Graded Assessment (Strict)</option>
              <option value="practice_pool">Open Practice Pool Assessment</option>
            </select>
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold text-[var(--ink)] block mb-1">
            Instructions for Students
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Outline instructions, topics covered, and submission policies..."
            className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2.5 text-xs text-[var(--ink)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
          />
        </div>

        {/* Timing & Submission Rules */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="text-xs font-semibold text-[var(--ink)] block mb-1">
              Submission Due Date
            </label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--ink)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-[var(--ink)] block mb-1">
              Time Limit
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={5}
                max={180}
                disabled={!isTimed}
                value={timeLimitMinutes}
                onChange={(e) => setTimeLimitMinutes(e.target.value)}
                className="w-20 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs text-[var(--ink)] disabled:opacity-40"
              />
              <label className="flex items-center gap-1.5 text-xs text-[var(--muted)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isTimed}
                  onChange={(e) => setIsTimed(e.target.checked)}
                  className="accent-[var(--accent)]"
                />
                <span>Timed</span>
              </label>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-[var(--ink)] block mb-1">
              Allowed Attempts
            </label>
            <select
              value={allowedAttempts}
              onChange={(e) => setAllowedAttempts(Number(e.target.value))}
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--ink)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
            >
              <option value={1}>1 attempt (Strict)</option>
              <option value={2}>2 attempts</option>
              <option value={3}>3 attempts</option>
              <option value={99}>Unlimited practice</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-[var(--ink)] block mb-1">
              Passing Mark (%)
            </label>
            <input
              type="number"
              min={10}
              max={100}
              value={passingPercentage}
              onChange={(e) => setPassingPercentage(e.target.value)}
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--ink)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
            />
          </div>
        </div>

        {/* Shuffling & Visibility */}
        <div className="flex flex-wrap items-center gap-6 pt-2">
          <label className="flex items-center gap-2 text-xs font-medium text-[var(--ink)] cursor-pointer">
            <input
              type="checkbox"
              checked={shuffleQuestions}
              onChange={(e) => setShuffleQuestions(e.target.checked)}
              className="accent-[var(--accent)]"
            />
            <span>Shuffle question order for each student</span>
          </label>

          <label className="flex items-center gap-2 text-xs font-medium text-[var(--ink)] cursor-pointer">
            <input
              type="checkbox"
              checked={shuffleOptions}
              onChange={(e) => setShuffleOptions(e.target.checked)}
              className="accent-[var(--accent)]"
            />
            <span>Shuffle answer choices</span>
          </label>

          <div className="flex items-center gap-2 text-xs">
            <span className="font-medium text-[var(--ink)]">Results Visibility:</span>
            <select
              value={resultsVisibility}
              onChange={(e) => setResultsVisibility(e.target.value)}
              className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs text-[var(--ink)]"
            >
              <option value="immediate">Immediate Score & Breakdown</option>
              <option value="after_deadline">Score Only After Due Date</option>
            </select>
          </div>
        </div>

        {/* Select Questions from Question Bank */}
        <div className="space-y-3 pt-3 border-t border-[var(--border)]">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-[var(--ink)]">
              Select Questions ({selectedQuestionIds.length} of {publishedQuestions.length} chosen)
            </label>
            <span className="text-xs font-semibold text-[var(--accent)]">
              Total Points: {selectedQuestionIds.length}
            </span>
          </div>

          <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
            {publishedQuestions.map((q) => {
              const isSelected = selectedQuestionIds.includes(q.id);
              const concept = concepts.find((c) => c.id === q.conceptId);

              return (
                <div
                  key={q.id}
                  onClick={() => handleToggleQuestion(q.id)}
                  className={cn(
                    "flex items-start gap-3 rounded-lg border p-3 transition-colors cursor-pointer text-xs",
                    isSelected
                      ? "border-[var(--accent)] bg-[var(--soft-blue)]/40 ring-1 ring-[var(--accent)]"
                      : "border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-muted)]"
                  )}
                >
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => handleToggleQuestion(q.id)}
                    className="mt-0.5 h-4 w-4 rounded accent-[var(--accent)] cursor-pointer"
                  />
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-[var(--ink)] line-clamp-1">
                        {q.prompt}
                      </span>
                      <span className="rounded-md bg-[var(--surface-muted)] px-1.5 py-0.5 text-[10px] text-[var(--muted)] font-medium shrink-0">
                        {concept?.shortLabel || 'Topic'}
                      </span>
                    </div>
                    <p className="text-[11px] text-[var(--muted)] truncate">
                      {q.options?.map((o) => (typeof o === "object" ? o.text : o)).join(" · ")}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      </div>

      {/* Pinned Sticky Footer */}
      <div className="flex justify-end gap-2.5 px-6 py-3 border-t border-[var(--border)] bg-[var(--surface-muted)]/30 shrink-0">
        {onCancel && (
          <Button type="button" variant="outline" size="sm" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => handleSubmit("draft")}
          className="gap-1.5"
        >
          <Save className="h-3.5 w-3.5" />
          Save as Draft
        </Button>
        <Button
          type="button"
          variant="accent"
          size="sm"
          onClick={() => handleSubmit("published")}
          className="gap-1.5"
        >
          <Send className="h-3.5 w-3.5" />
          Publish Assessment
        </Button>
      </div>
    </div>
  );
}
