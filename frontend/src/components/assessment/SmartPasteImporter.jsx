import { useState, useId } from "react";
import {
  ClipboardCopy,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Save,
  Send,
  Trash2,
  Edit2,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { parseRawQuestionsText } from "@/utils/questionParser";
import { cn } from "@/lib/utils";

const SAMPLE_PASTE_TEXT = `1. Which rotation corrects an LL imbalance in an AVL tree?
A) Left rotation
B) Right rotation
C) LR rotation
D) RL rotation
Answer: B
Explanation: An LL imbalance occurs when the left child of a node is left-heavy. A single right rotation restores balance.

2. Which data structure follows LIFO (Last-In, First-Out)?
(a) Queue
(b) Stack
(c) Array
(d) Graph
Correct answer: Stack
Explanation: A stack pushes and pops elements exclusively from the top, strictly enforcing LIFO.

3. In a valid Binary Search Tree, in-order traversal outputs elements in sorted ascending order.
True / False
Answer: True
Explanation: In-order visits left-subtree (smaller), current root, then right-subtree (larger).`;

export function SmartPasteImporter({
  courseId = "cs201",
  concepts = [],
  onImportComplete,
  onCancel,
}) {
  const [rawText, setRawText] = useState("");
  const [selectedConceptId, setSelectedConceptId] = useState(concepts[0]?.id || "");
  const [parsedResult, setParsedResult] = useState(null);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [editingCardId, setEditingCardId] = useState(null);
  const rawInputId = useId();

  const handleParse = () => {
    if (!rawText.trim()) return;
    const result = parseRawQuestionsText(rawText, courseId, selectedConceptId);
    setParsedResult(result);
    // Select all valid by default
    const validIds = new Set(result.questions.map((q) => q.id));
    setSelectedIds(validIds);
  };

  const handleLoadSample = () => {
    setRawText(SAMPLE_PASTE_TEXT);
  };

  const handleToggleSelect = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleToggleSelectAll = () => {
    if (!parsedResult) return;
    if (selectedIds.size === parsedResult.questions.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(parsedResult.questions.map((q) => q.id)));
    }
  };

  const handleRemoveQuestion = (id) => {
    if (!parsedResult) return;
    const updated = parsedResult.questions.filter((q) => q.id !== id);
    setParsedResult({
      questions: updated,
      stats: {
        total: updated.length,
        valid: updated.filter((q) => !q.needsReview).length,
        needsReview: updated.filter((q) => q.needsReview).length,
      },
    });
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  };

  const handleUpdateQuestion = (id, updates) => {
    if (!parsedResult) return;
    const updated = parsedResult.questions.map((q) => {
      if (q.id !== id) return q;
      const merged = { ...q, ...updates };
      const hasAnswer = merged.correctOptionIds && merged.correctOptionIds.length > 0;
      const hasPrompt = Boolean(merged.prompt && merged.prompt.trim());
      const hasOptions = merged.options && merged.options.length >= 2;
      const needsReview = !hasAnswer || !hasPrompt || !hasOptions;
      return {
        ...merged,
        needsReview,
        reviewReasons: needsReview ? ["Please verify prompt and correct answer"] : [],
      };
    });

    setParsedResult({
      questions: updated,
      stats: {
        total: updated.length,
        valid: updated.filter((q) => !q.needsReview).length,
        needsReview: updated.filter((q) => q.needsReview).length,
      },
    });
  };

  const handleCommit = (status = "draft") => {
    if (!parsedResult) return;
    const toImport = parsedResult.questions
      .filter((q) => selectedIds.has(q.id))
      .map((q) => ({
        ...q,
        status,
        conceptId: q.conceptId || selectedConceptId,
      }));

    if (toImport.length === 0) return;
    onImportComplete(toImport);
  };

  return (
    <div className="space-y-6">
      {/* Step 1: Input text if not parsed yet */}
      {!parsedResult ? (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[var(--ink)]">
                Smart Copy & Paste Questions
              </h3>
              <p className="text-xs text-[var(--muted)]">
                Paste any formatted questions from ChatGPT, Word, Google Docs, or exams.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleLoadSample}
                className="text-xs gap-1.5"
              >
                <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                Paste sample questions
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-[var(--ink)] block mb-1">
                Assign to Curriculum Topic
              </label>
              <select
                value={selectedConceptId}
                onChange={(e) => setSelectedConceptId(e.target.value)}
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--ink)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
              >
                {concepts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.shortLabel || c.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor={rawInputId} className="sr-only">
              Paste formatted questions
            </label>
            <textarea
              id={rawInputId}
              rows={12}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder={`Paste questions here...
Example format:
1. Which data structure follows LIFO?
A) Queue
B) Stack
C) Tree
Answer: B
Explanation: Stack uses push and pop on top.`}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-xs font-mono text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
            />
          </div>

          <div className="flex justify-end gap-2">
            {onCancel && (
              <Button type="button" variant="outline" size="sm" onClick={onCancel}>
                Cancel
              </Button>
            )}
            <Button
              type="button"
              variant="accent"
              size="sm"
              disabled={!rawText.trim()}
              onClick={handleParse}
              className="gap-1.5"
            >
              <ClipboardCopy className="h-4 w-4" />
              Parse & Preview Questions
            </Button>
          </div>
        </div>
      ) : (
        /* Step 2: Review and edit parsed questions */
        <div className="space-y-5">
          {/* Stats Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <span className="font-bold text-[var(--ink)]">
                {parsedResult.stats.total} Questions Detected
              </span>
              <span className="text-[var(--success)] flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {parsedResult.stats.valid} Ready to publish
              </span>
              {parsedResult.stats.needsReview > 0 && (
                <span className="text-amber-600 flex items-center gap-1 font-semibold">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  {parsedResult.stats.needsReview} Needs review
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setParsedResult(null)}
                className="text-xs"
              >
                Re-paste text
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleToggleSelectAll}
                className="text-xs"
              >
                {selectedIds.size === parsedResult.questions.length
                  ? "Deselect All"
                  : "Select All"}
              </Button>
            </div>
          </div>

          {/* Question Cards List */}
          <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
            {parsedResult.questions.map((q, qIdx) => {
              const isSelected = selectedIds.has(q.id);
              const isEditing = editingCardId === q.id;

              return (
                <div
                  key={q.id}
                  className={cn(
                    "rounded-xl border p-4 transition-all text-xs space-y-3",
                    q.needsReview
                      ? "border-amber-300 bg-amber-50/30 dark:bg-amber-950/10 dark:border-amber-900/40"
                      : "border-[var(--border)] bg-[var(--surface)]",
                    isSelected ? "ring-1 ring-[var(--accent)]" : "opacity-75"
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => handleToggleSelect(q.id)}
                        className="h-4 w-4 rounded accent-[var(--accent)] cursor-pointer"
                      />
                      <span className="font-bold text-[var(--muted)]">Q{qIdx + 1}</span>
                      <span className="rounded-md bg-[var(--soft-blue)] px-2 py-0.5 text-[10.5px] font-semibold text-[var(--accent)]">
                        {concepts.find((c) => c.id === (q.conceptId || selectedConceptId))?.shortLabel || 'Topic'}
                      </span>
                      {q.needsReview && (
                        <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[10.5px] font-semibold text-amber-800">
                          {q.reviewReasons.join(" · ")}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => setEditingCardId(isEditing ? null : q.id)}
                        title={isEditing ? "Done editing" : "Edit question"}
                        className="h-7 w-7"
                      >
                        {isEditing ? <Check className="h-3.5 w-3.5 text-[var(--success)]" /> : <Edit2 className="h-3.5 w-3.5" />}
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => handleRemoveQuestion(q.id)}
                        title="Delete question"
                        className="h-7 w-7 text-[var(--muted)] hover:text-[var(--error)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>

                  {/* Prompt */}
                  {isEditing ? (
                    <textarea
                      rows={2}
                      value={q.prompt}
                      onChange={(e) => handleUpdateQuestion(q.id, { prompt: e.target.value })}
                      className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2 text-xs"
                    />
                  ) : (
                    <p className="font-semibold text-[var(--ink)] leading-relaxed">
                      {q.prompt}
                    </p>
                  )}

                  {/* Options */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {q.options.map((opt) => {
                      const isCorrect = (q.correctOptionIds || []).includes(opt.id);

                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            if (isEditing || q.needsReview) {
                              handleUpdateQuestion(q.id, { correctOptionIds: [opt.id] });
                            }
                          }}
                          className={cn(
                            "flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left transition-colors",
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
                        </button>
                      );
                    })}
                  </div>

                  {/* Explanation if present */}
                  {q.explanation && (
                    <div className="rounded-md bg-[var(--surface-muted)]/50 p-2 text-[11px] text-[var(--muted)]">
                      <strong>Explanation:</strong> {q.explanation}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Action Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--border)]">
            <span className="text-xs text-[var(--muted)]">
              {selectedIds.size} of {parsedResult.questions.length} questions selected
            </span>

            <div className="flex items-center gap-2">
              {onCancel && (
                <Button type="button" variant="outline" size="sm" onClick={onCancel}>
                  Cancel
                </Button>
              )}
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={selectedIds.size === 0}
                onClick={() => handleCommit("draft")}
                className="gap-1.5"
              >
                <Save className="h-3.5 w-3.5" />
                Save Selected as Drafts
              </Button>
              <Button
                type="button"
                variant="accent"
                size="sm"
                disabled={selectedIds.size === 0}
                onClick={() => handleCommit("published")}
                className="gap-1.5"
              >
                <Send className="h-3.5 w-3.5" />
                Publish Selected to Question Bank
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
