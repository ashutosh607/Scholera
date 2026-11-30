const DAY_MS = 86400000;
export const STUDY_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function studyToday() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

export function validStudyDate(value) {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(`${value}T12:00:00Z`)) && new Date(`${value}T12:00:00Z`).toISOString().slice(0, 10) === value;
}

export function shiftStudyDate(value, days) {
  return new Date(Date.parse(`${value}T12:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

export function studyMinutes(task) {
  return Math.max(0, Number(task.estimatedMinutes) || 0);
}

export function getStudyWorkload(tasks, startDate, dailyMinutes, preferredDays = STUDY_DAYS) {
  return Array.from({ length: 7 }, (_, index) => {
    const date = shiftStudyDate(startDate, index);
    const day = STUDY_DAYS[new Date(`${date}T12:00:00Z`).getUTCDay()];
    const minutes = tasks.filter(t => t.status === "pending" && t.scheduledDate === date).reduce((sum, t) => sum + studyMinutes(t), 0);
    const capacity = preferredDays.includes(day) ? dailyMinutes : 0;
    return { date, day, minutes, capacity, excess: Math.max(0, minutes - capacity) };
  });
}

// Draft only: the student accepts these dates explicitly. Other courses and locked
// tasks reserve their actual capacity; impossible work remains visible as a conflict.
export function suggestStudySchedule(tasks, courseId, preferences, today = studyToday()) {
  const budget = Math.max(5, Number(preferences.dailyMinutes) || 45);
  const days = preferences.preferredDays || STUDY_DAYS;
  const occupied = new Map();
  const movable = tasks.filter(t => t.courseId === courseId && t.status === "pending" && !t.locked);
  const ids = new Set(movable.map(t => t.id));
  for (const task of tasks) {
    if (task.status === "pending" && !ids.has(task.id)) occupied.set(task.scheduledDate, (occupied.get(task.scheduledDate) || 0) + studyMinutes(task));
  }
  return [...movable].sort((a, b) => (a.dueDate || "9999").localeCompare(b.dueDate || "9999")).map(task => {
    const deadline = validStudyDate(task.dueDate) ? task.dueDate : shiftStudyDate(today, 13);
    let selected = null;
    for (let date = today, count = 0; date <= deadline && count < 366; date = shiftStudyDate(date, 1), count++) {
      const day = STUDY_DAYS[new Date(`${date}T12:00:00Z`).getUTCDay()];
      if (days.includes(day) && (occupied.get(date) || 0) + studyMinutes(task) <= budget) {
        selected = date;
        occupied.set(date, (occupied.get(date) || 0) + studyMinutes(task));
        break;
      }
    }
    return { taskId: task.id, scheduledDate: selected, previousDate: task.scheduledDate,
      reason: selected ? `Fits your ${budget} minute daily budget before ${deadline}.` : deadline < today ? "Deadline has passed. Choose a new date or discuss the deadline with your instructor." : "No available day fits this block before its deadline. Increase availability or split the study block." };
  });
}

export function proposeDeadlineSchedule(tasks, factId, newDueDate, oldDueDate) {
  if (!validStudyDate(newDueDate)) return tasks;
  const delta = validStudyDate(oldDueDate) ? Math.round((Date.parse(newDueDate) - Date.parse(oldDueDate)) / DAY_MS) : 0;
  return tasks.map(task => {
    if (task.sourceFactId !== factId || task.status === "completed") return task;
    const baseDate = task.pendingSchedule?.scheduledDate || task.scheduledDate;
    const shifted = validStudyDate(baseDate) ? shiftStudyDate(baseDate, delta) : newDueDate;
    return { ...task, dueDate: newDueDate,
      pendingSchedule: { previousDueDate: task.pendingSchedule?.previousDueDate || oldDueDate,
        scheduledDate: task.locked ? task.scheduledDate : shifted > newDueDate ? newDueDate : shifted,
        reason: `Deadline changed from ${oldDueDate} to ${newDueDate}.` } };
  });
}
