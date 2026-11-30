import { useState } from "react";
import {
  Plus,
  Trash2,
  Check,
  Eye,
  Save,
  Send,
  Lightbulb,
  Sparkles,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { GuidedPracticeQuestion } from "@/components/learning/GuidedPracticeQuestion";
import { cn } from "@/lib/utils";

const QUESTION_TYPES = [
  { id: "single_choice", label: "Single-choice MCQ" },
  { id: "multiple_choice", label: "Multiple-choice MCQ" },
  { id: "true_false", label: "True / False" },
];

const DIFFICULTIES = [
  { id: "easy", label: "Easy" },
  { id: "medium", label: "Medium" },
  { id: "hard", label: "Hard" },
];

export function ManualQuestionEditor({
  initialQuestion = null,
  concepts = [],
  courseId = "cs201",
  onSave,
  onCancel,
}) {
  const [prompt, setPrompt] = useState(initialQuestion?.prompt || "");
  const [conceptId, setConceptId] = useState(
    initialQuestion?.conceptId || concepts[0]?.id || ""
  );
  const [type, setType] = useState(initialQuestion?.type || "single_choice");
  const [difficulty, setDifficulty] = useState(
    initialQuestion?.difficulty || "medium"
  );
  const [marks, setMarks] = useState(initialQuestion?.marks || 1);
  const [explanation, setExplanation] = useState(
    initialQuestion?.explanation || ""
  );
  const [previewStudentMode, setPreviewStudentMode] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Options state: list of { id, label, text }
  const [options, setOptions] = useState(() => {
    if (initialQuestion?.options && initialQuestion.options.length > 0) {
      return initialQuestion.options.map((opt, i) =>
        typeof opt === "string"
          ? { id: `opt-${i + 1}`, label: String.fromCharCode(65 + i), text: opt }
          : opt
      );
    }
    if (initialQuestion?.type === "true_false") {
      return [
        { id: "opt-1", label: "A", text: "True" },
        { id: "opt-2", label: "B", text: "False" },
      ];
    }
    return [
      { id: "opt-1", label: "A", text: "" },
      { id: "opt-2", label: "B", text: "" },
      { id: "opt-3", label: "C", text: "" },
      { id: "opt-4", label: "D", text: "" },
    ];
  });

  // Correct option IDs: array of string IDs
  const [correctOptionIds, setCorrectOptionIds] = useState(() => {
    if (initialQuestion?.correctOptionIds && initialQuestion.correctOptionIds.length > 0) {
      return initialQuestion.correctOptionIds;
    }
    if (initialQuestion?.correctIndex != null && initialQuestion.options?.[initialQuestion.correctIndex]) {
      const opt = initialQuestion.options[initialQuestion.correctIndex];
      return [typeof opt === "object" ? opt.id : `opt-${initialQuestion.correctIndex + 1}`];
    }
    return ["opt-1"];
  });

  // 4-Stage Guided Practice Hints
  const [hints, setHints] = useState(() => {
    if (initialQuestion?.hints && initialQuestion.hints.length === 4) {
      return initialQuestion.hints;
    }
    return [
      { stage: 1, label: "Nudge", text: "Think about the core condition given in the question." },
      { stage: 2, label: "Concept hint", text: "Recall the key invariant or rule that governs this concept." },
      { stage: 3, label: "Worked step", text: "Consider what happens if you apply the definition directly." },
      { stage: 4, label: "Full explanation", text: initialQuestion?.explanation || "Complete reasoning step-by-step." },
    ];
  });

  const handleTypeChange = (newType) => {
    setType(newType);
    if (newType === "true_false") {
      setOptions([
        { id: "opt-1", label: "A", text: "True" },
        { id: "opt-2", label: "B", text: "False" },
      ]);
      setCorrectOptionIds(["opt-1"]);
    } else if (options.length < 2) {
      setOptions([
        { id: "opt-1", label: "A", text: "" },
        { id: "opt-2", label: "B", text: "" },
      ]);
    }
  };

  const handleAddOption = () => {
    if (options.length >= 8) return;
    const newIdx = options.length;
    const newOpt = {
      id: `opt-${Date.now()}-${newIdx + 1}`,
      label: String.fromCharCode(65 + newIdx),
      text: "",
    };
    setOptions([...options, newOpt]);
  };

  const handleRemoveOption = (id) => {
    if (options.length <= 2) {
      setErrorMsg("A question must have at least 2 options.");
      return;
    }
    const filtered = options.filter((o) => o.id !== id);
    const relabeled = filtered.map((o, idx) => ({
      ...o,
      label: String.fromCharCode(65 + idx),
    }));
    setOptions(relabeled);
    setCorrectOptionIds((prev) => prev.filter((cid) => cid !== id));
  };

  const handleOptionTextChange = (id, newText) => {
    setOptions((prev) =>
      prev.map((o) => (o.id === id ? { ...o, text: newText } : o))
    );
  };

  const handleToggleCorrectOption = (id) => {
    if (type === "single_choice" || type === "true_false") {
      setCorrectOptionIds([id]);
    } else {
      // Multiple choice
      if (correctOptionIds.includes(id)) {
        if (correctOptionIds.length > 1) {
          setCorrectOptionIds(correctOptionIds.filter((cid) => cid !== id));
        }
      } else {
        setCorrectOptionIds([...correctOptionIds, id]);
      }
    }
  };

  const handleHintChange = (stage, newText) => {
    setHints((prev) =>
      prev.map((h) => (h.stage === stage ? { ...h, text: newText } : h))
    );
  };

  const handleAutoGenerateHints = () => {
    const selectedConcept = concepts.find((c) => c.id === conceptId);
    setHints([
      { stage: 1, label: "Nudge", text: `Identify the main premise about ${selectedConcept?.shortLabel || 'this topic'} in the question.` },
      { stage: 2, label: "Concept hint", text: `Review the defining properties and constraints of ${selectedConcept?.title || 'the concept'}.` },
      { stage: 3, label: "Worked step", text: explanation ? explanation.slice(0, 100) : "Test each option against the invariant to eliminate contradictory answers." },
      { stage: 4, label: "Full explanation", text: explanation || "Refer to the course notes for the full derivation and proof." },
    ]);
  };

  const handleSubmit = (targetStatus = "published") => {
    setErrorMsg("");
    if (!prompt.trim()) {
      setErrorMsg("Please enter the question text.");
      return;
    }
    if (options.some((o) => !o.text.trim())) {
      setErrorMsg("All option fields must be filled in.");
      return;
    }
    if (correctOptionIds.length === 0) {
      setErrorMsg("Please mark at least one correct answer option.");
      return;
    }

    const correctIndex = options.findIndex((o) => correctOptionIds.includes(o.id));

    const questionData = {
      id: initialQuestion?.id || `q-man-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      courseId,
      conceptId,
      prompt: prompt.trim(),
      type,
      difficulty,
      marks: Number(marks) || 1,
      options,
      correctOptionIds,
      correctIndex: correctIndex !== -1 ? correctIndex : 0,
      explanation: explanation.trim(),
      hints,
      status: targetStatus,
      source: initialQuestion?.source || "manual",
    };

    onSave(questionData);
  };

  // Preview object formatted for GuidedPracticeQuestion
  const previewQuestion = {
    id: "preview-q",
    courseId,
    conceptId,
    prompt: prompt || "Your question prompt will appear here...",
    type,
    options: options.map((o) => o.text || o.label),
    correctIndex: options.findIndex((o) => correctOptionIds.includes(o.id)),
    hints,
  };

  return (
    <div className="space-y-6">
      {/* Editor / Student Preview Tab Bar */}
      <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPreviewStudentMode(false)}
            className={cn(
              "px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer",
              !previewStudentMode
                ? "bg-[var(--soft-blue)] text-[var(--accent)]"
                : "text-[var(--muted)] hover:text-[var(--ink)]"
            )}
          >
            Question Editor
          </button>
          <button
            type="button"
            onClick={() => setPreviewStudentMode(true)}
            className={cn(
              "px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer flex items-center gap-1.5",
              previewStudentMode
                ? "bg-[var(--soft-blue)] text-[var(--accent)]"
                : "text-[var(--muted)] hover:text-[var(--ink)]"
            )}
          >
            <Eye className="h-3.5 w-3.5" />
            <span>Student Preview</span>
          </button>
        </div>

        {onCancel && (
          <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      {errorMsg && (
        <div className="rounded-lg border border-[var(--error)]/40 bg-[var(--error-bg)] p-3 text-xs text-[var(--error)]">
          {errorMsg}
        </div>
      )}

      {previewStudentMode ? (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
          <div className="text-xs text-[var(--muted)] flex items-center gap-1.5">
            <Eye className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span>Interactive Student Preview — test question answering and hint ladder:</span>
          </div>
          <GuidedPracticeQuestion
            question={previewQuestion}
            conceptTitle={concepts.find((c) => c.id === conceptId)?.title || "Curriculum Concept"}
            onSubmitAttempt={() => ({ isCorrect: true, independent: true })}
          />
        </div>
      ) : (
        <div className="space-y-5">
          {/* Metadata row: Concept, Type, Difficulty, Marks */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="text-xs font-semibold text-[var(--ink)] block mb-1">
                Curriculum Topic
              </label>
              <select
                value={conceptId}
                onChange={(e) => setConceptId(e.target.value)}
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--ink)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
              >
                {concepts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.shortLabel || c.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-[var(--ink)] block mb-1">
                Question Type
              </label>
              <select
                value={type}
                onChange={(e) => handleTypeChange(e.target.value)}
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--ink)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
              >
                {QUESTION_TYPES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-[var(--ink)] block mb-1">
                Difficulty Level
              </label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--ink)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
              >
                {DIFFICULTIES.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-[var(--ink)] block mb-1">
                Marks / Points
              </label>
              <input
                type="number"
                min={1}
                max={20}
                value={marks}
                onChange={(e) => setMarks(e.target.value)}
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--ink)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
              />
            </div>
          </div>

          {/* Question Prompt */}
          <div>
            <label className="text-xs font-semibold text-[var(--ink)] block mb-1">
              Question Prompt
            </label>
            <textarea
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g. Which asymptotic bound tightens T(n) = 2T(n/2) + O(n)?"
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
            />
          </div>

          {/* Answer Options */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-[var(--ink)]">
                Answer Choices <span className="text-[var(--muted)] font-normal">(Click checkmark to select correct answer)</span>
              </label>
              {type !== "true_false" && options.length < 8 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleAddOption}
                  className="text-xs gap-1 h-7"
                >
                  <Plus className="h-3 w-3" />
                  Add Choice
                </Button>
              )}
            </div>

            <div className="space-y-2">
              {options.map((opt) => {
                const isCorrect = correctOptionIds.includes(opt.id);

                return (
                  <div
                    key={opt.id}
                    className={cn(
                      "flex items-center gap-2.5 rounded-lg border p-2 transition-colors",
                      isCorrect
                        ? "border-[var(--success)] bg-[var(--success-bg)]/40"
                        : "border-[var(--border)] bg-[var(--surface)]"
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => handleToggleCorrectOption(opt.id)}
                      title={isCorrect ? "Correct answer" : "Mark as correct"}
                      className={cn(
                        "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors cursor-pointer",
                        isCorrect
                          ? "border-[var(--success)] bg-[var(--success)] text-white"
                          : "border-[var(--border)] hover:border-[var(--accent)] text-transparent"
                      )}
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>

                    <span className="text-xs font-bold text-[var(--muted)] shrink-0 w-4">
                      {opt.label}
                    </span>

                    <input
                      type="text"
                      disabled={type === "true_false"}
                      value={opt.text}
                      onChange={(e) => handleOptionTextChange(opt.id, e.target.value)}
                      placeholder={`Option ${opt.label} text...`}
                      className="flex-1 min-w-0 bg-transparent text-xs text-[var(--ink)] focus:outline-none"
                    />

                    {type !== "true_false" && options.length > 2 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveOption(opt.id)}
                        aria-label={`Remove option ${opt.label}`}
                        className="text-[var(--muted)] hover:text-[var(--error)] p-1 transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Explanation */}
          <div>
            <label className="text-xs font-semibold text-[var(--ink)] block mb-1">
              Detailed Explanation / Solution
            </label>
            <textarea
              rows={2}
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
              placeholder="Explain why the correct answer is right and why distractors fail..."
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2.5 text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
            />
          </div>

          {/* Four-Stage Guided Practice Hints */}
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]/20 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Lightbulb className="h-4 w-4 text-amber-500" />
                <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--ink)]">
                  Four-Stage Think-First Hints
                </h4>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAutoGenerateHints}
                className="text-xs h-7 gap-1"
              >
                <Sparkles className="h-3 w-3 text-amber-500" />
                Auto-generate hints
              </Button>
            </div>
            <p className="text-[11.5px] text-[var(--muted)]">
              Early hints give directional nudges without revealing the answer. Students only receive credit for independent understanding when using 0 hints.
            </p>

            <div className="space-y-2.5">
              {hints.map((hint) => (
                <div key={hint.stage} className="space-y-1">
                  <span className="text-[11px] font-semibold text-[var(--accent)]">
                    Stage {hint.stage} — {hint.label}
                  </span>
                  <input
                    type="text"
                    value={hint.text}
                    onChange={(e) => handleHintChange(hint.stage, e.target.value)}
                    placeholder={`Stage ${hint.stage} hint text...`}
                    className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--ink)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-[var(--border)]">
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
              Publish to Question Bank
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
