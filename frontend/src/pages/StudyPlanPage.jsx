import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { DndContext, DragOverlay, PointerSensor, KeyboardSensor, useSensor, useSensors, closestCenter, pointerWithin } from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { ArrowDown, ArrowUp, ArrowRight, CalendarClock, CheckCircle2, ChevronLeft, ChevronRight, Circle, Lock, Plus, SlidersHorizontal, Unlock } from "lucide-react";
import { motion } from "motion/react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/common/EmptyState";
import { AnimatedAccordion, AnimatedNumber } from "@/components/motion/MotionSystem";
import { useMotionReduced } from "@/components/motion/preferences";
import { timing, easing } from "@/components/motion/tokens";
import { StudyDay, SortableStudyTask } from "@/components/learning/StudyBoard";
import { getStudyWorkload, shiftStudyDate, STUDY_DAYS, studyMinutes, studyToday, suggestStudySchedule } from "@/utils/studyPlan";
import { useCourseFlow } from "@/store/useCourseFlow";
import { cn } from "@/lib/utils";

const DAILY_BUDGETS = [20, 45, 60, 90];
const DEFAULT_PREFERENCES = { dailyMinutes: 45, preferredDays: STUDY_DAYS };
const inputClass = "min-w-0 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[13px] text-[var(--ink)]";

export function StudyPlanPage() {
  const { state } = useCourseFlow();
  return <StudyPlanWorkspace key={`${state.activeCourseId}:${state.role}`} />;
}

function StudyPlanWorkspace() {
  const { state, activeCourse, updateStudyPreferences, toggleStudyTask, toggleStudyTaskLock, moveStudyTask,
    reorderStudyTasks, addStudyTask, applyStudySchedule, dismissStudyProposal } = useCourseFlow();
  const navigate = useNavigate();
  const reduced = useMotionReduced();
  const [newTitle, setNewTitle] = useState("");
  const [newMinutes, setNewMinutes] = useState(20);
  const [newDate, setNewDate] = useState(studyToday);
  const [weekStart, setWeekStart] = useState(studyToday);
  const [selectedDate, setSelectedDate] = useState(null);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [dragId, setDragId] = useState(null);
  const courseId = state.activeCourseId;
  const prefs = state.studyPreferences || DEFAULT_PREFERENCES;
  const tasks = useMemo(() => (state.studyPlanTasks || []).filter(t => t.courseId === courseId), [state.studyPlanTasks, courseId]);
  const pendingTasks = tasks.filter(t => t.status === "pending");
  const visibleTasks = pendingTasks.filter(t => !selectedDate || t.scheduledDate === selectedDate);
  const completedTasks = tasks.filter(t => t.status === "completed");
  const proposals = pendingTasks.filter(t => t.pendingSchedule);
  const workload = getStudyWorkload(tasks, weekStart, prefs.dailyMinutes, prefs.preferredDays);
  const suggestions = useMemo(() => suggestStudySchedule(state.studyPlanTasks || [], courseId, prefs), [state.studyPlanTasks, courseId, prefs]);
  const totalMinutes = pendingTasks.reduce((sum, t) => sum + studyMinutes(t), 0);
  const lateTasks = pendingTasks.filter(t => t.scheduledDate > t.dueDate || t.dueDate < studyToday());
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const dragTask = pendingTasks.find(t => t.id === dragId);
  const changePreferences = next => { updateStudyPreferences(next); setShowSuggestions(true); };
  const handleAddTask = e => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    addStudyTask({ courseId, title: newTitle.trim(), estimatedMinutes: Number(newMinutes), scheduledDate: newDate, dueDate: newDate, type: "practice" });
    setNewTitle(""); setSelectedDate(null);
  };
  const onDragEnd = ({ active, over }) => {
    setDragId(null);
    if (!over || active.id === over.id) return;
    if (over.data.current?.date) moveStudyTask(active.id, over.data.current.date);
    else reorderStudyTasks(active.id, over.id);
  };

  if (state.role === "professor") return <div className="space-y-4"><h1 className="text-2xl font-bold text-[var(--ink)]">Student Study Plan</h1><p className="text-sm text-[var(--muted)]">Switch to Student mode to customize a study plan.</p><Button variant="accent" onClick={() => navigate("/learning-insights")}>Open Learning Insights</Button></div>;

  return <div className="space-y-6" data-lenis-prevent>
    <header className="space-y-1"><p className="text-xs text-[var(--muted)]">{activeCourse?.code} · {activeCourse?.title}</p><h1 className="text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-[28px]">Study Plan</h1><p className="text-sm text-[var(--body)]">Make room for learning. Review suggested changes before they move your study blocks.</p></header>
    <section data-motion-summary="" className="rounded-[var(--radius-feature)] border border-[var(--border)] bg-[var(--surface)] p-4 space-y-4" aria-label="Study availability">
      <div className="flex flex-wrap items-center gap-2"><span className="mr-2 text-sm font-semibold text-[var(--ink)]">Daily budget</span>{DAILY_BUDGETS.map(mins => <button key={mins} type="button" aria-pressed={prefs.dailyMinutes === mins} onClick={() => changePreferences({ dailyMinutes: mins })} className={cn("rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors", prefs.dailyMinutes === mins ? "border-[var(--accent)] bg-[var(--soft-blue)] text-[var(--accent)]" : "border-[var(--border)] text-[var(--body)]")}>{mins}m</button>)}</div>
      <div className="flex flex-wrap items-center gap-2"><span className="mr-2 text-xs text-[var(--muted)]">Study days</span>{STUDY_DAYS.map(day => <button key={day} type="button" aria-pressed={(prefs.preferredDays || STUDY_DAYS).includes(day)} onClick={() => changePreferences({ preferredDays: (prefs.preferredDays || STUDY_DAYS).includes(day) ? (prefs.preferredDays || STUDY_DAYS).filter(d => d !== day) : [...(prefs.preferredDays || STUDY_DAYS), day] })} className={cn("rounded-lg border px-2.5 py-1.5 text-xs transition-colors", (prefs.preferredDays || STUDY_DAYS).includes(day) ? "border-[var(--accent)] bg-[var(--soft-blue)] text-[var(--accent)]" : "border-[var(--border)] text-[var(--muted)]")}>{day}</button>)}</div>
      <Button variant="outline" size="sm" onClick={() => setShowSuggestions(!showSuggestions)} aria-expanded={showSuggestions}><SlidersHorizontal className="h-4 w-4" />Review a balanced schedule</Button>
      <AnimatedAccordion open={showSuggestions}><div className="space-y-3 border-t border-[var(--border)] pt-4"><p className="text-xs text-[var(--muted)]">Suggestions reserve capacity for locked blocks and your other courses. Completed work stays in place.</p>
        {suggestions.length === 0 ? <p className="text-sm text-[var(--body)]">No unlocked pending blocks to reschedule.</p> : <ul className="space-y-2">{suggestions.map(s => <li key={s.taskId} className="text-xs text-[var(--body)]"><strong>{tasks.find(t => t.id === s.taskId)?.title}</strong><span className="block mt-1">{s.scheduledDate ? `${s.previousDate} → ${s.scheduledDate}` : "Scheduling conflict"} · {s.reason}</span></li>)}</ul>}
        <Button variant="accent" size="sm" disabled={!suggestions.some(s => s.scheduledDate)} onClick={() => { applyStudySchedule(suggestions); setShowSuggestions(false); setSelectedDate(null); }}>Apply suggested dates</Button>
      </div></AnimatedAccordion>
    </section>
    {proposals.length > 0 && <section className="rounded-xl border border-[var(--correction-border)] bg-[var(--correction-bg)] p-4 space-y-3" aria-label="Deadline changes"><h2 className="font-semibold text-[var(--ink)]">Review deadline changes</h2>{proposals.map(task => <div key={task.id} className="space-y-2 text-sm"><p className="font-medium">{task.title}</p><p className="text-xs text-[var(--body)]">{task.pendingSchedule.reason} {task.locked ? "Your locked date is preserved." : `Suggested study date: ${task.scheduledDate} → ${task.pendingSchedule.scheduledDate}.`}</p><div className="flex flex-wrap gap-2">{!task.locked && <Button size="sm" variant="accent" onClick={() => applyStudySchedule([{ taskId: task.id, scheduledDate: task.pendingSchedule.scheduledDate }])}>Accept new date</Button>}<Button size="sm" variant="outline" onClick={() => dismissStudyProposal(task.id)}>Keep my date</Button></div></div>)}</section>}
    <DndContext sensors={sensors} collisionDetection={args => { const hits = pointerWithin(args); return hits.length ? hits : closestCenter(args); }} onDragStart={({ active }) => setDragId(active.id)} onDragEnd={onDragEnd} onDragCancel={() => setDragId(null)}>
      <section className="space-y-3" aria-label="Weekly workload">
        <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="flex items-center gap-2 font-semibold text-[var(--ink)]"><CalendarClock className="h-4 w-4 text-[var(--accent)]" />Weekly workload</h2><div className="flex items-center gap-2"><Button size="icon" variant="ghost" aria-label="Previous week" onClick={() => setWeekStart(shiftStudyDate(weekStart, -7))}><ChevronLeft className="h-4 w-4" /></Button><span className="text-xs text-[var(--muted)]">{weekStart} – {shiftStudyDate(weekStart, 6)}</span><Button size="icon" variant="ghost" aria-label="Next week" onClick={() => setWeekStart(shiftStudyDate(weekStart, 7))}><ChevronRight className="h-4 w-4" /></Button></div></div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-7">{workload.map(day => <StudyDay key={day.date} day={day} chartMax={Math.max(prefs.dailyMinutes, ...workload.map(d => d.minutes), 1)} selected={selectedDate === day.date} onSelect={() => setSelectedDate(selectedDate === day.date ? null : day.date)} />)}</div>
        <p className="text-xs text-[var(--muted)]">Drag an unlocked block onto a day, or use its date field. Drag handles support Space and arrow keys to reorder.</p>
        {workload.some(day => day.excess) && <p role="status" className="text-xs text-[var(--correction)]">Some days exceed your availability. Review a balanced schedule or adjust your budget.</p>}
        {lateTasks.length > 0 && <p role="status" className="text-xs text-[var(--correction)]">{lateTasks.length} block{lateTasks.length === 1 ? " has" : "s have"} a passed deadline or a study date after the deadline. Review the affected dates.</p>}
      </section>
      <form onSubmit={handleAddTask} className="mt-6 grid grid-cols-1 gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:grid-cols-2 xl:grid-cols-[1fr_auto_auto_auto] xl:items-end">
        <label className="min-w-0 text-xs font-medium text-[var(--muted)]">Add study block<input required value={newTitle} onChange={e => setNewTitle(e.target.value)} placeholder="What will you work on?" className={`${inputClass} mt-1 block w-full`} /></label>
        <label className="min-w-0 text-xs font-medium text-[var(--muted)]">Target day<input required type="date" value={newDate} onChange={e => setNewDate(e.target.value)} className={`${inputClass} mt-1 block w-full`} /></label>
        <label className="text-xs font-medium text-[var(--muted)]">Minutes<input required type="number" min={5} max={180} value={newMinutes} onChange={e => setNewMinutes(e.target.value)} className={`${inputClass} mt-1 block w-full xl:w-24`} /></label>
        <Button type="submit" variant="accent"><Plus className="h-4 w-4" />Add</Button>
      </form>
      <section className="mt-6 space-y-3"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold text-[var(--ink)]">Upcoming Agenda (<AnimatedNumber value={pendingTasks.length} />)</h2><span className="text-xs text-[var(--muted)]"><AnimatedNumber value={totalMinutes} /> min total · {prefs.dailyMinutes} min/day target</span></div>
        {selectedDate && <Button size="sm" variant="outline" onClick={() => setSelectedDate(null)}>Showing {selectedDate} · Show all dates</Button>}
        {visibleTasks.length === 0 ? <EmptyState icon={CheckCircle2} title={selectedDate ? "No blocks on this day" : "No pending study tasks"} description="Add a study block or choose another day." /> : <SortableContext items={visibleTasks.map(t => t.id)} strategy={verticalListSortingStrategy}><ul className="space-y-2.5">{visibleTasks.map((task, idx) => <SortableStudyTask key={task.id} task={task}>
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between"><div className="flex min-w-0 items-start gap-2"><button type="button" onClick={() => toggleStudyTask(task.id)} aria-label={`Mark ${task.title} complete`} className="mt-1 shrink-0 text-[var(--muted)] hover:text-[var(--success)]"><Circle className="h-5 w-5" /></button><div className="min-w-0 space-y-1"><p className="break-words text-sm font-semibold text-[var(--ink)]">{task.title}</p><p className="text-xs text-[var(--muted)]">{task.estimatedMinutes} min · Start by: {task.scheduledDate} · Due: {task.dueDate}{task.locked ? " · Locked" : ""}</p>{task.freshnessAdjustedReason && <p className="text-xs text-[var(--success)]">{task.freshnessAdjustedReason}</p>}{(task.scheduledDate > task.dueDate || task.dueDate < studyToday()) && <p className="text-xs text-[var(--correction)]">Review this deadline and study date.</p>}</div></div>
          <div className="flex shrink-0 flex-wrap items-center gap-1"><input type="date" aria-label={`Scheduled date for ${task.title}`} value={task.scheduledDate} disabled={task.locked} onChange={e => moveStudyTask(task.id, e.target.value)} className={`${inputClass} max-w-full disabled:opacity-50`} /><Button variant="ghost" size="icon" aria-label={task.locked ? `Unlock ${task.title}` : `Lock ${task.title}`} onClick={() => toggleStudyTaskLock(task.id)}>{task.locked ? <Lock className="h-4 w-4" /> : <Unlock className="h-4 w-4" />}</Button><Button variant="ghost" size="icon" disabled={task.locked || idx === 0 || visibleTasks[idx - 1]?.locked} aria-label={`Move ${task.title} up`} onClick={() => reorderStudyTasks(task.id, visibleTasks[idx - 1].id)}><ArrowUp className="h-4 w-4" /></Button><Button variant="ghost" size="icon" disabled={task.locked || idx === visibleTasks.length - 1 || visibleTasks[idx + 1]?.locked} aria-label={`Move ${task.title} down`} onClick={() => reorderStudyTasks(task.id, visibleTasks[idx + 1].id)}><ArrowDown className="h-4 w-4" /></Button></div></div>
          {task.resourceId && <Button variant="ghost" size="sm" className="mt-2" onClick={() => navigate(`/modules?resource=${encodeURIComponent(task.resourceId)}`)}>Open resource<ArrowRight className="h-3 w-3" /></Button>}
          {task.assessmentId && <Button variant="ghost" size="sm" className="mt-2" onClick={() => navigate(`/assessments`)}>Open assessment<ArrowRight className="h-3 w-3" /></Button>}
        </SortableStudyTask>)}</ul></SortableContext>}
      </section>
      <DragOverlay dropAnimation={reduced ? null : { duration: timing.content * 1000, easing: "ease-out" }}>{dragTask ? <div className="max-w-sm rounded-xl border border-[var(--accent)] bg-[var(--surface)] p-4 text-sm font-semibold shadow-lg">{dragTask.title}<p className="mt-1 text-xs font-normal text-[var(--muted)]">{dragTask.estimatedMinutes} minutes</p></div> : null}</DragOverlay>
    </DndContext>
    {completedTasks.length > 0 && <section className="space-y-2.5"><h2 className="text-sm font-semibold text-[var(--muted)]">Completed (<AnimatedNumber value={completedTasks.length} />)</h2><ul className="space-y-2">{completedTasks.map(task => <motion.li key={task.id} initial={false} layout={reduced ? false : "position"} transition={{ duration: reduced ? 0 : timing.content, ease: easing.standard }} className="flex items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-4 py-3"><button type="button" onClick={() => toggleStudyTask(task.id)} aria-label={`Mark ${task.title} incomplete`} className="shrink-0 text-[var(--success)]"><CheckCircle2 className="h-5 w-5" /></button><span className="min-w-0 flex-1 break-words text-sm text-[var(--body)] line-through">{task.title}</span><span className="shrink-0 text-xs text-[var(--muted)]">{task.estimatedMinutes} min</span></motion.li>)}</ul></section>}
  </div>;
}
