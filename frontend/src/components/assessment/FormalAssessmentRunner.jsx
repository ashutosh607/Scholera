import { useState, useEffect, useCallback } from "react";
import {
  Clock,
  CheckCircle2,
  XCircle,
  Award,
  ChevronRight,
  ChevronLeft,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function FormalAssessmentRunner({
  assessment,
  questions = [],
  onSubmitAttempt,
  onExit,
  initialResult = null,
}) {
  const assessmentQuestions = questions.filter((q) =>
    (assessment?.questionIds || []).includes(q.id)
  );

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState(
    initialResult?.evaluatedAnswers
      ? Object.fromEntries(
          Object.entries(initialResult.evaluatedAnswers).map(([k, v]) => [k, v.selected])
        )
      : {}
  );
  const [timeLeft, setTimeLeft] = useState(
    initialResult ? 0 : assessment?.timeLimitMinutes ? assessment.timeLimitMinutes * 60 : null
  );
  const [result, setResult] = useState(initialResult || null);
  const [submitted, setSubmitted] = useState(Boolean(initialResult));

  const handleFinalSubmit = useCallback(() => {
    if (submitted) return;
    setSubmitted(true);
    const timeSpent = assessment?.timeLimitMinutes
      ? assessment.timeLimitMinutes * 60 - (timeLeft || 0)
      : 120;

    const outcome = onSubmitAttempt({
      assessmentId: assessment.id,
      answers,
      timeSpentSeconds: timeSpent,
    });
    setResult(outcome);
  }, [submitted, assessment, timeLeft, onSubmitAttempt, answers]);

  // Timer countdown
  useEffect(() => {
    if (timeLeft === null || submitted || timeLeft <= 0) return;
    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          handleFinalSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [timeLeft, submitted, handleFinalSubmit]);

  const currentQ = assessmentQuestions[currentIndex];

  const handleSelectOption = (questionId, optId) => {
    if (submitted) return;
    setAnswers((prev) => ({ ...prev, [questionId]: optId }));
  };

  const formatTimer = (seconds) => {
    if (seconds === null) return "Untimed";
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  };

  if (result) {
    return (
      <div className="flex flex-col max-h-[88vh] rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl overflow-hidden max-w-2xl mx-auto">
        <div className="flex items-center justify-between border-b border-[var(--border)] px-6 py-3.5 shrink-0 bg-[var(--surface)]">
          <span className="text-xs font-semibold text-[var(--muted)] uppercase tracking-wider">
            Assessment Results
          </span>
          {onExit && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onExit}
              aria-label="Close results"
              className="h-8 w-8 text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-muted)] cursor-pointer rounded-full"
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--soft-blue)] text-[var(--accent)] mx-auto">
            <Award className="h-8 w-8" />
          </div>

          <div className="space-y-1">
            <h2 className="text-xl font-bold text-[var(--ink)]">{assessment.title} — Completed</h2>
            <p className="text-xs text-[var(--muted)]">Your responses have been recorded and graded.</p>
          </div>

          <div className="grid grid-cols-3 gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]/30 p-4">
            <div>
              <div className="text-[11px] font-semibold text-[var(--muted)]">Score</div>
              <div className="text-xl font-bold text-[var(--ink)]">
                {result.score} / {result.totalMarks}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-semibold text-[var(--muted)]">Percentage</div>
              <div className="text-xl font-bold text-[var(--accent)]">{result.percentage}%</div>
            </div>
            <div>
              <div className="text-[11px] font-semibold text-[var(--muted)]">Status</div>
              <div
                className={cn(
                  "text-xl font-bold",
                  result.passed ? "text-[var(--success)]" : "text-[var(--error)]"
                )}
              >
                {result.passed ? "Passed" : "Needs Review"}
              </div>
            </div>
          </div>

          {/* Answers breakdown */}
          <div className="text-left space-y-3 pt-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">
              Submission Breakdown
            </h3>
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {assessmentQuestions.map((q, idx) => {
                const res = result.answers[q.id];
                return (
                  <div
                    key={q.id}
                    className="rounded-lg border border-[var(--border)] p-3 text-xs space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[var(--ink)]">
                        Q{idx + 1}. {q.prompt}
                      </span>
                      {res?.isCorrect ? (
                        <span className="text-[var(--success)] flex items-center gap-1 font-bold">
                          <CheckCircle2 className="h-4 w-4" /> Correct
                        </span>
                      ) : (
                        <span className="text-[var(--error)] flex items-center gap-1 font-bold">
                          <XCircle className="h-4 w-4" /> Incorrect
                        </span>
                      )}
                    </div>
                    {q.explanation && (
                      <p className="text-[11px] text-[var(--muted)]">{q.explanation}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex justify-center p-4 border-t border-[var(--border)] bg-[var(--surface-muted)]/30 shrink-0">
          {onExit && (
            <Button variant="accent" size="sm" onClick={onExit}>
              Return to Assessments
            </Button>
          )}
        </div>
      </div>
    );
  }

  if (!currentQ) {
    return (
      <div className="rounded-xl border border-[var(--border)] p-8 text-center text-xs text-[var(--muted)]">
        No questions loaded for this assessment.
      </div>
    );
  }

  return (
    <div className="flex flex-col max-h-[88vh] rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl overflow-hidden max-w-2xl mx-auto">
      {/* Pinned Assessment Header with Cross Button */}
      <div className="flex items-center justify-between border-b border-[var(--border)] px-6 py-4 shrink-0 bg-[var(--surface)]">
        <div>
          <h2 className="text-sm font-bold text-[var(--ink)]">{assessment.title}</h2>
          <span className="text-xs text-[var(--muted)]">
            Question {currentIndex + 1} of {assessmentQuestions.length}
          </span>
        </div>

        <div className="flex items-center gap-3">
          {timeLeft !== null && (
            <div
              className={cn(
                "flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums border",
                timeLeft < 180
                  ? "border-[var(--error)] bg-[var(--error-bg)] text-[var(--error)] animate-pulse"
                  : "border-[var(--border)] bg-[var(--surface-muted)] text-[var(--ink)]"
              )}
            >
              <Clock className="h-3.5 w-3.5" />
              <span>{formatTimer(timeLeft)}</span>
            </div>
          )}

          {onExit && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onExit}
              aria-label="Exit assessment"
              className="h-8 w-8 text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-muted)] cursor-pointer rounded-full"
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>

      {/* Scrollable Question Body */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        <h3 className="text-sm font-semibold text-[var(--ink)] leading-relaxed">
          {currentQ.prompt}
        </h3>

        <div className="space-y-2.5">
          {currentQ.options.map((opt) => {
            const isSelected = answers[currentQ.id] === opt.id;
            return (
              <label
                key={opt.id}
                onClick={() => handleSelectOption(currentQ.id, opt.id)}
                className={cn(
                  "flex items-center gap-3 rounded-lg border p-3 text-xs transition-colors cursor-pointer",
                  isSelected
                    ? "border-[var(--accent)] bg-[var(--soft-blue)]/50 text-[var(--ink)] font-semibold ring-1 ring-[var(--accent)]"
                    : "border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-muted)] text-[var(--body)]"
                )}
              >
                <input
                  type="radio"
                  name={`question-${currentQ.id}`}
                  checked={isSelected}
                  onChange={() => handleSelectOption(currentQ.id, opt.id)}
                  className="h-4 w-4 accent-[var(--accent)]"
                />
                <span className="font-bold text-[var(--muted)] w-4">{opt.label}</span>
                <span className="flex-1">{opt.text}</span>
              </label>
            );
          })}
        </div>
      </div>

      {/* Pinned Footer Navigation */}
      <div className="flex items-center justify-between px-6 py-3 border-t border-[var(--border)] bg-[var(--surface-muted)]/30 shrink-0">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={currentIndex === 0}
          onClick={() => setCurrentIndex((prev) => prev - 1)}
          className="gap-1 text-xs"
        >
          <ChevronLeft className="h-4 w-4" /> Previous
        </Button>

        <div className="flex items-center gap-2">
          {currentIndex < assessmentQuestions.length - 1 ? (
            <Button
              type="button"
              variant="accent"
              size="sm"
              onClick={() => setCurrentIndex((prev) => prev + 1)}
              className="gap-1 text-xs"
            >
              Next <ChevronRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button
              type="button"
              variant="accent"
              size="sm"
              onClick={handleFinalSubmit}
              className="gap-1 text-xs"
            >
              Submit Assessment
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
