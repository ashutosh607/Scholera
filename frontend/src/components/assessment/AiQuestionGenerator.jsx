import { useState } from "react";
import {
  Sparkles,
  RotateCcw,
  Save,
  Send,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { generateQuestionsWithAi } from "@/services/aiQuestionService";
import { cn } from "@/lib/utils";

export function AiQuestionGenerator({
  courseId = "cs201",
  concepts = [],
  resources = [],
  onGenerateComplete,
  onCancel,
}) {
  const [conceptId, setConceptId] = useState(concepts[0]?.id || "");
  const [count, setCount] = useState(3);
  const [difficulty, setDifficulty] = useState("medium");
  const [style, setStyle] = useState("conceptual");
  const [customPrompt, setCustomPrompt] = useState("");
  const [selectedResourceIds, setSelectedResourceIds] = useState([]);
  const [loading, setLoading] = useState(false);
  const [generatedQuestions, setGeneratedQuestions] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");

  const selectedConcept = concepts.find((c) => c.id === conceptId) || concepts[0];
  const relevantResources = resources.filter((r) => r.courseId === courseId);

  const handleGenerate = async () => {
    setErrorMsg("");
    setLoading(true);
    try {
      const materials = relevantResources.filter((r) => selectedResourceIds.includes(r.id));
      const questions = await generateQuestionsWithAi({
        courseId,
        conceptId,
        conceptTitle: selectedConcept?.title || "Data Structures",
        count: Number(count),
        difficulty,
        style,
        customInstructions: customPrompt,
        materials,
      });

      setGeneratedQuestions(questions);
    } catch (err) {
      setErrorMsg(err.message || "Failed to generate questions. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveQuestion = (id) => {
    setGeneratedQuestions((prev) => prev.filter((q) => q.id !== id));
  };

  const handleCommit = (status = "draft") => {
    if (!generatedQuestions || generatedQuestions.length === 0) return;
    const toImport = generatedQuestions.map((q) => ({
      ...q,
      status,
      conceptId: q.conceptId || conceptId,
    }));
    onGenerateComplete(toImport);
  };

  return (
    <div className="space-y-6">
      {!generatedQuestions ? (
        <div className="space-y-5">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[var(--ink)]">AI Question Generator</h3>
              <p className="text-xs text-[var(--muted)]">
                Synthesize high-quality practice questions and 4-stage hints aligned to course topics.
              </p>
            </div>
          </div>

          {errorMsg && (
            <div className="rounded-lg border border-[var(--error)]/40 bg-[var(--error-bg)] p-3 text-xs text-[var(--error)]">
              {errorMsg}
            </div>
          )}

          {/* Form grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="text-xs font-semibold text-[var(--ink)] block mb-1">
                Target Topic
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
                Number of Questions
              </label>
              <select
                value={count}
                onChange={(e) => setCount(Number(e.target.value))}
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--ink)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
              >
                <option value={1}>1 Question</option>
                <option value={3}>3 Questions</option>
                <option value={5}>5 Questions</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-[var(--ink)] block mb-1">
                Difficulty
              </label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--ink)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
              >
                <option value="easy">Easy (Foundations)</option>
                <option value="medium">Medium (Application)</option>
                <option value="hard">Hard (Analysis & Edge Cases)</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-[var(--ink)] block mb-1">
                Question Style
              </label>
              <select
                value={style}
                onChange={(e) => setStyle(e.target.value)}
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--ink)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
              >
                <option value="conceptual">Conceptual & Definitions</option>
                <option value="application">Code & Algorithm Tracing</option>
                <option value="calculation">Asymptotic & Mathematical</option>
              </select>
            </div>
          </div>

          {/* Optional context materials */}
          {relevantResources.length > 0 && (
            <div>
              <label className="text-xs font-semibold text-[var(--ink)] block mb-1">
                Ground with Course Materials (Optional)
              </label>
              <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto p-2 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)]/20">
                {relevantResources.slice(0, 8).map((res) => {
                  const selected = selectedResourceIds.includes(res.id);
                  return (
                    <button
                      key={res.id}
                      type="button"
                      onClick={() =>
                        setSelectedResourceIds((prev) =>
                          selected ? prev.filter((id) => id !== res.id) : [...prev, res.id]
                        )
                      }
                      className={cn(
                        "rounded-md border px-2.5 py-1 text-xs transition-colors cursor-pointer",
                        selected
                          ? "border-[var(--accent)] bg-[var(--soft-blue)] text-[var(--accent)] font-semibold"
                          : "border-[var(--border)] bg-[var(--surface)] text-[var(--muted)]"
                      )}
                    >
                      {res.title}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Custom instructions */}
          <div>
            <label className="text-xs font-semibold text-[var(--ink)] block mb-1">
              Custom Focus or Instructions (Optional)
            </label>
            <input
              type="text"
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
              placeholder="e.g. Focus on LL vs LR rotations and avoiding common student misconceptions"
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border)]">
            {onCancel && (
              <Button type="button" variant="outline" size="sm" onClick={onCancel}>
                Cancel
              </Button>
            )}
            <Button
              type="button"
              variant="accent"
              size="sm"
              disabled={loading}
              onClick={handleGenerate}
              className="gap-1.5"
            >
              <Sparkles className="h-4 w-4" />
              {loading ? "Generating questions..." : `Generate ${count} Questions`}
            </Button>
          </div>
        </div>
      ) : (
        /* Review Generated Questions */
        <div className="space-y-5">
          <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
            <div>
              <h3 className="text-sm font-bold text-[var(--ink)]">
                Review Generated Questions ({generatedQuestions.length})
              </h3>
              <p className="text-xs text-[var(--muted)]">
                All AI-generated questions stay in draft until you review and publish them.
              </p>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setGeneratedQuestions(null)}
              className="text-xs gap-1"
            >
              <RotateCcw className="h-3 w-3" />
              Generate again
            </Button>
          </div>

          <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
            {generatedQuestions.map((q, idx) => (
              <div
                key={q.id}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-xs space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-[var(--muted)]">Q{idx + 1}</span>
                    <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[10.5px] font-semibold text-amber-800">
                      AI Generated · {q.difficulty}
                    </span>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => handleRemoveQuestion(q.id)}
                    className="h-7 w-7 text-[var(--muted)] hover:text-[var(--error)]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>

                <p className="font-semibold text-[var(--ink)] leading-relaxed">{q.prompt}</p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {q.options.map((opt) => {
                    const isCorrect = (q.correctOptionIds || []).includes(opt.id);
                    return (
                      <div
                        key={opt.id}
                        className={cn(
                          "flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left",
                          isCorrect
                            ? "border-[var(--success)] bg-[var(--success-bg)]/60 text-[var(--ink)] font-semibold"
                            : "border-[var(--border)] bg-[var(--surface)] text-[var(--body)]"
                        )}
                      >
                        <span className={cn(
                          "flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold",
                          isCorrect ? "bg-[var(--success)] text-white" : "bg-[var(--surface-muted)] text-[var(--muted)]"
                        )}>
                          {opt.label}
                        </span>
                        <span className="flex-1 truncate">{opt.text}</span>
                      </div>
                    );
                  })}
                </div>

                {q.explanation && (
                  <div className="rounded-md bg-[var(--surface-muted)]/50 p-2 text-[11px] text-[var(--muted)]">
                    <strong>Explanation:</strong> {q.explanation}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border)]">
            {onCancel && (
              <Button type="button" variant="outline" size="sm" onClick={onCancel}>
                Cancel
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleCommit("draft")}
              className="gap-1.5"
            >
              <Save className="h-3.5 w-3.5" />
              Save All as Drafts
            </Button>
            <Button
              type="button"
              variant="accent"
              size="sm"
              onClick={() => handleCommit("published")}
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
