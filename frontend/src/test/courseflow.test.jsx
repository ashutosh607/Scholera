import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, cleanup, within } from "@testing-library/react";
import { createInitialSeedState } from "@/data/seed";
import { createSeededResourceBlob } from "@/utils/samplePdf";
import { formatFactDate, formatShortDate } from "@/utils/format";
import { searchCourseResources, groupResourcesByType } from "@/utils/search";
import App from "@/App";

beforeEach(() => {
  localStorage.clear();
  cleanup();
});

describe("Seed & Data Architecture (Phase 1)", () => {
  it("seeds CS201 with 15 modules, 120 published materials, 2 drafts, and CS305 empty", () => {
    const seed = createInitialSeedState();
    const cs201Mods = seed.modules.filter((m) => m.courseId === "cs201");
    const cs201PubRes = seed.resources.filter(
      (r) => r.courseId === "cs201" && r.status === "published"
    );
    const cs201DraftRes = seed.resources.filter(
      (r) => r.courseId === "cs201" && r.status === "draft"
    );
    const cs305Mods = seed.modules.filter((m) => m.courseId === "cs305");
    const cs305Res = seed.resources.filter((r) => r.courseId === "cs305");

    expect(cs201Mods).toHaveLength(15);
    expect(cs201PubRes).toHaveLength(120);
    expect(cs201DraftRes).toHaveLength(2);
    expect(cs305Mods).toHaveLength(0);
    expect(cs305Res).toHaveLength(0);
    expect(seed.prepPacks[0].id).toBe("pack-cs201-w14");
    expect(seed.facts.find((f) => f.id === "fact-lab7-deadline")?.value).toBe("2026-11-30");
    expect(seed.factChanges).toHaveLength(0);
  });

  it("generates a real 2-page Lab 7 PDF containing the original 30 Nov 2026 deadline", async () => {
    const seed = createInitialSeedState();
    const lab7 = seed.resources.find((r) => r.id === "res-lab-7");
    const blob = createSeededResourceBlob(lab7);
    const text = await blob.text();

    expect(blob.size).toBe(lab7.sizeBytes);
    expect(text.startsWith("%PDF-1.4")).toBe(true);
    expect(text).toContain("30 Nov 2026");
  });

  it("formats YYYY-MM-DD dates without timezone day shifts", () => {
    expect(formatFactDate("2026-11-30")).toBe("30 Nov 2026");
    expect(formatFactDate("2026-12-03")).toBe("3 Dec 2026");
    expect(formatShortDate("2026-11-30")).toBe("30 Nov");
    expect(formatShortDate("2026-12-03")).toBe("3 Dec");
  });
});

describe("Universal Course Search & Draft Isolation (Phase 2)", () => {
  it("matches all required test queries and keeps drafts hidden from students", () => {
    const seed = createInitialSeedState();
    const pubModIds = new Set(seed.modules.filter((m) => m.status === "published").map((m) => m.id));
    const studentResources = seed.resources.filter(
      (r) => r.courseId === "cs201" && r.status === "published" && pubModIds.has(r.moduleId)
    );
    const modMap = new Map(seed.modules.map((m) => [m.id, m]));
    const pubAnns = seed.announcements.filter((a) => a.status === "published");

    const runQuery = (q) =>
      searchCourseResources({
        resources: studentResources,
        query: q,
        moduleMap: modMap,
        publishedAnnouncements: pubAnns,
      }).map((x) => x.resource);

    expect(runQuery("Lab 7")[0].id).toBe("res-lab-7");
    expect(runQuery("Lecture_17.pdf")[0].id).toBe("res-avl-notes");
    expect(runQuery("rotations").some((r) => r.id === "res-avl-notes")).toBe(true);
    expect(runQuery("BFS")[0].moduleId).toBe("mod-cs201-13");
    expect(runQuery("Week 8")).toHaveLength(8);
    expect(runQuery("exam preparation").some((r) => r.moduleId === "mod-cs201-15")).toBe(true);
    expect(runQuery("Rubric").some((r) => r.status === "draft")).toBe(false);

    const grouped = groupResourcesByType(runQuery("Week 8"));
    expect(grouped.length).toBeGreaterThan(1);
  });
});

describe("End-to-End UI & Freshness Layer Workflows (Phases 2–5)", () => {
  it("supports student search, CS305 empty state, professor correction preview/cancel, atomic publish, and persistence", async () => {
    window.history.pushState({}, "", "/modules");
    const { unmount } = render(<App />);

    // 1. Student view: 15 modules, 120 materials, Week 14 Graph Algorithms prep pack
    expect(screen.getByText(/15 modules · 120 materials/i)).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Graph Algorithms" })
    ).toBeInTheDocument();
    expect(screen.getByText(/Shortest Paths & MST · 2 readings · 35 min/i)).toBeInTheDocument();

    // 2. Search for Lab 7 directly without navigating modules
    const searchInput = screen.getByLabelText("Search course materials");
    fireEvent.change(searchInput, { target: { value: "Lab 7" } });
    expect(screen.getByText("Lab 7 — Tree Traversal Handout")).toBeInTheDocument();
    expect(screen.getByText("Due 30 Nov")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Clear search" }));

    // 3. Switch to Professor view and open Freshness Layer Correction Editor on Lab 7
    const profButtons = screen.getAllByRole("button", { name: "Professor" });
    fireEvent.click(profButtons[0]);

    const correctBtns = screen.getAllByRole("button", { name: /Correct course info/i });
    fireEvent.click(correctBtns[0]);
    expect(screen.getByText("Correct course information")).toBeInTheDocument();
    expect(
      screen.getByText(/1 resource · 1 module row · 1 Prep Pack · 2 linked announcements/i)
    ).toBeInTheDocument();

    // 4. Preview as student inside dialog, then Cancel -> verify student views remain at 30 Nov
    const dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: /Preview as student/i }));
    expect(within(dialog).getByText("Professor's correction")).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));

    const studentButtons = screen.getAllByRole("button", { name: "Student" });
    fireEvent.click(studentButtons[0]);
    expect(screen.getByText("Due 30 Nov")).toBeInTheDocument();
    expect(screen.queryByText(/Previously: 30 Nov/i)).not.toBeInTheDocument();

    // 5. Switch back to Professor and publish correction (30 Nov -> 3 Dec)
    fireEvent.click(screen.getAllByRole("button", { name: "Professor" })[0]);
    fireEvent.click(screen.getAllByRole("button", { name: /Correct course info/i })[0]);

    const dateInput = screen.getByLabelText("New deadline date");
    fireEvent.change(dateInput, { target: { value: "2026-12-03" } });

    fireEvent.click(
      screen.getByRole("button", { name: /Publish correction and announcement/i })
    );

    await waitFor(() => {
      expect(
        screen.getByText(/Correction and companion announcement published/i)
      ).toBeInTheDocument();
    });

    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", { name: "View as student" })
    );

    // 6. Verify all linked Student surfaces reflect 3 Dec (previously 30 Nov)
    expect(screen.getByText(/Due 3 Dec/i)).toBeInTheDocument();
    expect(screen.getByText(/\(previously 30 Nov\)/i)).toBeInTheDocument();
    // Independent Week 14 prep deadline remains unaffected (29 Nov)
    expect(screen.getByText(/29 Nov/i)).toBeInTheDocument();

    // Open Lab 7 Resource Passport -> verify amber slip above Preview/Download & prior download warning
    const lab7Link = screen.getByRole("button", { name: "Lab 7 — Tree Traversal Handout" });
    fireEvent.click(lab7Link);
    expect(screen.getByText("Professor's correction")).toBeInTheDocument();
    expect(screen.getByText(/1 correction since your recorded download/i)).toBeInTheDocument();
    expect(screen.getByText(/The original PDF file remains unchanged/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close panel" }));

    // Navigate to Announcements -> verify new correction announcement + historical preservation
    fireEvent.click(screen.getByRole("link", { name: /Announcements/i }));
    expect(screen.getByText(/Lab 7.*deadline updated/i)).toBeInTheDocument();
    // Original prose on historical announcement remains intact
    expect(
      screen.getByText(/submit your implementation by 30 Nov 2026, 11:59 PM IST/i)
    ).toBeInTheDocument();
    expect(screen.getAllByText(/Current-value notice/i).length).toBeGreaterThanOrEqual(2);

    // 7. Simulate page refresh (unmount & re-render from localStorage) -> verify persistence
    unmount();
    window.history.pushState({}, "", "/modules");
    render(<App />);
    expect(screen.getByText(/Due 3 Dec/i)).toBeInTheDocument();
    expect(screen.getByText(/\(previously 30 Nov\)/i)).toBeInTheDocument();

    // Verify persisted state has exactly 1 factChange and independent fact-prep-week14 untouched
    const saved = JSON.parse(localStorage.getItem("scholera_courseflow_v1"));
    expect(saved.factChanges).toHaveLength(1);
    expect(saved.facts.find((f) => f.id === "fact-lab7-deadline").revision).toBe(2);
    expect(saved.facts.find((f) => f.id === "fact-prep-week14").value).toBe("2026-11-29");

    // 8. Switch course to CS305 -> verify empty course state
    const courseSelect = screen.getByLabelText("Current course");
    fireEvent.change(courseSelect, { target: { value: "cs305" } });
    expect(
      screen.getByText(/CS305 has no published modules yet/i)
    ).toBeInTheDocument();
  }, 15000);

  it("supports professor module creation and keeps drafts hidden from students", () => {
    window.history.pushState({}, "", "/modules");
    render(<App />);

    // Switch to CS305 as Professor and create a Draft module
    fireEvent.change(screen.getByLabelText("Current course"), { target: { value: "cs305" } });
    fireEvent.click(screen.getAllByRole("button", { name: "Professor" })[0]);

    fireEvent.click(screen.getByRole("button", { name: /Create first module/i }));
    fireEvent.change(screen.getByLabelText(/Module title/i), {
      target: { value: "TCP Congestion Control (Draft)" },
    });
    fireEvent.click(screen.getByLabelText(/Draft \(hidden\)/i));
    fireEvent.click(screen.getByRole("button", { name: "Create module" }));

    expect(screen.getByText("TCP Congestion Control (Draft)")).toBeInTheDocument();

    // Switch to Student view -> Draft module must be hidden
    fireEvent.click(screen.getAllByRole("button", { name: "Student" })[0]);
    expect(screen.queryByText("TCP Congestion Control (Draft)")).not.toBeInTheDocument();
    expect(screen.getByText(/CS305 has no published modules yet/i)).toBeInTheDocument();
  });

  it("handles announcement composer failure recovery and publishes to 200 demo students", async () => {
    window.history.pushState({}, "", "/announcements");
    render(<App />);

    fireEvent.click(screen.getAllByRole("button", { name: "Professor" })[0]);
    fireEvent.click(screen.getByRole("button", { name: /New announcement/i }));

    fireEvent.change(screen.getByLabelText(/Title/i), {
      target: { value: "Guest Lecture: Graph Algorithms in Practice" },
    });
    fireEvent.change(screen.getByLabelText(/Message/i), {
      target: { value: "Friday 3 PM in Auditorium B." },
    });

    // Simulate failure -> draft preserved
    fireEvent.click(screen.getByLabelText(/simulate publication failure/i));
    fireEvent.click(screen.getByRole("button", { name: /Publish to 200 students/i }));

    await waitFor(() => {
      expect(screen.getByText(/Publication failed due to a simulated network error/i)).toBeInTheDocument();
    });
    expect(screen.getByLabelText(/Title/i)).toHaveValue("Guest Lecture: Graph Algorithms in Practice");

    // Uncheck simulated failure -> retry publish succeeds
    fireEvent.click(screen.getByLabelText(/simulate publication failure/i));
    fireEvent.click(screen.getByRole("button", { name: /Publish to 200 students/i }));

    await waitFor(() => {
      expect(screen.getByText(/Published to CS201 · 200 students with access/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /View in Student Announcements/i }));
    expect(screen.getByText("Guest Lecture: Graph Algorithms in Practice")).toBeInTheDocument();
  });

  it("opens professor More actions menu on a resource row and hides unpublished resource from student", () => {
    window.history.pushState({}, "", "/modules");
    render(<App />);

    fireEvent.click(screen.getAllByRole("button", { name: "Professor" })[0]);

    const moreBtn = screen.getByRole("button", {
      name: "More actions for Lab 7 — Tree Traversal Handout",
    });
    fireEvent.click(moreBtn);

    fireEvent.click(screen.getByRole("menuitem", { name: "Unpublish to draft" }));
    expect(screen.getAllByText(/Draft · Hidden from students/i).length).toBeGreaterThanOrEqual(1);

    // Switch to student -> unpublished Lab 7 must not appear in search
    fireEvent.click(screen.getAllByRole("button", { name: "Student" })[0]);
    fireEvent.change(screen.getByLabelText("Search course materials"), {
      target: { value: "Lab 7" },
    });
    expect(screen.queryByText("Lab 7 — Tree Traversal Handout")).not.toBeInTheDocument();
  });
});
