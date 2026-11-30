import { act, cleanup, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { CourseFlowProvider } from "@/store/CourseFlowContext";
import { useCourseFlow } from "@/store/useCourseFlow";
import { StudyPlanPage } from "@/pages/StudyPlanPage";
import { getStudyWorkload, proposeDeadlineSchedule, suggestStudySchedule, validStudyDate } from "@/utils/studyPlan";

const task = (id, overrides = {}) => ({ id, courseId: "cs201", title: id, estimatedMinutes: 20, scheduledDate: "2026-11-30", dueDate: "2026-12-02", status: "pending", locked: false, sourceFactId: "deadline", ...overrides });
beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe("Study planning audit", () => {
  it("reserves other course and locked capacity and schedules before deadlines", () => {
    const tasks = [task("locked", { locked: true, estimatedMinutes: 25 }), task("other", { courseId: "cs202", scheduledDate: "2026-12-01", estimatedMinutes: 45 }), task("one"), task("two"), task("done", { status: "completed" })];
    const before = JSON.stringify(tasks);
    const suggestions = suggestStudySchedule(tasks, "cs201", { dailyMinutes: 45, preferredDays: ["Mon", "Tue", "Wed"] }, "2026-11-30");
    expect(suggestions.map(s => [s.taskId, s.scheduledDate])).toEqual([["one", "2026-11-30"], ["two", "2026-12-02"]]);
    expect(JSON.stringify(tasks)).toBe(before);
  });

  it("reports impossible workloads and unavailable days without making fake dates", () => {
    const suggestions = suggestStudySchedule([task("big", { estimatedMinutes: 90 }), task("past", { dueDate: "2026-11-29" })], "cs201", { dailyMinutes: 45, preferredDays: ["Mon"] }, "2026-11-30");
    expect(suggestions.every(s => s.scheduledDate === null)).toBe(true);
    expect(suggestions.find(s => s.taskId === "past").reason).toMatch(/passed/);
    expect(suggestStudySchedule([task("none")], "cs201", { dailyMinutes: 45, preferredDays: [] }, "2026-11-30")[0].scheduledDate).toBeNull();
  });

  it("calculates actual workload and rest-day overflow excluding completed blocks", () => {
    const days = getStudyWorkload([task("a"), task("b", { estimatedMinutes: 40 }), task("done", { status: "completed" })], "2026-11-30", 45, ["Tue"]);
    expect(days[0]).toMatchObject({ day: "Mon", minutes: 60, capacity: 0, excess: 60 });
    expect(days[1]).toMatchObject({ minutes: 0, capacity: 45, excess: 0 });
  });

  it("proposes deadline moves without silently changing dates or completed history", () => {
    const tasks = [task("a"), task("locked", { locked: true }), task("done", { status: "completed" }), task("unrelated", { sourceFactId: "other" })];
    const changed = proposeDeadlineSchedule(tasks, "deadline", "2026-12-05", "2026-12-02");
    expect(changed[0]).toMatchObject({ dueDate: "2026-12-05", scheduledDate: "2026-11-30", pendingSchedule: { scheduledDate: "2026-12-03" } });
    expect(changed[1].scheduledDate).toBe("2026-11-30");
    expect(changed[2]).toBe(tasks[2]);
    expect(changed[3]).toBe(tasks[3]);
    expect(validStudyDate("2026-02-31")).toBe(false);
  });

  it("persists professor deadline proposals and student acceptance across refresh", () => {
    const hook = renderHook(() => useCourseFlow(), { wrapper: CourseFlowProvider });
    const before = hook.result.current.state.studyPlanTasks.find(t => t.id === "task-seed-1");
    act(() => hook.result.current.publishFactCorrection({ factId: "fact-lab7-deadline", newValue: "2026-12-03", note: "Extension", reason: "More time", announcementTitle: "New deadline", announcementMessage: "Please review your plan." }));
    const draft = hook.result.current.state.studyPlanTasks.find(t => t.id === before.id);
    expect(draft.scheduledDate).toBe(before.scheduledDate);
    expect(draft.pendingSchedule.scheduledDate).toBe("2026-12-01");
    hook.unmount();
    const restored = renderHook(() => useCourseFlow(), { wrapper: CourseFlowProvider });
    expect(restored.result.current.state.studyPlanTasks.find(t => t.id === before.id).pendingSchedule).toBeTruthy();
    act(() => restored.result.current.applyStudySchedule([{ taskId: before.id, scheduledDate: "2026-12-01" }]));
    expect(restored.result.current.state.studyPlanTasks.find(t => t.id === before.id)).toMatchObject({ scheduledDate: "2026-12-01", pendingSchedule: null });
    expect(JSON.parse(localStorage.getItem("scholera_courseflow_v1")).studyPlanTasks.find(t => t.id === before.id).scheduledDate).toBe("2026-12-01");
  });

  it("rejects manual and bulk changes to locked and completed tasks", () => {
    const hook = renderHook(() => useCourseFlow(), { wrapper: CourseFlowProvider });
    act(() => hook.result.current.toggleStudyTaskLock("task-seed-1"));
    const before = hook.result.current.state.studyPlanTasks;
    act(() => hook.result.current.moveStudyTask("task-seed-1", "2026-12-05"));
    act(() => hook.result.current.applyStudySchedule([{ taskId: "task-seed-1", scheduledDate: "2026-12-05" }, { taskId: "task-seed-4", scheduledDate: "2026-12-05" }]));
    expect(hook.result.current.state.studyPlanTasks).toEqual(before);
    act(() => hook.result.current.moveStudyTask("task-seed-2", "2026-02-31"));
    expect(hook.result.current.state.studyPlanTasks).toEqual(before);
  });

  it("offers real scheduling previews and accessible drag handles and manual date controls", () => {
    render(<MemoryRouter><CourseFlowProvider><StudyPlanPage /></CourseFlowProvider></MemoryRouter>);
    expect(screen.getByRole("region", { name: "Weekly workload" })).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /^Drag / })).toHaveLength(3);
    fireEvent.click(screen.getByRole("button", { name: "20m" }));
    expect(screen.getByRole("button", { name: "20m" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText(/Suggestions reserve capacity/)).toBeInTheDocument();
    const field = screen.getByLabelText("Scheduled date for Complete Lab 7: Tree Traversal & AVL Balancing");
    fireEvent.change(field, { target: { value: "2026-12-01" } });
    expect(JSON.parse(localStorage.getItem("scholera_courseflow_v1")).studyPlanTasks.find(t => t.id === "task-seed-2").scheduledDate).toBe("2026-12-01");
  });
});
