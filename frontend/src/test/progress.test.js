import { describe, it, expect } from "vitest";
import { createInitialSeedState } from "@/data/seed";
import {
  getCourseStudents,
  getCourseProgressSummary,
  getModuleProgressSummary,
  getPrepPackProgressSummary,
  getClassReadinessSummary,
  getAnnouncementStats,
  getCorrectionAckStats,
  getResourceStudyState,
  computeRequiredProgress,
} from "@/utils/progress";

describe("Phase 1 — Shared Progress Data Foundation & Calculation Rules (§33)", () => {
  it("enforces exactly 200 students per course with isolated student records and demo student counted once", () => {
    const state = createInitialSeedState();
    const cs201Students = getCourseStudents(state, "cs201");
    const cs305Students = getCourseStudents(state, "cs305");

    expect(cs201Students).toHaveLength(200);
    expect(cs305Students).toHaveLength(200);
    expect(cs201Students.filter((s) => s.id === "demo-student")).toHaveLength(1);
    expect(new Set(cs201Students.map((s) => s.id)).size).toBe(200);
    expect(cs305Students.filter((s) => s.courseId === "cs305")).toHaveLength(200);
    expect(cs305Students.some((s) => s.id.startsWith("sim-cs201"))).toBe(false);
  });

  it("excludes optional, draft, hidden-module, deleted, and duplicate resources from required progress", () => {
    const state = createInitialSeedState();
    // Seed has 14 modules * 4 required + Week 8 * 3 required = 59 required published materials
    const initialCourseProgress = getCourseProgressSummary(state, "cs201");
    expect(initialCourseProgress.emptyDenominator).toBe(false);
    expect(initialCourseProgress.totalRequired).toBe(59);
    expect(initialCourseProgress.completedCount).toBe(1); // res-cs201-m14-1 seeded complete
    expect(
      initialCourseProgress.completedCount +
        initialCourseProgress.openedIncompleteCount +
        initialCourseProgress.notOpenedCount
    ).toBe(59);

    // CS305 empty course -> emptyDenominator true, "No required materials yet."
    const cs305Progress = getCourseProgressSummary(state, "cs305");
    expect(cs305Progress.emptyDenominator).toBe(true);
    expect(cs305Progress.emptyLabel).toBe("No required materials yet.");

    // Duplicate resource references never double-count; completion never exceeds denominator
    const lab7 = state.resources.find((r) => r.id === "res-lab-7");
    const demoStudent = getCourseStudents(state, "cs201")[0];
    const dupRes = computeRequiredProgress([lab7, lab7], {
      ...demoStudent,
      completedIds: ["res-lab-7", "res-lab-7"],
    });
    expect(dupRes.totalRequired).toBe(1);
    expect(dupRes.completedCount).toBe(1);
    expect(dupRes.percentComplete).toBe(100);

    // Optional-only module returns emptyDenominator
    const mod15 = state.modules.find((m) => m.id === "mod-cs201-15");
    const optionalOnlyState = {
      ...state,
      resources: state.resources.filter((r) => !(r.moduleId === mod15.id && r.required)),
    };
    const mod15Progress = getModuleProgressSummary(optionalOnlyState, "cs201", mod15.id);
    expect(mod15Progress.emptyDenominator).toBe(true);
    expect(mod15Progress.emptyLabel).toBe("No required materials yet.");
  });

  it("preserves completion when resource file version increases and marks updatedSinceCompletion", () => {
    const state = createInitialSeedState();
    const res = state.resources.find((r) => r.id === "res-cs201-m14-1");
    const updatedRes = { ...res, version: 2 };
    const demoStudent = getCourseStudents(state, "cs201")[0];

    const studyBefore = getResourceStudyState(res, demoStudent);
    expect(studyBefore.status).toBe("completed");
    expect(studyBefore.updatedSinceCompletion).toBe(false);

    const studyAfterReplace = getResourceStudyState(updatedRes, demoStudent);
    expect(studyAfterReplace.status).toBe("completed");
    expect(studyAfterReplace.updatedSinceCompletion).toBe(true);
  });

  it("keeps opening distinct from completion and derives missing estimated durations honestly", () => {
    const state = createInitialSeedState();
    const demoStudent = getCourseStudents(state, "cs201")[0];
    // res-avl-notes has seeded open record in accessRecords, NOT in completedResourceIds
    const avlNotes = state.resources.find((r) => r.id === "res-avl-notes");
    const study = getResourceStudyState(avlNotes, demoStudent);
    expect(study.status).toBe("opened");
    expect(study.label).toBe("Opened, not marked complete");

    const pack = state.prepPacks.find((p) => p.id === "pack-cs201-w14");
    const packProg = getPrepPackProgressSummary(state, pack, demoStudent);
    expect(packProg.totalRequired).toBe(2);
    expect(packProg.completedCount).toBe(1);
    expect(packProg.remainingCount).toBe(1);
    expect(packProg.remainingMinutes).toBe(20);

    // Resource missing estimatedMinutes triggers hasMissingTimeEstimates
    const noEstRes = { ...avlNotes, estimatedMinutes: undefined };
    const progNoEst = computeRequiredProgress([noEstRes], demoStudent);
    expect(progNoEst.hasMissingTimeEstimates).toBe(true);
  });

  it("derives mutually exclusive Class Readiness groups adding up to 200 students", () => {
    const state = createInitialSeedState();
    const students = getCourseStudents(state, "cs201");
    const w14Pack = state.prepPacks.find((p) => p.id === "pack-cs201-w14");
    const targets = state.resources.filter((r) => w14Pack.requiredResourceIds.includes(r.id));

    const readiness = getClassReadinessSummary({
      students,
      targetResources: targets,
      courseId: "cs201",
    });

    expect(readiness.totalStudents).toBe(200);
    expect(readiness.completeCount + readiness.partialCount + readiness.noneCount).toBe(200);
    expect(readiness.resourceBreakdown).toHaveLength(2);
    readiness.resourceBreakdown.forEach((item) => {
      expect(item.completedCount).toBeLessThanOrEqual(200);
      expect(item.completedCount).toBeGreaterThan(0);
    });
  });

  it("derives unique announcement readership and revision-specific correction acknowledgements", () => {
    const state = createInitialSeedState();
    const examAnn = state.announcements.find((a) => a.id === "ann-cs201-exam");
    const students = getCourseStudents(state, "cs201");
    const stats = getAnnouncementStats(examAnn, students, state);
    expect(stats.audienceCount).toBe(200);
    expect(stats.uniqueOpenCount).toBeGreaterThan(0);
    expect(stats.uniqueOpenCount).toBeLessThanOrEqual(200);
    expect(stats.acknowledgedCount).toBeLessThanOrEqual(stats.uniqueOpenCount);

    // Revision-specific correction acknowledgement + pre-correction downloads
    const changeRev2 = {
      id: "chg-rev2",
      factId: "fact-lab7-deadline",
      revision: 2,
      publishedAt: "2026-11-28T10:00:00Z",
    };
    const changeRev3 = {
      id: "chg-rev3",
      factId: "fact-lab7-deadline",
      revision: 3,
      publishedAt: "2026-11-29T10:00:00Z",
    };
    const stateWithAck = {
      ...state,
      factChanges: [changeRev2, changeRev3],
      acknowledgedCorrections: {
        "chg-rev2": { factId: "fact-lab7-deadline", revision: 2, acknowledgedAt: "2026-11-28T12:00:00Z" },
      },
    };
    const ackStudents = getCourseStudents(stateWithAck, "cs201");
    const fact = state.facts.find((f) => f.id === "fact-lab7-deadline");

    const rev2Stats = getCorrectionAckStats(changeRev2, fact, ["res-lab-7"], ackStudents);
    expect(rev2Stats.acknowledgedCount).toBe(1);
    expect(rev2Stats.notAcknowledgedCount).toBe(199);
    // Demo student + seeded sim students had downloadRequested before 2026-11-28
    expect(rev2Stats.priorDownloadCount).toBeGreaterThanOrEqual(1);

    const rev3Stats = getCorrectionAckStats(changeRev3, fact, ["res-lab-7"], ackStudents);
    expect(rev3Stats.acknowledgedCount).toBe(0);
    expect(rev3Stats.notAcknowledgedCount).toBe(200);
  });
});
