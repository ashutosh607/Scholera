import { describe, expect, it, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { CourseFlowProvider } from "@/store/CourseFlowContext";
import { createInitialSeedState } from "@/data/seed";
import { MyLearningPage } from "@/pages/MyLearningPage";
import { StudyPlanPage } from "@/pages/StudyPlanPage";
import { LearningInsightsPage } from "@/pages/LearningInsightsPage";
import {
  DEMO_TODAY,
  getConfidenceCalibration,
  getConfusionRadar,
  getNextBestActions,
  getPrerequisiteRescue,
  getProfessorLearningInsights,
  getRetentionQueue,
  getUnderstandingSummary,
  recalculateStudyPlanOnDeadlineChange,
  validateConceptDag,
} from "@/utils/learningEngine";

describe("Intelligent Student Learning Engine", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("separates material completion from demonstrated understanding and external self-assessment", () => {
    const state = createInitialSeedState();
    const summary = getUnderstandingSummary(state, "cs201", "demo-student", DEMO_TODAY);

    expect(summary.totalConcepts).toBe(8);
    expect(summary.demonstratedCount).toBe(1); // asymptotics; linear's second answer was assisted
    expect(summary.notAssessedCount).toBeGreaterThan(0);

    // Self-assessed external learning must NOT mark concept as demonstrated
    const withExternal = {
      ...state,
      externalLearning: {
        "cpt-cs201-sorting": { status: "self_assessed", note: "Studied in summer", updatedAt: "2026-11-28T10:00:00Z" },
      },
    };
    const afterExternal = getUnderstandingSummary(withExternal, "cs201", "demo-student", DEMO_TODAY);
    const sorting = afterExternal.conceptStatuses.find((c) => c.concept.id === "cpt-cs201-sorting");
    expect(sorting.status).toBe("not_assessed");
  });

  it("computes confidence calibration gap and sample size accurately", () => {
    const state = createInitialSeedState();
    const cal = getConfidenceCalibration(state, "cs201", "demo-student");
    expect(cal.sampleSize).toBe(7);
    expect(typeof cal.avgConfidence).toBe("number");
    expect(typeof cal.actualAccuracy).toBe("number");
    expect(cal.signedGap).toBe(cal.avgConfidence - cal.actualAccuracy);
  });

  it("detects circular dependencies in concept DAG and identifies weak prerequisites for rescue", () => {
    const state = createInitialSeedState();
    expect(validateConceptDag(state.concepts).valid).toBe(true);

    const cyclic = state.concepts.map((c) =>
      c.id === "cpt-cs201-asymptotics" ? { ...c, prerequisiteIds: ["cpt-cs201-avl"] } : c
    );
    const check = validateConceptDag(cyclic);
    expect(check.valid).toBe(false);
    expect(check.cyclePath.length).toBeGreaterThan(1);

    const rescue = getPrerequisiteRescue(state, "cs201", "cpt-cs201-avl", "demo-student");
    expect(rescue.needed).toBe(true);
    expect(rescue.weakPrerequisites.some((w) => w.concept.id === "cpt-cs201-bst")).toBe(true);
  });

  it("builds spaced retention queue and deterministic next best actions", () => {
    const state = createInitialSeedState();
    const retention = getRetentionQueue(state, "cs201", "demo-student", DEMO_TODAY);
    expect(retention.totalDue).toBeGreaterThan(0);

    const actions = getNextBestActions(state, "cs201", "demo-student", DEMO_TODAY);
    expect(actions.length).toBeGreaterThan(0);
    expect(actions[0].reason.length).toBeGreaterThan(0);
  });

  it("recalculates pending unlocked study plan tasks on deadline change while preserving completed and locked tasks", () => {
    const state = createInitialSeedState();
    const updated = recalculateStudyPlanOnDeadlineChange(
      state.studyPlanTasks,
      "fact-lab7-deadline",
      "2026-12-03",
      "2026-11-30"
    );

    const unlockedPending = updated.find((t) => t.id === "task-seed-1");
    expect(unlockedPending.dueDate).toBe("2026-12-03");
    expect(unlockedPending.scheduledDate).toBe("2026-12-01");
    expect(unlockedPending.freshnessAdjustedReason).toContain("2026-12-03");

    const completedTask = updated.find((t) => t.id === "task-seed-4");
    expect(completedTask.scheduledDate).toBe("2026-11-27");
    expect(completedTask.freshnessAdjustedReason).toBeUndefined();
  });

  it("enforces minimum-sample privacy suppression on Confusion Radar", () => {
    const state = createInitialSeedState();
    const radar = getConfusionRadar(state, "cs201", 5);
    expect(radar.visibleHotspots.length).toBe(2);
    expect(radar.suppressedResourcesCount).toBe(1);
    expect(radar.visibleHotspots.every((h) => h.totalResponses >= 5)).toBe(true);
  });

  it("preserves legacy v5 localStorage data during v6 migration", () => {
    const legacy = createInitialSeedState();
    legacy.version = 5;
    delete legacy.concepts;
    delete legacy.learningAttempts;
    legacy.completedResourceIds = ["res-avl-notes", "res-cs201-m14-1"];
    localStorage.setItem("scholera_courseflow_v1", JSON.stringify(legacy));

    render(
      <MemoryRouter initialEntries={["/my-learning"]}>
        <CourseFlowProvider>
          <MyLearningPage />
        </CourseFlowProvider>
      </MemoryRouter>
    );

    expect(screen.getByRole("heading", { name: "My Learning" })).toBeInTheDocument();
    expect(screen.getByText(/^Demonstrated understanding$/i)).toBeInTheDocument();
  });

  it("supports Think-First 4-stage progressive hints and Confidence Calibration in Practice & Recall", () => {
    render(
      <MemoryRouter initialEntries={["/my-learning?tab=practice"]}>
        <CourseFlowProvider>
          <MyLearningPage />
        </CourseFlowProvider>
      </MemoryRouter>
    );

    const hintBtn = screen.getByRole("button", { name: /Show Nudge \(1\/4\)/i });
    fireEvent.click(hintBtn);
    expect(screen.getByText(/Stage 1 \(Nudge\):/i)).toBeInTheDocument();

    const confBtn = screen.getByRole("button", { name: /75% · Fairly sure/i });
    fireEvent.click(confBtn);
    expect(confBtn).toHaveAttribute("aria-pressed", "true");
  });

  it("renders Study Plan and Professor Learning Insights cleanly", () => {
    render(
      <MemoryRouter initialEntries={["/study-plan"]}>
        <CourseFlowProvider>
          <StudyPlanPage />
        </CourseFlowProvider>
      </MemoryRouter>
    );
    expect(screen.getByRole("heading", { name: "Study Plan" })).toBeInTheDocument();

    const profState = createInitialSeedState();
    profState.role = "professor";
    localStorage.setItem("scholera_courseflow_v1", JSON.stringify(profState));

    render(
      <MemoryRouter initialEntries={["/learning-insights"]}>
        <CourseFlowProvider>
          <LearningInsightsPage />
        </CourseFlowProvider>
      </MemoryRouter>
    );
    expect(screen.getByRole("heading", { name: "Learning Insights" })).toBeInTheDocument();
    expect(screen.getByText(/hidden to protect student anonymity/i)).toBeInTheDocument();
    expect(document.querySelectorAll(".action-disclosure").length).toBe(0);

    // Expand full-width DAG & Hint editors cleanly
    const dagToggle = screen.getByRole("button", { name: /Manage Concept Prerequisites \(DAG\)/i });
    const hintsToggle = screen.getByRole("button", { name: /Manage 4-Stage Guided Practice Hints/i });
    expect(dagToggle).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(hintsToggle);
    expect(hintsToggle).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByLabelText(/Select question to edit hints/i)).toBeInTheDocument();

    // Unassessed concepts show Not assessed / Insufficient evidence instead of 0% gap
    const insights = getProfessorLearningInsights(profState, "cs201");
    const heaps = insights.conceptInsights.find((c) => c.concept.id === "cpt-cs201-heaps");
    expect(heaps.assessmentState).toBe("not_assessed");
    expect(heaps.gap).toBeNull();
  });
});
