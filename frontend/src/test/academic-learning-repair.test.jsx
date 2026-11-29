import { describe, it, expect, beforeEach } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import App from "@/App";
import { createInitialSeedState } from "@/data/seed";
import {
  buildPersonalRevisionQueue,
  buildTimeBudgetStudyPlan,
  evaluatePublishingHealth,
  getResourceRevisionDelta,
  groupDifficultyReports,
} from "@/utils/learningRepair";
import { openMaterialSections } from "./materialSections";

function renderApp(initialRoute = "/modules") {
  window.history.pushState({}, "", initialRoute);
  return render(<App />);
}

function switchRole(targetRole) {
  const isProf = /prof/i.test(targetRole);
  const roleGroups = screen.getAllByRole("group", { name: /Demo role switch/i });
  const btn = within(roleGroups[0]).getByRole("button", {
    name: isProf ? /^Prof$/i : /^Student$/i,
  });
  fireEvent.click(btn);
}

describe("Academic Learning Repair System — Pure Selectors & 300-Student Scalability", () => {
  it("computes cumulative multi-revision deltas (v1 -> v3) separately from completion", () => {
    const base = createInitialSeedState();
    const res = base.resources.find((r) => r.id === "res-cs201-m14-1");
    expect(res).toBeTruthy();

    const simulatedState = {
      ...base,
      completedResourceIds: [res.id],
      completedResourceMeta: {
        [res.id]: { completedAt: "2026-11-27T18:00:00Z", completedVersion: 1 },
      },
      resources: base.resources.map((r) =>
        r.id === res.id ? { ...r, version: 3, updatedAt: "2026-11-28T12:00:00Z" } : r
      ),
      revisions: [
        ...base.revisions,
        {
          id: "rev-m14-v2",
          resourceId: res.id,
          courseId: "cs201",
          previousVersion: 1,
          newVersion: 2,
          changeType: "academic",
          changeSummary: "Clarified relaxation proof.",
          changedSections: ["Page 4"],
          estimatedReviewMinutes: 5,
          reviewRequired: true,
          reviewInstructions: "Check proof invariant.",
          publishedAt: "2026-11-28T10:00:00Z",
        },
        {
          id: "rev-m14-v3",
          resourceId: res.id,
          courseId: "cs201",
          previousVersion: 2,
          newVersion: 3,
          changeType: "academic",
          changeSummary: "Added Kruskal cycle-check diagram.",
          changedSections: ["Page 7", "Page 4"],
          estimatedReviewMinutes: 4,
          reviewRequired: false,
          reviewInstructions: "Inspect new diagram.",
          publishedAt: "2026-11-28T12:00:00Z",
        },
      ],
    };

    const updatedRes = simulatedState.resources.find((r) => r.id === res.id);
    const delta = getResourceRevisionDelta(updatedRes, simulatedState);

    expect(delta.hasCumulativeDelta).toBe(true);
    expect(delta.completedVersion).toBe(1);
    expect(delta.revisionsSinceCompletion).toHaveLength(2);
    expect(delta.changedSections).toEqual(["Page 4", "Page 7"]);
    expect(delta.estimatedReviewMinutes).toBe(9);
    expect(delta.reviewRequired).toBe(true);
    expect(delta.needsTargetedReview).toBe(true);
  });

  it("deterministically groups 300 student difficulty reports with accurate unique-student counts", () => {
    const base = createInitialSeedState();
    const reports = [];
    for (let i = 0; i < 300; i += 1) {
      const studentNum = (i % 180) + 1;
      const bucket = i % 3;
      reports.push({
        id: `scale-rep-${i}`,
        courseId: "cs201",
        moduleId: "mod-cs201-14",
        resourceId: bucket === 2 ? "res-avl-notes" : "res-cs201-m14-1",
        resourceVersion: bucket === 2 ? 2 : 1,
        studentId: `sim-cs201-${String(studentNum).padStart(3, "0")}`,
        location:
          bucket === 0
            ? "Page 4 (Dijkstra)"
            : bucket === 1
            ? "Page 7 (Kruskal)"
            : "Page 6 (Double rotation)",
        category: bucket === 1 ? "example" : "concept",
        note: `Report #${i}`,
        createdAt: "2026-11-28T10:00:00Z",
        updatedAt: "2026-11-28T10:00:00Z",
        status: "open",
        groupId: null,
      });
    }

    const groups = groupDifficultyReports({ ...base, difficultyReports: reports }, "cs201");
    expect(groups).toHaveLength(3);
    const totalReports = groups.reduce((sum, g) => sum + g.reportCount, 0);
    expect(totalReports).toBe(300);
    groups.forEach((g) => {
      expect(g.uniqueStudentCount).toBeLessThanOrEqual(g.reportCount);
      expect(g.uniqueStudentCount).toBeGreaterThan(0);
    });
  });

  it("builds Time-Budget Study Plans and Publishing Health Checks cleanly", () => {
    const base = createInitialSeedState();
    const w8Resources = base.resources.filter(
      (r) => r.moduleId === "mod-cs201-08" && r.status === "published"
    );
    const plan = buildTimeBudgetStudyPlan({
      resources: w8Resources,
      requiredResourceIds: ["res-avl-notes", "res-avl-practice"],
      budgetMinutes: 25,
      state: base,
    });
    expect(plan.usedMinutes).toBeGreaterThan(0);
    expect(plan.selected.length).toBeGreaterThan(0);

    const unhealthy = evaluatePublishingHealth({
      kind: "announcement",
      title: "Midterm deadline due Dec 4",
      instructions: "Read",
      requiresAcknowledgement: true,
      hasDateMentions: true,
      hasLinkedFact: false,
    });
    expect(unhealthy.healthy).toBe(false);
    expect(unhealthy.warnings.length).toBe(2);
  });
});

describe("Academic Learning Repair System — Connected End-to-End Workflows", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("supports Revision Delta review, Student clarification request + privacy, Professor workspace publishing, Student follow-up, and Time-Budget Study Mode", () => {
    renderApp("/modules");

    // 1. Student opens Week 08 AVL Tree Lecture Notes (already v2 in seed)
    openMaterialSections();
    fireEvent.click(screen.getByText("AVL Tree Lecture Notes"));
    const dialog = screen.getByRole("dialog");

    // Verify Revision Delta panel & changed sections are shown
    expect(within(dialog).getByText(/Page 6 \(Left-Right Double Rotation\)/i)).toBeInTheDocument();

    // 2. Student uses "How did this material go?" and requests clarification
    fireEvent.click(within(dialog).getByRole("button", { name: /I need clarification/i }));
    fireEvent.change(within(dialog).getByLabelText(/Where did you get stuck/i), {
      target: { value: "Page 6 Diagram" },
    });
    fireEvent.change(within(dialog).getByLabelText(/What is unclear/i), {
      target: { value: "Why does left rotation happen before right rotation?" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: /Send clarification request/i }));
    expect(
      within(dialog).getByText(/Clarification request sent to your instructor/i)
    ).toBeInTheDocument();

    // Privacy check: peer private notes from seed (sim-cs201-052) must NOT be visible in Student view
    expect(
      within(dialog).queryByText(/Could we see the intermediate tree state/i)
    ).not.toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole("button", { name: /Close/i }));

    // 3. Switch to Professor view and open Clarification Workspace
    switchRole("Professor view");
    const overviewBtn = screen.queryByRole("button", { name: /Course overview/i });
    if (overviewBtn && overviewBtn.getAttribute("aria-expanded") === "false") {
      fireEvent.click(overviewBtn);
    }
    fireEvent.click(screen.getByRole("button", { name: /Review difficulties/i }));
    const readinessDrawer = screen.getByRole("dialog");

    // Inspect the student's submitted note group and publish clarification for THAT group
    const avlGroupHeading = within(readinessDrawer).getByText(
      /AVL Tree Lecture Notes — Page 6 Diagram/i
    );
    expect(avlGroupHeading).toBeInTheDocument();
    const avlGroupCard = avlGroupHeading.closest("div.p-4");
    fireEvent.click(
      within(avlGroupCard).getByRole("button", { name: /^Publish clarification$/i })
    );

    const expField = within(readinessDrawer).getByLabelText(/Explanation for students/i);
    fireEvent.change(expField, {
      target: {
        value:
          "Left rotation aligns the inner child onto the outer spine so the subsequent right rotation restores height balance.",
      },
    });
    fireEvent.click(
      within(readinessDrawer).getByRole("button", { name: /Save & publish clarification/i })
    );
    expect(within(readinessDrawer).getByText(/Published clarification/i)).toBeInTheDocument();

    fireEvent.click(within(readinessDrawer).getByRole("button", { name: /Close/i }));

    // 4. Switch back to Student view, open AVL Tree Lecture Notes, verify explanation & submit follow-up
    switchRole("Student view");
    openMaterialSections();
    fireEvent.click(screen.getByText("AVL Tree Lecture Notes"));
    const studentDialog = screen.getByRole("dialog");
    expect(within(studentDialog).getByText(/Professor's explanation/i)).toBeInTheDocument();
    expect(
      within(studentDialog).getByText(/Left rotation aligns the inner child onto the outer spine/i)
    ).toBeInTheDocument();

    fireEvent.click(
      within(studentDialog).getByRole("button", { name: /Yes, my difficulty is resolved/i })
    );

    // 5. Verify Time-Budget Study Mode inside Prep Pack Drawer
    fireEvent.click(within(studentDialog).getByRole("button", { name: /Close/i }));
    fireEvent.click(screen.getByRole("button", { name: /View AVL Trees Prep Pack/i }));
    const prepDrawer = screen.getByRole("dialog");
    fireEvent.click(within(prepDrawer).getByRole("button", { name: /Plan a study session/i }));
    expect(within(prepDrawer).getByText(/Time-budget study plan/i)).toBeInTheDocument();
  });

  it("supports Professor ReplaceFileModal with Revision Delta and Personal Revision Queue", () => {
    renderApp("/modules");

    const base = createInitialSeedState();
    const updatedState = {
      ...base,
      resources: base.resources.map((r) =>
        r.id === "res-cs201-m14-1" ? { ...r, version: 2, updatedAt: "2026-11-28T15:00:00Z" } : r
      ),
      revisions: [
        ...base.revisions,
        {
          id: "rev-w14-v2",
          resourceId: "res-cs201-m14-1",
          courseId: "cs201",
          previousVersion: 1,
          newVersion: 2,
          changeType: "academic",
          changeSummary: "Added negative-weight counterexample on page 5.",
          changedSections: ["Page 5"],
          estimatedReviewMinutes: 5,
          reviewRequired: true,
          reviewInstructions: "Review Page 5 before lecture.",
          publishedAt: "2026-11-28T15:00:00Z",
        },
      ],
    };

    const queue = buildPersonalRevisionQueue(updatedState, "cs201");
    expect(
      queue.some((q) => q.resource.id === "res-cs201-m14-1" && q.kind === "revision_delta")
    ).toBe(true);

    // Switch to Professor and verify ReplaceFileModal renders Revision Delta controls
    switchRole("Professor view");
    openMaterialSections();
    const moreButtons = screen.getAllByRole("button", { name: /More actions/i });
    fireEvent.click(moreButtons[0]);
    fireEvent.click(screen.getAllByText(/Replace file/i)[0]);

    const replaceModal = screen.getByRole("dialog");
    expect(within(replaceModal).getByText(/What changed in this version\?/i)).toBeInTheDocument();
    expect(within(replaceModal).getByLabelText(/Changed pages or sections/i)).toBeInTheDocument();
    expect(within(replaceModal).getByLabelText(/Est\. review time/i)).toBeInTheDocument();
  });
});
