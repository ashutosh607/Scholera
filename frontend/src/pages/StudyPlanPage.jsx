import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowDown,
  ArrowUp,
  CalendarClock,
  CheckCircle2,
  Circle,
  Lock,
  Plus,
  Sparkles,
  Unlock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/common/EmptyState";
import { useCourseFlow } from "@/store/useCourseFlow";
import { cn } from "@/lib/utils";

const DAILY_BUDGETS = [20, 45, 60, 90];

export function StudyPlanPage() {
  const {
    state,
    activeCourse,
    updateStudyPreferences,
    toggleStudyTask,
    toggleStudyTaskLock,
    moveStudyTask,
    reorderStudyTasks,
    addStudyTask,
  } = useCourseFlow();
  const navigate = useNavigate();

  const [newTitle, setNewTitle] = useState("");
  const [newMinutes, setNewMinutes] = useState(20);
  const [newDate, setNewDate] = useState("2026-11-29");

  const courseId = state.activeCourseId;
  const prefs = state.studyPreferences || { dailyMinutes: 45, pace: "steady" };

  const tasks = useMemo(
    () => (state.studyPlanTasks || []).filter((t) => t.courseId === courseId),
    [state.studyPlanTasks, courseId]
  );

  const freshnessAdjustedTasks = tasks.filter((t) => Boolean(t.freshnessAdjustedReason));
  const pendingTasks = tasks.filter((t) => t.status === "pending");
  const completedTasks = tasks.filter((t) => t.status === "completed");
  const totalPendingMinutes = pendingTasks.reduce((sum, t) => sum + (t.estimatedMinutes || 15), 0);

  const handleAddTask = (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    addStudyTask({
      courseId,
      title: newTitle.trim(),
      estimatedMinutes: Number(newMinutes) || 20,
      scheduledDate: newDate,
      dueDate: newDate,
      type: "practice",
    });
    setNewTitle("");
  };

  if (state.role === "professor") {
    return (
      <div className="space-y-4">
        <h1 className="text-[24px] font-bold text-[var(--ink)]">Student Study Plan</h1>
        <p className="text-[14px] text-[var(--muted)]">
          Switch to Student mode to view and customize the personalized Study Plan.
        </p>
        <Button variant="accent" onClick={() => navigate("/learning-insights")}>
          Open Learning Insights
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
            Study Plan
          </h1>
          <p className="mt-1 text-[14px] text-[var(--body)]">
            Freshness-aware schedule that adapts automatically when course deadlines change.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[12.5px] font-medium text-[var(--muted)]">Daily budget:</span>
          {DAILY_BUDGETS.map((mins) => (
            <button
              key={mins}
              type="button"
              onClick={() => updateStudyPreferences({ dailyMinutes: mins })}
              aria-pressed={prefs.dailyMinutes === mins}
              className={cn(
                "rounded-full border px-3 py-1 text-[12px] font-semibold transition-colors",
                prefs.dailyMinutes === mins
                  ? "border-[var(--accent)] bg-[var(--soft-blue)] text-[var(--accent)]"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--body)] hover:bg-[var(--surface-muted)]"
              )}
            >
              {mins}m
            </button>
          ))}
        </div>
      </header>

      {/* Freshness-aware Rescheduling Banner */}
      {freshnessAdjustedTasks.length > 0 && (
        <div
          role="status"
          className="rounded-[var(--radius-md)] border border-[var(--correction-border)] bg-[var(--correction-bg)]/60 p-4 flex items-start gap-3"
        >
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[var(--correction)]" aria-hidden="true" />
          <div className="space-y-1 text-[13px]">
            <p className="font-semibold text-[var(--ink)]">
              Study plan updated for recent deadline changes ({freshnessAdjustedTasks.length} item
              {freshnessAdjustedTasks.length === 1 ? "" : "s"})
            </p>
            <p className="text-[var(--body)]">
              Completed and locked tasks were preserved untouched; pending unlocked tasks shifted automatically.
            </p>
          </div>
        </div>
      )}

      {/* Quick Add Study Block */}
      <form
        onSubmit={handleAddTask}
        className="rounded-[var(--radius-feature)] border border-[var(--border)] bg-[var(--surface)] p-4 flex flex-col gap-3 sm:flex-row sm:items-end"
      >
        <div className="flex-1 min-w-0">
          <label htmlFor="study-task-title" className="block text-[12px] font-medium text-[var(--muted)] mb-1">
            Add study block
          </label>
          <input
            id="study-task-title"
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="e.g., Practice AVL LR rotations before Lab 7"
            className="w-full rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-muted)]/40 px-3 py-2 text-[13.5px] text-[var(--ink)]"
          />
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <div>
            <label htmlFor="study-task-date" className="block text-[12px] font-medium text-[var(--muted)] mb-1">
              Target day
            </label>
            <input
              id="study-task-date"
              type="date"
              value={newDate}
              onChange={(e) => setNewDate(e.target.value)}
              className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface)] px-2.5 py-2 text-[13px] text-[var(--ink)]"
            />
          </div>
          <div>
            <label htmlFor="study-task-mins" className="block text-[12px] font-medium text-[var(--muted)] mb-1">
              Minutes
            </label>
            <input
              id="study-task-mins"
              type="number"
              min={5}
              max={180}
              value={newMinutes}
              onChange={(e) => setNewMinutes(e.target.value)}
              className="w-20 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface)] px-2.5 py-2 text-[13px] text-[var(--ink)]"
            />
          </div>
          <Button type="submit" variant="accent" size="sm">
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add</span>
          </Button>
        </div>
      </form>

      {/* Pending Tasks */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[16px] font-bold text-[var(--ink)] flex items-center gap-2">
            <CalendarClock className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            <span>Upcoming Agenda ({pendingTasks.length})</span>
          </h2>
          <span className="text-[12.5px] text-[var(--muted)]">
            {totalPendingMinutes} min total · {prefs.dailyMinutes} min/day target
          </span>
        </div>

        {pendingTasks.length === 0 ? (
          <EmptyState
            icon={CheckCircle2}
            title="No pending study tasks"
            description="All scheduled study blocks for this course are completed, or add a new block above."
          />
        ) : (
          <ul className="space-y-2.5">
            {pendingTasks.map((task, idx) => (
              <li
                key={task.id}
                className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => toggleStudyTask(task.id)}
                    aria-label={`Mark ${task.title} complete`}
                    className="mt-0.5 text-[var(--muted)] hover:text-[var(--success)]"
                  >
                    <Circle className="h-5 w-5" />
                  </button>
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[14px] font-semibold text-[var(--ink)]">
                        {task.title}
                      </span>
                      <span className="rounded-full bg-[var(--soft-blue)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent)]">
                        {task.estimatedMinutes} min
                      </span>
                      {task.locked && (
                        <span className="rounded-full bg-[var(--surface-muted)] px-2 py-0.5 text-[11px] font-medium text-[var(--muted)]">
                          Locked
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-[12px] text-[var(--muted)]">
                      <span>Start by: {task.scheduledDate}</span>
                      <span>Due: {task.dueDate}</span>
                    </div>
                    {task.freshnessAdjustedReason && (
                      <p className="text-[12px] font-medium text-[var(--correction)]">
                        {task.freshnessAdjustedReason}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <input
                    type="date"
                    aria-label={`Scheduled date for ${task.title}`}
                    value={task.scheduledDate}
                    disabled={task.locked}
                    onChange={(e) => moveStudyTask(task.id, e.target.value)}
                    className="rounded-[var(--radius-xs)] border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-[12px] text-[var(--ink)] disabled:opacity-50"
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={task.locked ? `Unlock ${task.title}` : `Lock ${task.title}`}
                    onClick={() => toggleStudyTaskLock(task.id)}
                  >
                    {task.locked ? <Lock className="h-4 w-4 text-[var(--accent)]" /> : <Unlock className="h-4 w-4" />}
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    disabled={idx === 0}
                    aria-label={`Move ${task.title} up`}
                    onClick={() => reorderStudyTasks(task.id, pendingTasks[idx - 1].id)}
                  >
                    <ArrowUp className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    disabled={idx === pendingTasks.length - 1}
                    aria-label={`Move ${task.title} down`}
                    onClick={() => reorderStudyTasks(task.id, pendingTasks[idx + 1].id)}
                  >
                    <ArrowDown className="h-4 w-4" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Completed Tasks */}
      {completedTasks.length > 0 && (
        <section className="space-y-2.5">
          <h2 className="text-[14.5px] font-bold text-[var(--muted)]">
            Completed ({completedTasks.length})
          </h2>
          <ul className="space-y-2">
            {completedTasks.map((task) => (
              <li
                key={task.id}
                className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)]/60 px-4 py-3 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => toggleStudyTask(task.id)}
                    aria-label={`Mark ${task.title} incomplete`}
                    className="text-[var(--success)]"
                  >
                    <CheckCircle2 className="h-5 w-5" />
                  </button>
                  <span className="truncate text-[13.5px] text-[var(--body)] line-through">
                    {task.title}
                  </span>
                </div>
                <span className="text-[12px] text-[var(--muted)] shrink-0">
                  {task.estimatedMinutes} min
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
