import { act, cleanup, render, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CourseFlowProvider } from "@/store/CourseFlowContext";
import { useCourseFlow } from "@/store/useCourseFlow";
import { createSeededResourceBlob } from "@/utils/samplePdf";

const key = "scholera_courseflow_v1";
const correction = { factId: "fact-lab7-deadline", newValue: "2026-12-03", note: "Page 2: use the new deadline.", reason: "Extension", announcementTitle: "Lab 7 correction", announcementMessage: "Deadline extended.", operationId: "isolated-test-correction" };
beforeEach(() => localStorage.clear());
afterEach(() => { vi.restoreAllMocks(); cleanup(); });

describe("Durable publication and data preservation", () => {
  it("fails atomically on storage error, retries once, and deduplicates after remount", async () => {
    const hook = renderHook(() => useCourseFlow(), { wrapper: CourseFlowProvider });
    const before = hook.result.current.state;
    const originalPdf = await createSeededResourceBlob(before.resources.find(r => r.id === "res-lab-7")).text();
    const write = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new DOMException("Full", "QuotaExceededError"); });
    expect(() => act(() => hook.result.current.publishFactCorrection(correction))).toThrow(/Unable to save/);
    expect(hook.result.current.state).toBe(before);
    expect(JSON.parse(localStorage.getItem(key)).factChanges).toHaveLength(0);
    write.mockRestore();
    act(() => hook.result.current.publishFactCorrection(correction));
    const next = hook.result.current.state;
    expect(next.factChanges).toHaveLength(1);
    expect(next.announcements).toHaveLength(before.announcements.length + 1);
    expect(next.facts.find(f => f.id === "fact-prep-week14")).toEqual(before.facts.find(f => f.id === "fact-prep-week14"));
    for (const ann of before.announcements) expect(next.announcements.find(a => a.id === ann.id)).toEqual(ann);
    expect(await createSeededResourceBlob(next.resources.find(r => r.id === "res-lab-7")).text()).toBe(originalPdf);
    hook.unmount();
    const restored = renderHook(() => useCourseFlow(), { wrapper: CourseFlowProvider });
    let result;
    act(() => { result = restored.result.current.publishFactCorrection(correction); });
    expect(result.duplicate).toBe(true);
    expect(restored.result.current.state.factChanges).toHaveLength(1);
    const ann = restored.result.current.state.announcements[0];
    expect(restored.result.current.getLinkedFactsForEntity("announcement", ann.id)[0].fact.value).toBe("2026-12-03");
  });

  it("does not overwrite unreadable existing data", () => {
    localStorage.setItem(key, "{invalid-existing-data");
    render(<CourseFlowProvider><span>Recovery</span></CourseFlowProvider>);
    expect(localStorage.getItem(key)).toBe("{invalid-existing-data");
  });

  it("rejects invalid correction dates without changing any records", () => {
    const hook = renderHook(() => useCourseFlow(), { wrapper: CourseFlowProvider });
    const before = hook.result.current.state;
    expect(() => act(() => hook.result.current.publishFactCorrection({ ...correction, newValue: "2026-02-31" }))).toThrow();
    expect(hook.result.current.state).toBe(before);
  });
});
