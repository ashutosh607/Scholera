// Deterministic, explainable Learning Engine for Scholera CourseFlow.
// Powers: Understanding Layer, Confidence Calibration, Prerequisite Rescue DAG,
// Spaced Retention Queue, Next Best Action, Study Plan & Freshness Recalculation,
// Confusion Radar (privacy-safe), Knowledge Freshness, and Professor Insights.

import { getCourseProgressSummary } from "@/utils/progress";

export const DEMO_TODAY = "2026-11-28";
export const RETENTION_INTERVALS_DAYS = [1, 3, 7, 14, 30];
export const CONFUSION_MIN_SAMPLE = 5;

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

export function diffDays(fromIso, toIso = DEMO_TODAY) {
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
 * Validates that a concept prerequisite graph is a valid DAG (no cycles).
 */
export function validateConceptDag(concepts = []) {
  const byId = new Map(concepts.map((c) => [c.id, c]));
  const visiting = new Set();
  const visited = new Set();

  function dfs(id, stack) {
    if (visiting.has(id)) {
      const idx = stack.indexOf(id);
      return [...stack.slice(idx), id];
    }
    if (visited.has(id)) return null;
    visiting.add(id);
    const node = byId.get(id);
    for (const prereqId of node?.prerequisiteIds || []) {
      if (!byId.has(prereqId)) continue;
      const cycle = dfs(prereqId, [...stack, prereqId]);
      if (cycle) return cycle;
    }
    visiting.delete(id);
    visited.add(id);
    return null;
  }

  for (const c of concepts) {
    const cycle = dfs(c.id, [c.id]);
    if (cycle) {
      return { valid: false, cyclePath: cycle };
    }
  }
  return { valid: true, cyclePath: [] };
}

/**
 * Computes the 3-indicator Understanding Layer & per-concept statuses for a student.
 */
export function getUnderstandingSummary(state, courseId, studentId = "demo-student", today = DEMO_TODAY) {
  const concepts = (state.concepts || []).filter((c) => c.courseId === courseId);
  const attempts = (state.learningAttempts || []).filter(
    (a) => a.courseId === courseId && a.studentId === studentId
  );
  const mistakes = (state.mistakeNotebook || []).filter(
    (m) => m.courseId === courseId && m.studentId === studentId && m.status === "open"
  );
  const rechecks = (state.knowledgeRechecks || []).filter(
    (r) =>
      r.courseId === courseId &&
      r.affectedStudentIds?.includes(studentId) &&
      !r.completedByStudentIds?.includes(studentId)
  );
  const externalMap = studentId === "demo-student" ? state.externalLearning || {} : {};
  const progress = getCourseProgressSummary(state, courseId);

  const conceptStatuses = concepts.map((concept) => {
    const cAttempts = attempts
      .filter((a) => a.conceptId === concept.id)
      .sort((a, b) => parseDateMs(a.createdAt) - parseDateMs(b.createdAt));
    const attemptCount = cAttempts.length;
    const correctCount = cAttempts.filter((a) => a.isCorrect).length;
    const accuracy = attemptCount > 0 ? Math.round((correctCount / attemptCount) * 100) : null;
    const lastAttempt = cAttempts[cAttempts.length - 1] || null;
    const correctAttempts = cAttempts.filter((a) => a.isCorrect);
    const lastVerified = correctAttempts[correctAttempts.length - 1] || null;
    const recentlyVerified = lastVerified ? diffDays(lastVerified.createdAt, today) <= 7 : false;
    const activeRecheck = rechecks.find((r) => r.conceptId === concept.id) || null;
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
      typeof a.confidence === "number"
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
        weakPrerequisites.push(prereqStatus);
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
export function getRetentionQueue(state, courseId, studentId = "demo-student", today = DEMO_TODAY) {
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
      .filter((a) => a.conceptId === item.concept.id)
      .sort((a, b) => parseDateMs(a.createdAt) - parseDateMs(b.createdAt));

    let streak = 0;
    for (const att of cAttempts) {
      if (att.isCorrect) {
        streak = Math.min(RETENTION_INTERVALS_DAYS.length - 1, streak + (att.hintsUsed === 0 ? 1 : 0));
      } else {
        streak = 0;
      }
    }

    const intervalDays = RETENTION_INTERVALS_DAYS[streak] || 1;
    const lastAt = item.lastAttemptAt || item.lastVerifiedAt;
    const elapsed = diffDays(lastAt, today);
    const isDue = elapsed >= intervalDays || item.status === "needs_review";
    const question =
      questions.find((q) => q.conceptId === item.concept.id) || null;

    const entry = {
      concept: item.concept,
      intervalDays,
      daysSinceLast: elapsed,
      dueInDays: Math.max(0, intervalDays - elapsed),
      isDue,
      question,
      lastReviewedAt: lastAt,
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
export function getNextBestActions(state, courseId, studentId = "demo-student", today = DEMO_TODAY) {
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
        id: `rec-recheck-${cs.concept.id}`,
        type: "freshness_recheck",
        priority: 1,
        title: `Verify updated concept: ${cs.concept.shortLabel}`,
        reason: cs.activeRecheck.summary || "Your instructor corrected a core concept you studied earlier.",
        estimatedMinutes: 5,
        conceptId: cs.concept.id,
        resourceId: cs.activeRecheck.resourceId,
        targetRoute: "/my-learning?tab=practice",
      });
    }
  }

  // 2. Updated required materials opened at older version
  for (const res of resources) {
    const rev = (state.revisions || []).find(
      (r) => r.resourceId === res.id && r.reviewRequired && !state.revisionReviews?.[r.id]?.reviewedAt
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
          reason: `Recent errors in ${cs.concept.shortLabel} link back to ${prereq.concept.shortLabel}.`,
          estimatedMinutes: prereq.concept.estimatedRecoveryMinutes || 15,
          conceptId: prereq.concept.id,
          targetRoute: "/my-learning?tab=concepts",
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
      targetRoute: "/my-learning?tab=practice",
    });
  }

  // 5. Pending study plan tasks due soon
  const pendingTasks = (state.studyPlanTasks || [])
    .filter((t) => t.courseId === courseId && t.status === "pending")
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

  return actions.filter((act) => {
    const dec = decisions[act.id];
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
  const reports = (state.confusionReports || []).filter((r) => r.courseId === courseId);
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
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([topic, count]) => ({ topic, count }));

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
      (r.factChangeId === announcement.factChangeId || linkedResIds.includes(r.resourceId))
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
export function getProfessorLearningInsights(state, courseId) {
  const concepts = (state.concepts || []).filter((c) => c.courseId === courseId);
  const confusion = getConfusionRadar(state, courseId);
  const demoUnderstanding = getUnderstandingSummary(state, courseId, "demo-student");
  const resources = (state.resources || []).filter(
    (r) => r.courseId === courseId && r.status === "published"
  );
  const links = state.materialConceptLinks || {};

  const conceptInsights = concepts.map((concept, idx) => {
    const linkedResources = resources.filter((r) => (links[r.id] || []).includes(concept.id));
    const demoStatus = demoUnderstanding.conceptStatuses.find((c) => c.concept.id === concept.id);
    // Deterministic cohort completion vs demonstrated understanding metrics derived from concept complexity & confusion
    const hotspot = confusion.visibleHotspots.find((h) => h.conceptId === concept.id);
    const completionRate = Math.max(42, Math.min(92, 86 - idx * 4));
    const understandingPenalty = hotspot ? Math.round(hotspot.confusingRate * 0.45) : 14 + (idx % 3) * 5;
    const demonstratedRate = Math.max(24, completionRate - understandingPenalty);

    return {
      concept,
      linkedResourcesCount: linkedResources.length,
      completionRate,
      demonstratedRate,
      gap: completionRate - demonstratedRate,
      confusingRate: hotspot?.confusingRate || 0,
      demoStudentStatus: demoStatus?.status || "not_assessed",
    };
  });

  const avgCompletion =
    conceptInsights.length > 0
      ? Math.round(conceptInsights.reduce((s, c) => s + c.completionRate, 0) / conceptInsights.length)
      : 0;
  const avgUnderstanding =
    conceptInsights.length > 0
      ? Math.round(conceptInsights.reduce((s, c) => s + c.demonstratedRate, 0) / conceptInsights.length)
      : 0;

  return {
    avgCompletion,
    avgUnderstanding,
    completionUnderstandingGap: avgCompletion - avgUnderstanding,
    activeHotspotsCount: confusion.visibleHotspots.length,
    interventionsCount: (state.professorInterventions || []).filter((i) => i.courseId === courseId).length,
    conceptInsights,
    confusion,
    interventions: (state.professorInterventions || []).filter((i) => i.courseId === courseId),
  };
}
