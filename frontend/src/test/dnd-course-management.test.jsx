import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, renderHook, act, screen, within } from "@testing-library/react";
import { App } from "@/App";
import { CourseFlowProvider } from "@/store/CourseFlowContext";
import { useCourseFlow } from "@/store/useCourseFlow";

beforeEach(() => {
  localStorage.clear();
  window.history.pushState({}, "", "/modules");
});

afterEach(() => {
  cleanup();
});

const wrapper = ({ children }) => <CourseFlowProvider>{children}</CourseFlowProvider>;

describe("Drag-and-drop & Course Organization Management", () => {
  it("reorders first module to last and last to first, persists in localStorage, and supports undo", () => {
    const { result } = renderHook(() => useCourseFlow(), { wrapper });

    const initialMods = result.current.state.modules
      .filter((m) => m.courseId === "cs201")
      .sort((a, b) => a.number - b.number);
    const firstId = initialMods[0].id;
    const lastId = initialMods[initialMods.length - 1].id;

    // Move first module to last
    let res;
    act(() => {
      const nextIds = [...initialMods.slice(1).map((m) => m.id), firstId];
      res = result.current.reorderModules("cs201", nextIds);
    });
    expect(res.ok).toBe(true);

    const afterFirstToLast = result.current.state.modules
      .filter((m) => m.courseId === "cs201")
      .sort((a, b) => a.number - b.number);
    expect(afterFirstToLast[afterFirstToLast.length - 1].id).toBe(firstId);
    expect(afterFirstToLast[afterFirstToLast.length - 1].number).toBe(initialMods.length);

    // Verify localStorage persistence
    const saved = JSON.parse(localStorage.getItem("scholera_courseflow_v1"));
    const savedFirstMod = saved.modules.find((m) => m.id === firstId);
    expect(savedFirstMod.number).toBe(initialMods.length);

    // Undo restores original order
    act(() => {
      result.current.restoreModulesOrder("cs201", res.previousOrder);
    });
    const restored = result.current.state.modules
      .filter((m) => m.courseId === "cs201")
      .sort((a, b) => a.number - b.number);
    expect(restored[0].id).toBe(firstId);
    expect(restored[restored.length - 1].id).toBe(lastId);
  });

  it("rearranges materials inside a module and moves materials between modules preserving completion", () => {
    const { result } = renderHook(() => useCourseFlow(), { wrapper });

    const w8Resources = result.current.state.resources
      .filter((r) => r.moduleId === "mod-cs201-08")
      .sort((a, b) => (a.order || 0) - (b.order || 0));
    const movedRes = w8Resources[0];

    // Mark movedRes complete first to verify student progress is preserved
    act(() => {
      result.current.toggleComplete(movedRes.id);
    });
    expect(result.current.state.completedResourceIds).toContain(movedRes.id);

    // Reorder inside Week 08
    let reorderRes;
    act(() => {
      const swapped = [w8Resources[1].id, w8Resources[0].id, ...w8Resources.slice(2).map((r) => r.id)];
      reorderRes = result.current.reorderModuleResources("mod-cs201-08", swapped);
    });
    expect(reorderRes.ok).toBe(true);

    const updatedW8 = result.current.state.resources
      .filter((r) => r.moduleId === "mod-cs201-08")
      .sort((a, b) => (a.order || 0) - (b.order || 0));
    expect(updatedW8[0].id).toBe(w8Resources[1].id);
    expect(updatedW8[1].id).toBe(w8Resources[0].id);

    // Move movedRes to Week 01
    let moveRes;
    act(() => {
      moveRes = result.current.moveResourceToModule(movedRes.id, "mod-cs201-01", 0);
    });
    expect(moveRes.ok).toBe(true);
    const movedAfter = result.current.state.resources.find((r) => r.id === movedRes.id);
    expect(movedAfter.moduleId).toBe("mod-cs201-01");
    expect(movedAfter.order).toBe(1);
    expect(result.current.state.completedResourceIds).toContain(movedRes.id);

    // Undo move restores to Week 08
    act(() => {
      result.current.restoreResourcesOrder(moveRes.previousResources);
    });
    expect(result.current.state.resources.find((r) => r.id === movedRes.id).moduleId).toBe("mod-cs201-08");
  });

  it("exposes drag handles & Move to module in Professor view, supports Undo toast, and hides editing in Student view", () => {
    render(<App />);

    // Student view must NOT show drag handles or professor helper text
    expect(screen.queryByText("Drag modules to rearrange their order.")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Drag to reorder/i })).not.toBeInTheDocument();

    // Switch to Professor view
    fireEvent.click(screen.getAllByRole("button", { name: "Professor" })[0]);
    expect(screen.getByText("Drag modules to rearrange their order.")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /Drag to reorder/i }).length).toBeGreaterThanOrEqual(15);

    // Switch Week 08 to Learning order -> resource drag handles appear
    const w8Region = screen.getByRole("region", { name: /08 AVL Trees/i });
    fireEvent.click(within(w8Region).getByRole("button", { name: "Learning order" }));
    const resHandle = within(w8Region).getAllByRole("button", { name: /Drag to reorder or move/i })[0];
    expect(resHandle).toBeInTheDocument();

    // Open More actions -> Move to module -> move first resource to Introduction to DSA
    const moreBtn = within(w8Region).getAllByRole("button", { name: /More actions for/i })[0];
    fireEvent.click(moreBtn);
    fireEvent.click(screen.getByRole("menuitem", { name: "Move to module" }));
    const moveDialog = screen.getByRole("dialog", { name: "Move to module" });
    fireEvent.click(within(moveDialog).getByRole("button", { name: /Introduction to DSA/i }));

    // Toast with Undo appears
    const toast = screen.getByText(/Moved to Introduction to DSA/i).closest('[role="status"]');
    expect(toast).toBeInTheDocument();
    fireEvent.click(within(toast).getByRole("button", { name: "Undo" }));

    // Switch back to Student -> drag handles hidden
    fireEvent.click(screen.getAllByRole("button", { name: "Student" })[0]);
    expect(screen.queryByRole("button", { name: /Drag to reorder/i })).not.toBeInTheDocument();
  });
});
