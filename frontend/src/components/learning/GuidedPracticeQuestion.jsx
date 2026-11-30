import { useRef, useState } from "react";
import { AnimatedAccordion } from "@/components/motion/MotionSystem";
import { usePanelMotion } from "@/components/motion/hooks";
import { BookOpenCheck, CheckCircle2, HelpCircle, Lightbulb, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const CONFIDENCE_OPTIONS = [
  { value: 25, label: "25% · Guessing" },
  { value: 50, label: "50% · Unsure" },
  { value: 75, label: "75% · Fairly sure" },
  { value: 100, label: "100% · Certain" },
];

export function GuidedPracticeQuestion(props) {
  return <QuestionAttempt key={`${props.question?.id}:${props.question?.version || ''}`} {...props} />;
}

function QuestionAttempt({
  question,
  conceptTitle,
  mode = "practice",
  onSubmitAttempt,
  onComplete,
  allowRetry = true,
}) {
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [confidence, setConfidence] = useState(null);
  const [revealedHintStage, setRevealedHintStage] = useState(0);
  const [result, setResult] = useState(null);
  const [answerRevealed, setAnswerRevealed] = useState(false);
  const [error, setError] = useState("");
  const submitted = useRef(false);
  const panelRef = usePanelMotion(question?.id);

  if (!question) return null;

  const hints = question.hints || [];
  const nextHint = hints[revealedHintStage] || null;

  const handleRevealHint = () => {
    if (revealedHintStage < hints.length) {
      setRevealedHintStage((prev) => prev + 1);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (selectedIndex === null || submitted.current) return;
    submitted.current = true;
    setError("");
    try {
      const outcome = onSubmitAttempt({
      courseId: question.courseId,
      conceptId: question.conceptId,
      resourceId: question.resourceId,
      questionId: question.id,
      selectedIndex,
      confidence,
      hintsUsed: revealedHintStage,
      answerRevealed,
      mode,
    });
    setResult(outcome);
    setAnswerRevealed(true);
    onComplete?.(outcome);
    } catch (err) {
      submitted.current = false;
      setError(err.message || "Unable to save your answer. Please try again.");
    }
  };

  const handleReset = () => {
    setSelectedIndex(null);
    setConfidence(null);
    setRevealedHintStage(0);
    setResult(null);
    submitted.current = false;
  };

  return (
    <form
      ref={panelRef}
      onSubmit={handleSubmit}
      className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--soft-blue)] px-2.5 py-0.5 text-[11.5px] font-semibold text-[var(--accent)]">
            <BookOpenCheck className="h-3 w-3" aria-hidden="true" />
            <span>{conceptTitle || "Concept check"}</span>
          </span>
          {mode === "recall" && (
            <span className="rounded-full border border-[var(--border)] bg-[var(--surface-muted)] px-2 py-0.5 text-[11px] font-medium text-[var(--muted)]">
              Daily recall
            </span>
          )}
          {mode === "diagnostic" && (
            <span className="rounded-full border border-[var(--correction-border)] bg-[var(--correction-bg)] px-2 py-0.5 text-[11px] font-semibold text-[var(--correction)]">
              Prerequisite check
            </span>
          )}
        </div>
        {hints.length > 0 && !result && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleRevealHint}
            disabled={revealedHintStage >= hints.length}
            className="text-[12.5px]"
          >
            <Lightbulb className="h-3.5 w-3.5 text-[var(--correction)]" aria-hidden="true" />
            <span>
              {revealedHintStage >= hints.length
                ? "All hints shown"
                : `Show ${nextHint?.label || "hint"} (${revealedHintStage + 1}/${hints.length})`}
            </span>
          </Button>
        )}
      </div>

      <p className="text-[14.5px] font-semibold leading-snug text-[var(--ink)]">{question.prompt}</p>

      {/* Progressive 4-stage hint ladder */}
      <AnimatedAccordion open={revealedHintStage > 0}>
        <div className="space-y-2 rounded-[var(--radius-sm)] border border-[var(--correction-border)] bg-[var(--correction-bg)]/50 p-3">
          <p className="text-[11.5px] font-semibold uppercase tracking-wide text-[var(--correction)]">
            Think-first guidance ({revealedHintStage} of {hints.length})
          </p>
          <ol className="space-y-1.5 text-[13px] text-[var(--body)]">
            {hints.slice(0, revealedHintStage).map((h) => (
              <li key={h.stage}>
                <strong className="font-semibold text-[var(--ink)]">
                  Stage {h.stage} ({h.label}):
                </strong>{" "}
                {h.text}
              </li>
            ))}
          </ol>
        </div>
      </AnimatedAccordion>
      {answerRevealed && !result && <p className="text-[12px] text-[var(--muted)]">You have seen this answer. Retries are guided practice; use a different check to demonstrate independent understanding.</p>}

      {/* Answer options */}
      <fieldset className="space-y-2" disabled={Boolean(result)}>
        <legend className="sr-only">Answer choices</legend>
        {(question.options || []).map((opt, idx) => {
          const isSelected = selectedIndex === idx;
          const isCorrectOption = result && idx === result.correctIndex;
          const isWrongSelected = result && isSelected && !result.isCorrect;
          const optText = typeof opt === "object" ? opt?.text || "" : String(opt);
          const optKey = typeof opt === "object" ? opt?.id || `opt-${idx}` : `${opt}-${idx}`;

          return (
            <label
              key={optKey}
              className={cn(
                "flex cursor-pointer items-start gap-2.5 rounded-[var(--radius-sm)] border px-3.5 py-2.5 text-[13.5px] transition-colors",
                isCorrectOption
                  ? "border-[var(--success)] bg-[var(--success-bg)] text-[var(--ink)]"
                  : isWrongSelected
                  ? "border-[var(--error)] bg-[var(--error-bg)] text-[var(--ink)]"
                  : isSelected
                  ? "border-[var(--accent)] bg-[var(--soft-blue)]/60 text-[var(--ink)]"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--body)] hover:bg-[var(--surface-muted)]"
              )}
            >
              <input
                type="radio"
                name={`question-${question.id}`}
                checked={isSelected}
                onChange={() => setSelectedIndex(idx)}
                className="mt-1 h-4 w-4 accent-[var(--accent)]"
              />
              <span className="flex-1">{optText}</span>
            </label>
          );
        })}
      </fieldset>

      {/* Optional Confidence Calibration (does not affect grades) */}
      {!result && (
        <div className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-muted)]/60 p-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[12.5px] font-medium text-[var(--ink)]">
              How confident are you in this answer? <span className="text-[var(--muted)]">(optional · private)</span>
            </span>
            {confidence != null && (
              <button
                type="button"
                onClick={() => setConfidence(null)}
                className="text-[12px] font-medium text-[var(--muted)] hover:text-[var(--ink)]"
              >
                Skip rating
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {CONFIDENCE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setConfidence(confidence === opt.value ? null : opt.value)}
                aria-pressed={confidence === opt.value}
                className={cn(
                  "rounded-[var(--radius-xs)] border px-2.5 py-1.5 text-[12px] font-medium transition-colors text-left",
                  confidence === opt.value
                    ? "border-[var(--accent)] bg-[var(--soft-blue)] text-[var(--accent)]"
                    : "border-[var(--border)] bg-[var(--surface)] text-[var(--body)] hover:bg-[var(--surface-muted)]"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Post-submit feedback */}
      {result && (
        <div
          role="status"
          className={cn(
            "rounded-[var(--radius-sm)] border p-3.5 space-y-1.5",
            result.isCorrect
              ? "border-[var(--success)]/40 bg-[var(--success-bg)]"
              : "border-[var(--error)]/40 bg-[var(--error-bg)]"
          )}
        >
          <div className="flex items-center gap-2 text-[13.5px] font-semibold text-[var(--ink)]">
            {result.isCorrect ? (
              <CheckCircle2 className="h-4 w-4 text-[var(--success)]" aria-hidden="true" />
            ) : (
              <XCircle className="h-4 w-4 text-[var(--error)]" aria-hidden="true" />
            )}
            <span>
              {result.isCorrect
                ? (result.independent === false || revealedHintStage > 0 || result.assisted ? "Correct with support. Try an independent follow-up check." : "Correct. Independent evidence recorded.")
                : "Not quite — added to your Mistake Notebook for follow-up."}
            </span>
          </div>
          {confidence != null && (
            <p className="text-[12.5px] text-[var(--body)]">
              Calibration check: you rated <strong>{confidence}%</strong> confidence and answered{" "}
              <strong>{result.isCorrect ? "correctly" : "incorrectly"}</strong>.
            </p>
          )}
          {hints[3] && (
            <p className="text-[12.5px] text-[var(--body)]">
              <strong>Explanation:</strong> {hints[3].text}
            </p>
          )}
        </div>
      )}
      {error && <p role="alert" className="text-[13px] text-[var(--error)]">{error}</p>}

      <div className="flex flex-wrap items-center justify-between gap-2">
        {!result ? (
          <Button type="submit" variant="accent" size="sm" disabled={selectedIndex === null}>
            Check answer
          </Button>
        ) : allowRetry ? (
          <Button type="button" variant="outline" size="sm" onClick={handleReset}>
            Try another attempt
          </Button>
        ) : null}
        <span className="inline-flex items-center gap-1 text-[11.5px] text-[var(--muted)]">
          <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Confidence ratings never affect grades</span>
        </span>
      </div>
    </form>
  );
}
