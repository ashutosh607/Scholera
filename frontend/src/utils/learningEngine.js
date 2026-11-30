// Deterministic, explainable Learning Engine for Scholera CourseFlow.
// Powers: Understanding Layer, Confidence Calibration, Prerequisite Rescue DAG,
// Spaced Retention Queue, Next Best Action, Study Plan & Freshness Recalculation,
// Confusion Radar (privacy-safe), Knowledge Freshness, and Professor Insights.

import { getCourseProgressSummary, getCourseStudents, getEligibleCourseResources } from "@/utils/progress";

export const DEMO_TODAY = "2026-11-28";
export const RETENTION_INTERVALS_DAYS = [1, 3, 7, 14, 30];
export const CONFUSION_MIN_SAMPLE = 5;
export const MIN_ASSESSMENT_THRESHOLD = 5;

// Seed dates remain deterministic, while live scheduling follows the local calendar.
export function getLearningToday() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function isIndependentAttempt(attempt) {
  return Number(attempt.hintsUsed || 0) === 0 && !attempt.answerRevealed && !attempt.assisted;
}

export function buildKnowledgeRechecks(state, { courseId, conceptIds, resourceIds = [], createdAt, id, ...details }) {
  const students = getCourseStudents(state, courseId);
  return [...new Set(conceptIds)].filter(conceptId => (state.concepts || []).some(c => c.id === conceptId && c.courseId === courseId)).map(conceptId => {
    const affectedResources = resourceIds.filter(resourceId => (state.materialConceptLinks?.[resourceId] || []).includes(conceptId));
    const affectedStudentIds = students.filter(student =>
      affectedResources.some(resourceId => student.completedIds.includes(resourceId) || student.openedIds.includes(resourceId)) ||
      (state.learningAttempts || []).some(a => a.studentId === student.id && a.courseId === courseId && a.conceptId === conceptId)
    ).map(student => student.id);
    return { ...details, id: `${id}-${conceptId}`, courseId, conceptId, resourceId: affectedResources[0] || resourceIds[0] || null, classification: "conceptual", affectedStudentIds, completedByStudentIds: [], createdAt };
  }).filter(recheck => recheck.affectedStudentIds.length > 0);
}

export const CORRECTION_CLASSIFICATIONS = [
  {
    key: "formatting",
    label: "Formatting or typo fix",
    description: "Spelling, layout, or visual cleanup. Does not alter concepts or require re-study.",
    triggersRecheck: false,
  },
  {
    key: "administrative",
    label: "Administrative / schedule update",
    description: "Room, office hours, or submission deadline change. Updates deadlines and study plan.",
    triggersRecheck: false,
  },
  {
    key: "clarification",
    label: "Clarification or worked example",
    description: "Adds explanation or examples without invalidating prior understanding.",
    triggersRecheck: false,
  },
  {
    key: "conceptual",
    label: "Significant conceptual correction",
    description: "Fixes an incorrect formula, proof, or rule. Marks affected students for targeted recheck.",
    triggersRecheck: true,
  },
];

function parseDateMs(isoOrDate) {
  if (!isoOrDate) return 0;
  const normalized = isoOrDate.length === 10 ? `${isoOrDate}T12:00:00Z` : isoOrDate;
  const ms = Date.parse(normalized);
  return Number.isNaN(ms) ? 0 : ms;
}

export function diffDays(fromIso, toIso = getLearningToday()) {
  const fromMs = parseDateMs(fromIso);
  const toMs = parseDateMs(toIso);
  if (!fromMs || !toMs) return 0;
  return Math.floor((toMs - fromMs) / (1000 * 60 * 60 * 24));
}

export function addDaysIso(dateStr, deltaDays) {
  const base = parseDateMs(dateStr || DEMO_TODAY);
  const next = new Date(base + deltaDays * 86400000);
  return next.toISOString().slice(0, 10);
}

/**
 * Validates that a concept prerequisite graph is a valid DAG (no cycles or self-references).
 * Returns { valid: boolean, cyclePath: string[], reason?: string, details?: { fromTitle: string, toTitle: string, chain: string[] } }
 */
export function validateConceptDag(concepts = [], courseId = null) {
  const scopedConcepts = courseId ? concepts.filter((c) => c.courseId === courseId) : concepts;
  const byId = new Map(scopedConcepts.map((c) => [c.id, c]));

  // Check self-references and missing / cross-course references
  for (const c of scopedConcepts) {
    const prereqs = c.prerequisiteIds || [];
    for (const prereqId of prereqs) {
      if (prereqId === c.id) {
        return {
          valid: false,
          cyclePath: [c.id, c.id],
          reason: `A topic cannot require itself as prior knowledge ("${c.title || c.shortLabel || c.id}").`,
          details: { fromTitle: c.title, toTitle: c.title, chain: [c.title, c.title] },
        };
      }
      const target = byId.get(prereqId);
      if (!target) {
        return {
          valid: false,
          cyclePath: [c.id, prereqId],
          reason: `Prerequisite "${prereqId}" does not exist in ${c.courseId ? `course ${c.courseId}` : "the curriculum"}.`,
        };
      }
      if (target.courseId !== c.courseId) {
        return {
          valid: false,
          cyclePath: [c.id, prereqId],
          reason: `Prerequisites must refer to concepts in the same course ("${c.title}" cannot depend on "${target.title}").`,
        };
      }
    }
  }

  // Three-state DFS cycle detection: 0 = unvisited, 1 = visiting (recursion stack), 2 = visited
  const state = new Map(); // id -> 0 | 1 | 2
  for (const c of scopedConcepts) state.set(c.id, 0);

  function dfs(id, stack) {
    state.set(id, 1); // visiting
    const node = byId.get(id);
    for (const prereqId of node?.prerequisiteIds || []) {
      if (!byId.has(prereqId)) continue;
      const s = state.get(prereqId);
      if (s === 1) {
        // Cycle detected!
        const idx = stack.indexOf(prereqId);
        const cycle = idx !== -1 ? [...stack.slice(idx), prereqId] : [...stack, prereqId];
        return cycle;
      }
      if (s === 0) {
        const cycle = dfs(prereqId, [...stack, prereqId]);
        if (cycle) return cycle;
      }
    }
    state.set(id, 2); // visited
    return null;
  }

  for (const c of scopedConcepts) {
    if (state.get(c.id) === 0) {
      const cycle = dfs(c.id, [c.id]);
      if (cycle) {
        const titles = cycle.map((id) => byId.get(id)?.title || byId.get(id)?.shortLabel || id);
        const chainStr = titles.join(" → ");
        const first = titles[0];
        const second = titles[1] || titles[0];
        const reason = `Circular dependency detected: ${chainStr}. You cannot set "${second}" as a prerequisite for "${first}" because "${second}" already requires "${first}".`;
        return {
          valid: false,
          cyclePath: cycle,
          reason,
          details: { fromTitle: first, toTitle: second, chain: titles },
        };
      }
    }
  }

  return { valid: true, cyclePath: [] };
}

/**
 * Checks if adding proposedPrereqId to conceptId would cause a cycle or error without mutating state.
 * Returns { allowed: boolean, reason?: string, chain?: string[] }
 */
export function checkPrerequisiteAllowed(concepts = [], conceptId, proposedPrereqId) {
  if (conceptId === proposedPrereqId) {
    return { allowed: false, reason: "A topic cannot require itself as prior knowledge." };
  }
  const byId = new Map(concepts.map((c) => [c.id, c]));
  const concept = byId.get(conceptId);
  const prereq = byId.get(proposedPrereqId);
  if (!concept || !prereq) {
    return { allowed: false, reason: "One of the selected concepts was not found." };
  }
  const currentPrereqs = concept.prerequisiteIds || [];
  if (currentPrereqs.includes(proposedPrereqId)) {
    return { allowed: true, reason: "Already a prerequisite." };
  }

  // Construct hypothetical graph
  const candidate = concepts.map((c) =>
    c.id === conceptId ? { ...c, prerequisiteIds: [...(c.prerequisiteIds || []), proposedPrereqId] } : c
  );
  const result = validateConceptDag(candidate, concept.courseId);
  if (!result.valid) {
    return {
      allowed: false,
      reason: result.reason || `Adding "${prereq.title}" creates a circular dependency with "${concept.title}".`,
      chain: result.details?.chain,
    };
  }
  return { allowed: true };
}

/**
 * Computes the 3-indicator Understanding Layer & per-concept statuses for a student.
 */
export function getUnderstandingSummary(state, courseId, studentId = "demo-student", today = getLearningToday()) {
  const concepts = (state.concepts || []).filter((c) => c.courseId === courseId);
  const attempts = (state.learningAttempts || []).filter(
    (a) => a.courseId === courseId && a.studentId === studentId
  );
  const mistakes = (state.mistakeNotebook || []).filter(
    (m) => m.courseId === courseId && m.studentId === studentId && m.status === "open"
  );
  const corrections = (state.knowledgeRechecks || []).filter(
    (r) =>
      r.courseId === courseId &&
      r.affectedStudentIds?.includes(studentId)
  );
  const rechecks = corrections.filter(r => !r.completedByStudentIds?.includes(studentId));
  const externalMap = studentId === "demo-student" ? state.externalLearning || {} : {};
  const student = studentId === "demo-student" ? null : getCourseStudents(state, courseId).find(s => s.id === studentId) || { completedIds: [], openedIds: [] };
  const progress = getCourseProgressSummary(state, courseId, student);

  const conceptStatuses = concepts.map((concept) => {
    const cAttempts = attempts
      .filter((a) => a.conceptId === concept.id)
      .sort((a, b) => parseDateMs(a.createdAt) - parseDateMs(b.createdAt));
    const attemptCount = cAttempts.length;
    const correctionAt = Math.max(0, ...corrections.filter(r => r.conceptId === concept.id).map(r => parseDateMs(r.createdAt)));
    const currentAttempts = cAttempts.filter(a => isIndependentAttempt(a) && parseDateMs(a.createdAt) >= correctionAt && parseDateMs(a.createdAt) <= parseDateMs(today.length === 10 ? `${today}T23:59:59.999Z` : today));
    const correctAttempts = currentAttempts.filter((a) => a.isCorrect);
    const correctCount = new Set(correctAttempts.map(a => a.questionId)).size;
    const accuracy = attemptCount > 0 ? Math.round((cAttempts.filter(a => a.isCorrect).length / attemptCount) * 100) : null;
    const lastAttempt = currentAttempts[currentAttempts.length - 1] || null;
    const lastVerified = correctAttempts[correctAttempts.length - 1] || null;
    const activeRecheck = rechecks.find((r) => r.conceptId === concept.id) || null;
    const age = lastVerified ? diffDays(lastVerified.createdAt.slice(0, 10), today) : null;
    const recentlyVerified = !activeRecheck && age !== null && age >= 0 && age <= 7 && lastAttempt?.isCorrect === true;
    const ext = externalMap[concept.id] || null;
    const openMistakesCount = mistakes.filter((m) => m.conceptId === concept.id).length;

    let status = "not_assessed";
    if (activeRecheck) {
      status = "recheck_required";
    } else if (
      correctCount >= 2 ||
      (ext?.status === "verified" && correctCount >= 1)
    ) {
      if (lastAttempt && !lastAttempt.isCorrect) {
        status = "needs_review";
      } else {
        status = "demonstrated";
      }
    } else if (attemptCount > 0) {
      status = "needs_review";
    }

    return {
      concept,
      status,
      accuracy,
      attemptCount,
      independentAttemptCount: currentAttempts.length,
      independentIncorrectCount: currentAttempts.filter(a => !a.isCorrect).length,
      assistedAttemptCount: cAttempts.filter(a => !isIndependentAttempt(a)).length,
      correctCount,
      lastAttemptAt: lastAttempt?.createdAt || null,
      lastVerifiedAt: lastVerified?.createdAt || null,
      recentlyVerified,
      externalStatus: ext?.status || null,
      activeRecheck,
      openMistakesCount,
    };
  });

  const totalConcepts = conceptStatuses.length;
  const demonstratedCount = conceptStatuses.filter((c) => c.status === "demonstrated").length;
  const recentlyVerifiedCount = conceptStatuses.filter((c) => c.recentlyVerified).length;
  const needsReviewCount = conceptStatuses.filter(
    (c) => c.status === "needs_review" || c.status === "recheck_required"
  ).length;
  const notAssessedCount = conceptStatuses.filter((c) => c.status === "not_assessed").length;

  return {
    completedPercent: progress.percentComplete,
    completedCount: progress.completedCount,
    totalRequired: progress.totalRequired,
    totalConcepts,
    demonstratedCount,
    demonstratedPercent: totalConcepts > 0 ? Math.round((demonstratedCount / totalConcepts) * 100) : 0,
    recentlyVerifiedCount,
    recentlyVerifiedPercent: totalConcepts > 0 ? Math.round((recentlyVerifiedCount / totalConcepts) * 100) : 0,
    needsReviewCount,
    notAssessedCount,
    conceptStatuses,
  };
}

/**
 * Computes confidence calibration vs actual accuracy. Never affects grades.
 */
export function getConfidenceCalibration(state, courseId, studentId = "demo-student") {
  const rated = (state.learningAttempts || []).filter(
    (a) =>
      a.courseId === courseId &&
      a.studentId === studentId &&
      Number.isFinite(a.confidence) && a.confidence >= 0 && a.confidence <= 100 && !a.answerRevealed
  );

  const sampleSize = rated.length;
  if (sampleSize === 0) {
    return {
      sampleSize: 0,
      avgConfidence: null,
      actualAccuracy: null,
      signedGap: null,
      label: "No confidence ratings yet",
      buckets: [],
    };
  }

  const avgConfidence = Math.round(
    rated.reduce((sum, a) => sum + a.confidence, 0) / sampleSize
  );
  const correctCount = rated.filter((a) => a.isCorrect).length;
  const actualAccuracy = Math.round((correctCount / sampleSize) * 100);
  const signedGap = avgConfidence - actualAccuracy;

  let label = "Well calibrated";
  if (sampleSize < 3) {
    label = "Early signal (need 3+ rated checks)";
  } else if (signedGap > 12) {
    label = "Overconfident on recent checks";
  } else if (signedGap < -12) {
    label = "Underconfident (accuracy exceeds expectation)";
  }

  const buckets = [25, 50, 75, 100].map((level) => {
    const items = rated.filter((a) => a.confidence === level);
    return {
      confidence: level,
      count: items.length,
      accuracy:
        items.length > 0
          ? Math.round((items.filter((a) => a.isCorrect).length / items.length) * 100)
          : null,
    };
  });

  return {
    sampleSize,
    avgConfidence,
    actualAccuracy,
    signedGap,
    label,
    buckets,
  };
}

/**
 * Checks whether a struggling concept has weak prerequisites and prepares a Recovery Prep Pack.
 */
export function getPrerequisiteRescue(state, courseId, conceptId, studentId = "demo-student") {
  const understanding = getUnderstandingSummary(state, courseId, studentId);
  const statusById = new Map(understanding.conceptStatuses.map((s) => [s.concept.id, s]));
  const target = statusById.get(conceptId);
  if (!target) return { needed: false, weakPrerequisites: [], diagnosticQuestions: [], recoveryMinutes: 0 };

  const visited = new Set();
  const weakPrerequisites = [];

  function walkPrereqs(id) {
    const node = statusById.get(id);
    if (!node) return;
    for (const prereqId of node.concept.prerequisiteIds || []) {
      if (visited.has(prereqId)) continue;
      visited.add(prereqId);
      const prereqStatus = statusById.get(prereqId);
      if (prereqStatus && prereqStatus.status !== "demonstrated") {
        weakPrerequisites.push({ ...prereqStatus, gapConfidence: prereqStatus.independentIncorrectCount > 0 ? "confirmed" : "suspected" });
      }
      walkPrereqs(prereqId);
    }
  }

  walkPrereqs(conceptId);

  const weakIds = new Set(weakPrerequisites.map((w) => w.concept.id));
  const diagnosticQuestions = (state.conceptQuestions || []).filter(
    (q) => q.courseId === courseId && weakIds.has(q.conceptId)
  );
  const recoveryMinutes = weakPrerequisites.reduce(
    (sum, w) => sum + (w.concept.estimatedRecoveryMinutes || 15),
    0
  );

  return {
    needed: target.status !== "demonstrated" && weakPrerequisites.length > 0,
    targetConcept: target.concept,
    weakPrerequisites,
    diagnosticQuestions,
    recoveryMinutes,
  };
}

/**
 * Builds the Spaced Retention Queue (1d, 3d, 7d, 14d, 30d adaptive intervals).
 */
export function getRetentionQueue(state, courseId, studentId = "demo-student", today = getLearningToday()) {
  const understanding = getUnderstandingSummary(state, courseId, studentId, today);
  const attempts = (state.learningAttempts || []).filter(
    (a) => a.courseId === courseId && a.studentId === studentId
  );
  const questions = (state.conceptQuestions || []).filter((q) => q.courseId === courseId);

  const dueItems = [];
  const upcomingItems = [];

  for (const item of understanding.conceptStatuses) {
    if (item.correctCount === 0) continue;
    const cAttempts = attempts
      .filter((a) => a.conceptId === item.concept.id && parseDateMs(a.createdAt) >= Math.max(0, ...(state.knowledgeRechecks || []).filter(r => r.courseId === courseId && r.conceptId === item.concept.id && r.affectedStudentIds?.includes(studentId)).map(r => parseDateMs(r.createdAt))))
      .sort((a, b) => parseDateMs(a.createdAt) - parseDateMs(b.createdAt));

    let streak = 0;
    for (const att of cAttempts) {
      if (att.isCorrect && isIndependentAttempt(att)) {
        streak = Math.min(RETENTION_INTERVALS_DAYS.length, streak + 1);
      } else {
        streak = 0;
      }
    }

    const intervalDays = RETENTION_INTERVALS_DAYS[Math.max(0, streak - 1)] || 1;
    const lastAt = item.lastAttemptAt || item.lastVerifiedAt;
    const elapsed = diffDays(lastAt, today);
    const latest = cAttempts.at(-1);
    const isDue = elapsed >= intervalDays || latest?.isCorrect === false || (latest && !isIndependentAttempt(latest)) || item.status === "recheck_required";
    const lastQuestionId = cAttempts.at(-1)?.questionId;
    const question =
      questions.find((q) => q.conceptId === item.concept.id && q.id !== lastQuestionId) || questions.find(q => q.conceptId === item.concept.id) || null;

    const entry = {
      concept: item.concept,
      intervalDays,
      daysSinceLast: elapsed,
      dueInDays: Math.max(0, intervalDays - elapsed),
      isDue,
      question,
      lastReviewedAt: lastAt,
      dueDate: addDaysIso(lastAt?.slice(0, 10), intervalDays),
    };

    if (isDue) dueItems.push(entry);
    else upcomingItems.push(entry);
  }

  dueItems.sort((a, b) => b.daysSinceLast - a.daysSinceLast);
  upcomingItems.sort((a, b) => a.dueInDays - b.dueInDays);

  return {
    dueItems,
    upcomingItems,
    totalDue: dueItems.length,
  };
}

/**
 * Deterministic Next Best Action engine with transparent reasoning & dismiss/defer support.
 */
export function getNextBestActions(state, courseId, studentId = "demo-student", today = getLearningToday()) {
  const understanding = getUnderstandingSummary(state, courseId, studentId, today);
  const retention = getRetentionQueue(state, courseId, studentId, today);
  const decisions = state.recommendationDecisions || {};
  const resources = (state.resources || []).filter(
    (r) => r.courseId === courseId && r.status === "published"
  );
  const actions = [];

  // 1. Conceptual correction rechecks
  for (const cs of understanding.conceptStatuses) {
    if (cs.status === "recheck_required" && cs.activeRecheck) {
      actions.push({
        id: `rec-recheck-${cs.activeRecheck.id}`,
        type: "freshness_recheck",
        priority: 1,
        title: `Verify updated concept: ${cs.concept.shortLabel}`,
        reason: cs.activeRecheck.summary || "Your instructor corrected a core concept you studied earlier.",
        estimatedMinutes: 5,
        conceptId: cs.concept.id,
        resourceId: cs.activeRecheck.resourceId,
        targetRoute: `/my-learning?tab=practice&concept=${encodeURIComponent(cs.concept.id)}`,
      });
    }
  }

  // 2. Updated required materials opened at older version
  const recommendationStudent = getCourseStudents(state, courseId).find(student => student.id === studentId);
  for (const res of resources) {
    const studied = recommendationStudent?.completedIds.includes(res.id) || recommendationStudent?.openedIds.includes(res.id);
    if (!studied) continue;
    const rev = (state.revisions || []).find(
      (r) => r.resourceId === res.id && r.reviewRequired && !(studentId === "demo-student" && (state.revisionReviews?.[res.id]?.reviewedRevisionIds || []).includes(r.id))
    );
    if (rev) {
      actions.push({
        id: `rec-rev-${rev.id}`,
        type: "material_revision",
        priority: 2,
        title: `Review Version ${rev.newVersion}: ${res.title}`,
        reason: rev.changeSummary || "Updated academic content affects material you viewed earlier.",
        estimatedMinutes: rev.estimatedReviewMinutes || 6,
        resourceId: res.id,
        targetRoute: `/modules?resource=${res.id}`,
      });
    }
  }

  // 3. Struggling concepts with Prerequisite Rescue
  for (const cs of understanding.conceptStatuses) {
    if (cs.status === "needs_review") {
      const rescue = getPrerequisiteRescue(state, courseId, cs.concept.id, studentId);
      if (rescue.needed) {
        const prereq = rescue.weakPrerequisites[0];
        actions.push({
          id: `rec-rescue-${cs.concept.id}`,
          type: "prerequisite_rescue",
          priority: 3,
          title: `Strengthen ${prereq.concept.shortLabel} before ${cs.concept.shortLabel}`,
          reason: prereq.gapConfidence === "confirmed" ? `Independent checks indicate difficulty with prerequisite ${prereq.concept.shortLabel}.` : `Check ${prereq.concept.shortLabel}, a prerequisite with insufficient evidence; a gap is suspected, not confirmed.`,
          estimatedMinutes: prereq.concept.estimatedRecoveryMinutes || 15,
          conceptId: prereq.concept.id,
          targetRoute: `/my-learning?tab=concepts&concept=${encodeURIComponent(cs.concept.id)}`,
        });
      }
    }
  }

  // 4. Spaced Retention due items
  for (const due of retention.dueItems.slice(0, 2)) {
    actions.push({
      id: `rec-recall-${due.concept.id}`,
      type: "daily_recall",
      priority: 4,
      title: `Quick recall check: ${due.concept.shortLabel}`,
      reason: `${due.daysSinceLast} days since last verification (${due.intervalDays}-day spacing window).`,
      estimatedMinutes: 4,
      conceptId: due.concept.id,
      targetRoute: `/my-learning?tab=practice&concept=${encodeURIComponent(due.concept.id)}`,
    });
  }

  // 5. Pending study plan tasks due soon
  if (studentId === "demo-student") {
    for (const cs of understanding.conceptStatuses) {
      if (cs.externalStatus === "self_assessed" && cs.status !== "demonstrated") actions.push({
        id: `rec-external-${cs.concept.id}`, type: "external_self_check", priority: 5,
        title: `Self-check external learning: ${cs.concept.shortLabel}`,
        reason: "You recorded outside study. An independent check can verify it without marking required material complete.",
        estimatedMinutes: 5, conceptId: cs.concept.id,
        targetRoute: `/my-learning?tab=practice&concept=${encodeURIComponent(cs.concept.id)}`,
      });
    }
  }
  const pendingTasks = (state.studyPlanTasks || [])
    .filter((t) => t.courseId === courseId && (t.studentId ? t.studentId === studentId : studentId === "demo-student") && t.status === "pending")
    .sort((a, b) => parseDateMs(a.dueDate) - parseDateMs(b.dueDate));
  if (pendingTasks[0]) {
    const task = pendingTasks[0];
    actions.push({
      id: `rec-task-${task.id}`,
      type: "study_plan",
      priority: 5,
      title: task.title,
      reason: task.freshnessAdjustedReason
        ? `Rescheduled after deadline change (due ${task.dueDate}).`
        : `Scheduled in your study plan (due ${task.dueDate}).`,
      estimatedMinutes: task.estimatedMinutes || 15,
      conceptId: task.conceptId,
      resourceId: task.resourceId,
      targetRoute: "/study-plan",
    });
  }

  const seenConcepts = new Set();
  return actions.filter((act) => {
    if (act.conceptId && !["study_plan", "material_revision"].includes(act.type)) {
      if (seenConcepts.has(act.conceptId)) return false;
      seenConcepts.add(act.conceptId);
    }
    const dec = decisions[`${studentId}:${courseId}:${act.id}`] || (studentId === "demo-student" ? decisions[act.id] : null);
    if (!dec) return true;
    if (dec.status === "dismissed" || dec.status === "completed") return false;
    if (dec.status === "deferred" && dec.until && parseDateMs(today) < parseDateMs(dec.until)) {
      return false;
    }
    return true;
  });
}

/**
 * Recalculates unlocked, pending study plan tasks when a linked Freshness deadline changes.
 */
export function recalculateStudyPlanOnDeadlineChange(tasks = [], factId, newDueDate, oldDueDate) {
  if (!factId || !newDueDate) return tasks;
  const delta = oldDueDate ? diffDays(oldDueDate, newDueDate) : 0;

  return tasks.map((task) => {
    if (task.sourceFactId !== factId) return task;
    if (task.status === "completed" || task.locked) return task;

    const shiftedScheduled =
      delta !== 0
        ? addDaysIso(task.scheduledDate, delta)
        : task.scheduledDate > newDueDate
        ? addDaysIso(newDueDate, -1)
        : task.scheduledDate;

    return {
      ...task,
      dueDate: newDueDate,
      scheduledDate: shiftedScheduled > newDueDate ? addDaysIso(newDueDate, -1) : shiftedScheduled,
      freshnessAdjustedReason: `Adjusted automatically when deadline moved to ${newDueDate}.`,
    };
  });
}

/**
 * Aggregates Confusion Radar reports with strict minimum-sample privacy protection.
 */
export function getConfusionRadar(state, courseId, minSample = CONFUSION_MIN_SAMPLE) {
  const uniqueReports = new Map();
  for (const report of (state.confusionReports || []).filter(r => r.courseId === courseId)) {
    const key = `${report.resourceId}:${report.studentId}`;
    if (!uniqueReports.has(key) || parseDateMs(report.createdAt) >= parseDateMs(uniqueReports.get(key).createdAt)) uniqueReports.set(key, report);
  }
  const reports = [...uniqueReports.values()];
  const resourcesById = new Map((state.resources || []).map((r) => [r.id, r]));
  const conceptsById = new Map((state.concepts || []).map((c) => [c.id, c]));

  const grouped = new Map();
  for (const rep of reports) {
    if (!grouped.has(rep.resourceId)) grouped.set(rep.resourceId, []);
    grouped.get(rep.resourceId).push(rep);
  }

  const visibleHotspots = [];
  let suppressedResourcesCount = 0;

  for (const [resourceId, items] of grouped.entries()) {
    const total = items.length;
    if (total < minSample) {
      suppressedResourcesCount += 1;
      continue;
    }
    const confusing = items.filter(
      (i) => i.rating === "very_confusing" || i.rating === "somewhat_confusing"
    );
    const veryConfusingCount = items.filter((i) => i.rating === "very_confusing").length;
    const confusingRate = Math.round((confusing.length / total) * 100);
    const resource = resourcesById.get(resourceId);
    const concept = conceptsById.get(items[0]?.conceptId);

    const noteCounts = new Map();
    for (const item of confusing) {
      const note = (item.topicNote || "").trim();
      if (!note) continue;
      noteCounts.set(note, (noteCounts.get(note) || 0) + 1);
    }
    const topTopics = Array.from(noteCounts.entries())
      .filter(([, count]) => count >= minSample)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([topic, count]) => ({ topic, count }));
    const difficultyCategories = ["concept", "example", "notation", "prerequisite", "instructions"]
      .map(category => ({ category, count: confusing.filter(item => item.difficultyCategory === category).length }))
      .filter(item => item.count >= minSample);

    visibleHotspots.push({
      resourceId,
      resourceTitle: resource?.title || "Course material",
      moduleId: resource?.moduleId || items[0]?.moduleId,
      conceptId: concept?.id || items[0]?.conceptId,
      conceptLabel: concept?.shortLabel || "General concept",
      totalResponses: total,
      confusingCount: confusing.length,
      veryConfusingCount,
      confusingRate,
      topTopics,
      difficultyCategories,
    });
  }

  visibleHotspots.sort((a, b) => b.confusingRate - a.confusingRate);

  return {
    visibleHotspots,
    suppressedResourcesCount,
    minSample,
    totalReports: reports.length,
  };
}

/**
 * Classifies an announcement for the student's Personal Impact Inbox without duplicating notifications.
 */
export function getAnnouncementImpact(state, announcement, studentId = "demo-student") {
  if (!announcement) return { badge: "General notice", tone: "neutral", reason: "" };
  const isCorrection =
    announcement.category === "deadline_change" || Boolean(announcement.factChangeId);
  const linkedResIds = announcement.linkedResourceIds || [];
  const hasStudyTask = (state.studyPlanTasks || []).some(
    (t) =>
      t.courseId === announcement.courseId &&
      t.status === "pending" &&
      (linkedResIds.includes(t.resourceId) ||
        (announcement.prepPackId && t.prepPackId === announcement.prepPackId))
  );
  const isAcked = (state.acknowledgedAnnouncementIds || []).includes(announcement.id);
  const hasRecheck = (state.knowledgeRechecks || []).some(
    (r) =>
      r.courseId === announcement.courseId &&
      r.affectedStudentIds?.includes(studentId) &&
      !r.completedByStudentIds?.includes(studentId) &&
      ((announcement.factChangeId && r.factChangeId === announcement.factChangeId) || linkedResIds.includes(r.resourceId))
  );

  if (hasRecheck) {
    return {
      badge: "Action required",
      tone: "warning",
      reason: "Includes a conceptual correction requiring a quick recheck.",
    };
  }
  if (announcement.requiresAcknowledgement && !isAcked) {
    return {
      badge: "Action required",
      tone: "accent",
      reason: "Confirmation requested by your instructor.",
    };
  }
  if (isCorrection || hasStudyTask) {
    return {
      badge: "Affects your study plan",
      tone: "accent",
      reason: "Linked to an active item in your upcoming study plan.",
    };
  }
  if (announcement.category === "material" || announcement.category === "preparation") {
    return {
      badge: "Concept updated",
      tone: "success",
      reason: "Updates materials or preparation for your course concepts.",
    };
  }
  return {
    badge: "General notice",
    tone: "neutral",
    reason: "Course-wide informational update.",
  };
}

/**
 * Computes Professor Learning Insights aggregates across the course cohort.
 */
export function getProfessorLearningInsights(
  state,
  courseId,
  { minAssessed = MIN_ASSESSMENT_THRESHOLD } = {}
) {
  const concepts = (state.concepts || []).filter((c) => c.courseId === courseId);
  const confusion = getConfusionRadar(state, courseId);
  const demoUnderstanding = getUnderstandingSummary(state, courseId, "demo-student");
  const resources = getEligibleCourseResources(state, courseId).publishedResources;
  const links = state.materialConceptLinks || {};
  const students = getCourseStudents(state, courseId);
  const studentIds = new Set(students.map((s) => s.id));
  const studentById = new Map(students.map((s) => [s.id, s]));
  const attempts = (state.learningAttempts || []).filter(
    (a) => a.courseId === courseId && studentIds.has(a.studentId)
  );
  const assessedIds = new Set(attempts.map((a) => a.studentId));
  // Only students with recorded evidence need expensive concept evaluation.
  const summaries = new Map(
    [...assessedIds].map((id) => [id, getUnderstandingSummary(state, courseId, id)])
  );

  const conceptInsights = concepts.map((concept) => {
    const linkedResources = resources.filter((r) => (links[r.id] || []).includes(concept.id));
    const demoStatus = demoUnderstanding.conceptStatuses.find((c) => c.concept.id === concept.id);
    const hotspot = confusion.visibleHotspots.find((h) => h.conceptId === concept.id);
    const materialDenominator = linkedResources.length * students.length;
    const completedCount = students.reduce(
      (sum, student) => sum + linkedResources.filter((r) => student.completedIds.includes(r.id)).length,
      0
    );
    const completionRate = materialDenominator ? Math.round((completedCount / materialDenominator) * 100) : 0;

    const conceptAssessedIds = Array.from(
      new Set(attempts.filter((a) => a.conceptId === concept.id).map((a) => a.studentId))
    );
    const assessedStudents = conceptAssessedIds.length;
    const demonstratedStudents = [...summaries.values()].filter((summary) =>
      summary.conceptStatuses.some((s) => s.concept.id === concept.id && s.status === "demonstrated")
    ).length;

    const assessmentState =
      assessedStudents === 0
        ? "not_assessed"
        : assessedStudents < minAssessed
        ? "insufficient_evidence"
        : "sufficient";
    const hasSufficientEvidence = assessmentState === "sufficient";

    // Comparable population: when sufficient evidence exists, compute demonstratedRate
    // and completionRate over the SAME assessed cohort so denominators are compatible.
    const assessedCohortDenominator = linkedResources.length * assessedStudents;
    const assessedCompletedCount = conceptAssessedIds.reduce((sum, id) => {
      const stu = studentById.get(id);
      if (!stu) return sum;
      return sum + linkedResources.filter((r) => stu.completedIds.includes(r.id)).length;
    }, 0);
    const assessedCompletionRate = assessedCohortDenominator
      ? Math.round((assessedCompletedCount / assessedCohortDenominator) * 100)
      : 0;

    const demonstratedRate = hasSufficientEvidence
      ? Math.round((demonstratedStudents / assessedStudents) * 100)
      : 0;
    const gap = hasSufficientEvidence ? assessedCompletionRate - demonstratedRate : null;

    return {
      concept,
      linkedResourcesCount: linkedResources.length,
      completionRate,
      assessedCompletionRate: hasSufficientEvidence ? assessedCompletionRate : null,
      demonstratedRate,
      demonstratedStudents,
      assessedStudents,
      totalStudents: students.length,
      assessmentCoverage: students.length ? Math.round((assessedStudents / students.length) * 100) : 0,
      assessmentState,
      hasSufficientEvidence,
      minAssessmentThreshold: minAssessed,
      gap,
      confusingRate: hotspot?.confusingRate || 0,
      demoStudentStatus: demoStatus?.status || "not_assessed",
    };
  });

  const avgCompletion =
    conceptInsights.length > 0
      ? Math.round(conceptInsights.reduce((s, c) => s + c.completionRate, 0) / conceptInsights.length)
      : 0;
  const sufficientConcepts = conceptInsights.filter((c) => c.hasSufficientEvidence);
  const hasSufficientCourseEvidence = sufficientConcepts.length > 0;
  const avgUnderstanding = hasSufficientCourseEvidence
    ? Math.round(
        sufficientConcepts.reduce((s, c) => s + c.demonstratedRate, 0) / sufficientConcepts.length
      )
    : 0;
  const completionUnderstandingGap = hasSufficientCourseEvidence
    ? Math.round(
        sufficientConcepts.reduce((s, c) => s + (c.gap ?? 0), 0) / sufficientConcepts.length
      )
    : null;

  return {
    avgCompletion,
    avgUnderstanding,
    hasSufficientCourseEvidence,
    sufficientConceptCount: sufficientConcepts.length,
    minAssessmentThreshold: minAssessed,
    totalStudents: students.length,
    assessedStudents: assessedIds.size,
    assessmentCoverage: students.length ? Math.round((assessedIds.size / students.length) * 100) : 0,
    simulatedStudents: students.filter((s) => !s.isDemoUser).length,
    hasSimulatedData: students.some((s) => !s.isDemoUser),
    completionUnderstandingGap,
    activeHotspotsCount: confusion.visibleHotspots.length,
    interventionsCount: (state.professorInterventions || []).filter((i) => i.courseId === courseId).length,
    conceptInsights,
    confusion,
    interventions: (state.professorInterventions || []).filter((i) => i.courseId === courseId),
  };
}
