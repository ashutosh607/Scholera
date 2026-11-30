import { useDroppable } from "@dnd-kit/core";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import { useMotionReduced } from "@/components/motion/preferences";
import { HorizontalProgressBar } from "@/components/common/HorizontalProgressBar";
import { AnimatedNumber } from "@/components/motion/MotionSystem";
import { cn } from "@/lib/utils";

export function StudyDay({ day, selected, onSelect, chartMax }) {
  const { setNodeRef, isOver } = useDroppable({ id: `study-day-${day.date}`, data: { date: day.date } });
  return <button ref={setNodeRef} type="button" onClick={onSelect} aria-pressed={selected}
    aria-label={`${day.day} ${day.date}: ${day.minutes} minutes, ${day.capacity} available`}
    className={cn("min-w-0 rounded-xl border p-3 text-left transition-colors", isOver || selected ? "border-[var(--accent)] bg-[var(--soft-blue)]" : "border-[var(--border)] bg-[var(--surface)]")}>
    <span className="block text-xs text-[var(--muted)]">{day.day} {Number(day.date.slice(-2))}</span>
    <span className="my-2 block text-lg font-semibold tabular-nums text-[var(--ink)]"><AnimatedNumber value={day.minutes} /> <span className="text-xs font-normal">min</span></span>
    <HorizontalProgressBar value={day.minutes} max={chartMax} color={day.excess ? "var(--correction)" : "var(--accent)"} label={`${day.date} workload`} />
    <span className={cn("mt-2 block text-[11px]", day.excess ? "text-[var(--correction)]" : "text-[var(--muted)]")}>
      {day.excess ? `${day.excess}m over budget` : day.capacity ? `${day.capacity}m available` : "Rest day"}
    </span>
  </button>;
}

export function SortableStudyTask({ task, children }) {
  const reduced = useMotionReduced();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: task.id, disabled: task.locked, data: { type: "study-task" } });
  return <li ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition: reduced ? undefined : transition, opacity: isDragging ? .3 : 1 }}
    className="min-w-0 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-4">
    <div className="flex items-start gap-2">
      <button type="button" {...attributes} {...listeners} disabled={task.locked} aria-label={`Drag ${task.title}`}
        className="mt-0.5 flex h-9 w-7 shrink-0 touch-none items-center justify-center rounded text-[var(--muted)] hover:bg-[var(--surface-muted)] focus-visible:outline-2 focus-visible:outline-[var(--accent)] disabled:opacity-25">
        <GripVertical className="h-4 w-4" aria-hidden="true" />
      </button>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  </li>;
}
