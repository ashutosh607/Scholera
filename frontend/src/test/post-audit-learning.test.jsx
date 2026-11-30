import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { CourseFlowProvider } from "@/store/CourseFlowContext";
import { useCourseFlow } from "@/store/useCourseFlow";
import { createInitialSeedState } from "@/data/seed";
import { getUnderstandingSummary, getConfidenceCalibration, getConfusionRadar, getProfessorLearningInsights, getRetentionQueue, getNextBestActions } from "@/utils/learningEngine";

const today = "2026-11-30";
const courseId = "cs201";
const conceptId = "cpt-cs201-asymptotics";
function seed() { return createInitialSeedState(); }
function attempts(state, overrides = {}) {
  return state.learningAttempts.filter(a => a.conceptId === conceptId).map(a => ({ ...a, createdAt: "2026-11-29T10:00:00Z", ...overrides }));
}
function status(state) { return getUnderstandingSummary(state, courseId, "demo-student", today).conceptStatuses.find(c => c.concept.id === conceptId); }
function provider(state) {
  localStorage.setItem("scholera_courseflow_v1", JSON.stringify(state));
  return renderHook(() => useCourseFlow(), { wrapper: CourseFlowProvider });
}
beforeEach(() => localStorage.clear());

describe("Post implementation learning regressions", () => {
  it("schedules a successful first independent recall instead of immediately declaring it due again", () => {
    const state=seed();state.learningAttempts=[{...attempts(state)[0],createdAt:'2026-11-30T09:00:00Z'}];
    const queue=getRetentionQueue(state,courseId,'demo-student',today);
    expect(queue.dueItems.some(item=>item.concept.id===conceptId)).toBe(false);
    expect(queue.upcomingItems.find(item=>item.concept.id===conceptId).dueDate).toBe('2026-12-01');
  });
  it("removes a reviewed revision recommendation using resource-keyed review history", () => {
    const {result} = provider(seed());
    expect(getNextBestActions(result.current.state, courseId).some(a => a.type === "material_revision" && a.resourceId === "res-avl-notes")).toBe(true);
    act(() => result.current.markRevisionReviewed("res-avl-notes"));
    expect(getNextBestActions(result.current.state, courseId).some(a => a.type === "material_revision" && a.resourceId === "res-avl-notes")).toBe(false);
  });
  it("does not recommend the demo learner's personal tasks to another student", () => {
    const state=seed();
    expect(getNextBestActions(state,courseId,"sim-cs201-001").some(a=>a.type==="study_plan")).toBe(false);
  });
  it("does not count assisted answers as independent or recently verified evidence", () => {
    const state = seed(); state.learningAttempts = attempts(state, { hintsUsed: 1 });
    expect(status(state).status).toBe("needs_review");
    expect(status(state).recentlyVerified).toBe(false);
  });
  it("requires distinct checks and rejects future timestamps for recent verification", () => {
    const state = seed(); state.learningAttempts = attempts(state, { questionId: "same-question", createdAt: "2026-12-20T10:00:00Z" });
    expect(status(state).status).not.toBe("demonstrated");
    expect(status(state).recentlyVerified).toBe(false);
  });
  it("keeps pre-correction history but excludes it from current evidence", () => {
    const state = seed(); state.learningAttempts = attempts(state);
    state.knowledgeRechecks = [{ id: "r", courseId, conceptId, classification: "conceptual", createdAt: "2026-11-30T09:00:00Z", affectedStudentIds: ["demo-student"], completedByStudentIds: [] }];
    expect(status(state).status).toBe("recheck_required");
    expect(status(state).recentlyVerified).toBe(false);
    expect(state.learningAttempts).toHaveLength(2);
  });
  it("filters invalid and post-explanation confidence samples", () => {
    const state = seed(); state.learningAttempts = [
      ...attempts(state, { confidence: 75 }),
      ...attempts(state, { confidence: 150 }),
      ...attempts(state, { confidence: 100, answerRevealed: true }),
    ];
    expect(getConfidenceCalibration(state, courseId).sampleSize).toBe(2);
  });
  it("uses unique students for privacy threshold and suppresses identifying free text", () => {
    const state = seed(); const rep = state.confusionReports[0];
    state.confusionReports = Array.from({length: 6}, (_, i) => ({ ...rep, id: String(i) }));
    expect(getConfusionRadar(state, courseId).visibleHotspots).toHaveLength(0);
    state.confusionReports = Array.from({length: 6}, (_, i) => ({ ...rep, id: String(i), studentId: String(i), topicNote: `private student ${i}` }));
    expect(getConfusionRadar(state, courseId).visibleHotspots[0].topTopics).toEqual([]);
  });
  it("does not fabricate professor understanding without attempts", () => {
    const state = seed(); state.learningAttempts = [];
    const insights = getProfessorLearningInsights(state, courseId);
    expect(insights.avgUnderstanding).toBe(0);
    expect(insights.assessedStudents).toBe(0);
    expect(insights.conceptInsights.every(c => c.demonstratedRate === 0)).toBe(true);
  });
  it("selects an alternative recall question and deduplicates concept recommendations", () => {
    const state = seed(); const queue = getRetentionQueue(state, courseId, "demo-student", today);
    const entry = [...queue.dueItems, ...queue.upcomingItems].find(i => i.concept.id === conceptId);
    expect(entry.question.id).not.toBe("q-asym-2");
    const actions = getNextBestActions(state, courseId, "demo-student", today);
    const learning = actions.filter(a => a.conceptId && a.type !== "study_plan" && a.type !== "material_revision");
    expect(new Set(learning.map(a => a.conceptId)).size).toBe(learning.length);
    expect(learning.every(a => a.targetRoute.includes("concept="))).toBe(true);
  });
  it("hinted success cannot resolve mistakes, rechecks or external claims", () => {
    const state = seed(); const q = state.conceptQuestions.find(q => q.id === "q-avl-1");
    state.knowledgeRechecks = [{id:"r", courseId, conceptId:q.conceptId, createdAt:"2026-11-28T10:00:00Z", affectedStudentIds:["demo-student"], completedByStudentIds:[]}];
    state.externalLearning[q.conceptId] = {status:"self_assessed"};
    const {result} = provider(state);
    act(() => result.current.submitLearningAttempt({...q, questionId:q.id, selectedIndex:q.correctIndex, hintsUsed:1}));
    expect(result.current.state.mistakeNotebook.find(m => m.conceptId === q.conceptId).status).toBe("open");
    expect(result.current.state.knowledgeRechecks[0].completedByStudentIds).toEqual([]);
    expect(result.current.state.externalLearning[q.conceptId].status).toBe("self_assessed");
  });
  it("derives course, concept and version from the actual question and rejects invalid answers", () => {
    const state = seed(); const q = state.conceptQuestions.find(q => q.id === "q-avl-1");
    const {result} = provider(state);
    expect(() => result.current.submitLearningAttempt({questionId:q.id, selectedIndex:null})).toThrow();
    expect(() => result.current.submitLearningAttempt({questionId:q.id, selectedIndex:q.correctIndex, courseId:"cs305"})).toThrow();
    act(() => result.current.submitLearningAttempt({questionId:q.id, selectedIndex:q.correctIndex}));
    const last = result.current.state.learningAttempts.at(-1);
    expect(last.materialVersion).toBe(state.resources.find(r => r.id === q.resourceId).version);
  });
  it("preserves historical attempts through a conceptual material correction and independent recheck", () => {
    const state = seed(); const q = state.conceptQuestions.find(q => q.id === "q-avl-2");
    const {result} = provider(state);
    const historySize = state.learningAttempts.length;
    act(() => result.current.replaceResourceFile("res-avl-notes", {changeType:"conceptual", changeSummary:"Correct rotation order", reviewRequired:true}));
    const recheck = result.current.state.knowledgeRechecks.find(r => r.conceptId === q.conceptId);
    expect(recheck.affectedStudentIds).toContain("demo-student");
    expect(result.current.state.learningAttempts).toHaveLength(historySize);
    act(() => result.current.submitLearningAttempt({questionId:q.id, selectedIndex:q.correctIndex}));
    expect(result.current.state.knowledgeRechecks.find(r => r.id === recheck.id).completedByStudentIds).toContain("demo-student");
    expect(result.current.state.learningAttempts).toHaveLength(historySize + 1);
  });
  it("formatting changes do not invalidate independent learning evidence", () => {
    const {result} = provider(seed());
    act(() => result.current.replaceResourceFile("res-avl-notes", {changeType:"minor", changeSummary:"Fix spacing", reviewRequired:false}));
    expect(result.current.state.knowledgeRechecks).toEqual([]);
  });
  it("records immediate solution retries as assisted and groups repeated mistakes", () => {
    const state = seed(); const q = state.conceptQuestions.find(q => q.id === "q-avl-2");
    const {result} = provider(state);
    const wrong = (q.correctIndex + 1) % q.options.length;
    act(() => result.current.submitLearningAttempt({questionId:q.id, selectedIndex:wrong}));
    act(() => result.current.submitLearningAttempt({questionId:q.id, selectedIndex:wrong}));
    act(() => result.current.submitLearningAttempt({questionId:q.id, selectedIndex:q.correctIndex}));
    const mistakes = result.current.state.mistakeNotebook.filter(m => m.questionId === q.id);
    expect(mistakes).toHaveLength(1);
    expect(mistakes[0].occurrenceCount).toBe(2);
    expect(mistakes[0].status).toBe("open");
    expect(result.current.state.learningAttempts.at(-1).assisted).toBe(true);
  });
  it("publishes an actual clarification and announcement when the professor chooses that action", () => {
    const state = seed(); state.role = "professor";
    const {result} = provider(state);
    act(() => result.current.recordProfessorIntervention({courseId, targetType:"concept", targetId:conceptId, targetLabel:"Asymptotics", actionType:"clarification", note:"The bound applies to the worst-case input."}));
    const intervention = result.current.state.professorInterventions[0];
    const clarification = result.current.state.clarifications.find(c => c.id === intervention.clarificationId);
    expect(clarification.explanation).toContain("worst-case");
    expect(result.current.state.announcements.some(a => a.id === clarification.announcementId)).toBe(true);
  });
});
