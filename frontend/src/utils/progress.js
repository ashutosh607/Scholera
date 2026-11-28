// Shared derived progress, class readiness, announcement, and correction selectors.
// Single source of truth: all statistics derive strictly from live state + course student records.

/**
 * Returns published modules and eligible published resources for a course, deduplicated by id.
 * Excludes drafts, hidden modules, deleted items, and other courses.
 */
export function getEligibleCourseResources(state, courseId) {
  const publishedModules = (state.modules || [])
    .filter((m) => m.courseId === courseId && m.status === "published")
    .sort((a, b) => a.number - b.number);
  const publishedModuleIds = new Set(publishedModules.map((m) => m.id));

  const seenIds = new Set();
  const publishedResources = [];
  for (const res of state.resources || []) {
    if (
      res.courseId === courseId &&
      res.status === "published" &&
      publishedModuleIds.has(res.moduleId) &&
      !seenIds.has(res.id)
    ) {
      seenIds.add(res.id);
      publishedResources.push(res);
    }
  }

  return {
    publishedModules,
    publishedResources,
    requiredResources: publishedResources.filter((r) => Boolean(r.required)),
  };
}

/**
 * Combines the live interactive demo student's records with the 199 course-scoped simulated peers.
 * Never mixes another course's students; demo-student appears exactly once when enrolledCount >= 1.
 */
export function getCourseStudents(state, courseId) {
  const course = (state.courses || []).find((c) => c.id === courseId);
  const enrolledTarget = course?.enrolledCount ?? 200;
  const { publishedResources } = getEligibleCourseResources(state, courseId);
  const courseResourceIdSet = new Set(publishedResources.map((r) => r.id));

  const demoAccessForCourse = (state.accessRecords || []).filter(
    (acc) => acc.studentId === "demo-student" && courseResourceIdSet.has(acc.resourceId)
  );
  const demoOpenedIds = Array.from(new Set(demoAccessForCourse.map((acc) => acc.resourceId)));
  const demoCompletedIds = Array.from(
    new Set((state.completedResourceIds || []).filter((id) => courseResourceIdSet.has(id)))
  );

  const demoPriorDownloads = {};
  for (const acc of demoAccessForCourse) {
    if (acc.action !== "downloadRequested") continue;
    const prev = demoPriorDownloads[acc.resourceId];
    if (!prev || new Date(acc.at) > new Date(prev.at)) {
      demoPriorDownloads[acc.resourceId] = {
        at: acc.at,
        fileVersion: acc.fileVersion || 1,
        factRevisions: acc.factRevisions || {},
      };
    }
  }

  const courseAnnouncementIds = new Set(
    (state.announcements || [])
      .filter((a) => a.courseId === courseId && a.status === "published")
      .map((a) => a.id)
  );
  const demoAnnOpenedIds = Array.from(
    new Set([
      ...(state.announcementOpens || []).filter((id) => courseAnnouncementIds.has(id)),
      ...(state.readAnnouncementIds || []).filter((id) => courseAnnouncementIds.has(id)),
    ])
  );
  const demoAnnAckIds = Array.from(
    new Set((state.acknowledgedAnnouncementIds || []).filter((id) => courseAnnouncementIds.has(id)))
  );

  const courseChangeIds = new Set(
    (state.factChanges || [])
      .filter((ch) => (state.facts || []).some((f) => f.id === ch.factId && f.courseId === courseId))
      .map((ch) => ch.id)
  );
  const demoCorrectionAcks = {};
  for (const [chgId, info] of Object.entries(state.acknowledgedCorrections || {})) {
    if (courseChangeIds.has(chgId)) demoCorrectionAcks[chgId] = info;
  }

  const demoStudent = {
    id: "demo-student",
    displayId: `${courseId.toUpperCase()}-001`,
    name: "Aarav Sharma (You · Demo)",
    courseId,
    isDemoUser: true,
    completedIds: demoCompletedIds,
    completedMeta: state.completedResourceMeta || {},
    openedIds: demoOpenedIds,
    accessRecords: demoAccessForCourse,
    priorDownloadIds: demoPriorDownloads,
    announcementOpenedIds: demoAnnOpenedIds,
    announcementAckIds: demoAnnAckIds,
    acknowledgedCorrections: demoCorrectionAcks,
  };

  const peers = (state.simulatedStudents || [])
    .filter((s) => s.courseId === courseId && s.id !== "demo-student")
    .slice(0, Math.max(0, enrolledTarget - 1))
    .map((peer) => ({
      ...peer,
      completedIds: peer.completedIds.filter((id) => courseResourceIdSet.has(id)),
      openedIds: peer.openedIds.filter((id) => courseResourceIdSet.has(id)),
    }));

  return [demoStudent, ...peers];
}

/**
 * Resolves a single resource's progress status for the interactive demo student (or given student).
 */
export function getResourceStudyState(resource, studentRecord) {
  if (!resource || !studentRecord) {
    return {
      status: "unopened",
      label: "Not yet opened",
      firstOpenedAt: null,
      lastOpenedAt: null,
      completedAt: null,
      completedVersion: null,
      updatedSinceCompletion: false,
    };
  }

  const isCompleted = studentRecord.completedIds.includes(resource.id);
  const isOpened = studentRecord.openedIds.includes(resource.id);
  const meta = studentRecord.completedMeta?.[resource.id] || null;
  const completedVersion = meta?.completedVersion ?? (isCompleted ? 1 : null);
  const updatedSinceCompletion = Boolean(
    isCompleted && completedVersion && (resource.version || 1) > completedVersion
  );

  const accessList = (studentRecord.accessRecords || [])
    .filter((a) => a.resourceId === resource.id)
    .sort((a, b) => new Date(a.at) - new Date(b.at));

  const firstOpenedAt = accessList[0]?.at || null;
  const lastOpenedAt = accessList.at(-1)?.at || null;

  return {
    status: isCompleted ? "completed" : isOpened ? "opened" : "unopened",
    label: isCompleted
      ? "Marked complete"
      : isOpened
      ? "Opened, not marked complete"
      : "Not yet opened",
    firstOpenedAt,
    lastOpenedAt,
    completedAt: meta?.completedAt || null,
    completedVersion,
    updatedSinceCompletion,
  };
}

/** Computes progress counts + remaining estimated time across any deduplicated list of required resources. */
export function computeRequiredProgress(requiredResources, studentRecord) {
  const uniqueMap = new Map();
  for (const r of requiredResources || []) {
    if (r && !uniqueMap.has(r.id)) uniqueMap.set(r.id, r);
  }
  const uniqueRequired = Array.from(uniqueMap.values());
  const totalRequired = uniqueRequired.length;

  if (totalRequired === 0) {
    return {
      emptyDenominator: true,
      emptyLabel: "No required materials yet.",
      totalRequired: 0,
      completedCount: 0,
      openedIncompleteCount: 0,
      notOpenedCount: 0,
      remainingCount: 0,
      percentComplete: 0,
      remainingMinutes: 0,
      hasMissingTimeEstimates: false,
      unfinishedResources: [],
      completedResources: [],
      updatedSinceCompletionResources: [],
    };
  }

  const completedSet = new Set(studentRecord?.completedIds || []);
  const openedSet = new Set(studentRecord?.openedIds || []);

  let completedCount = 0;
  let openedIncompleteCount = 0;
  let notOpenedCount = 0;
  let remainingMinutes = 0;
  let hasMissingTimeEstimates = false;

  const unfinishedResources = [];
  const completedResources = [];
  const updatedSinceCompletionResources = [];

  for (const res of uniqueRequired) {
    if (completedSet.has(res.id)) {
      completedCount += 1;
      completedResources.push(res);
      const study = getResourceStudyState(res, studentRecord);
      if (study.updatedSinceCompletion) updatedSinceCompletionResources.push(res);
    } else {
      unfinishedResources.push(res);
      if (typeof res.estimatedMinutes === "number" && res.estimatedMinutes > 0) {
        remainingMinutes += res.estimatedMinutes;
      } else {
        hasMissingTimeEstimates = true;
      }
      if (openedSet.has(res.id)) {
        openedIncompleteCount += 1;
      } else {
        notOpenedCount += 1;
      }
    }
  }

  const percentComplete = Math.min(100, Math.round((completedCount / totalRequired) * 100));

  return {
    emptyDenominator: false,
    emptyLabel: "",
    totalRequired,
    completedCount,
    openedIncompleteCount,
    notOpenedCount,
    remainingCount: totalRequired - completedCount,
    percentComplete,
    remainingMinutes,
    hasMissingTimeEstimates,
    unfinishedResources,
    completedResources,
    updatedSinceCompletionResources,
  };
}

export function getCourseProgressSummary(state, courseId, studentRecord = null) {
  const { requiredResources } = getEligibleCourseResources(state, courseId);
  const demoStudent = studentRecord || getCourseStudents(state, courseId)[0];
  const base = computeRequiredProgress(requiredResources, demoStudent);
  const newlyAddedRequiredCount = requiredResources.filter((r) => Boolean(r.addedAfterSeed)).length;

  return {
    ...base,
    newlyAddedRequiredCount,
  };
}

export function getModuleProgressSummary(state, courseId, moduleId, studentRecord = null) {
  const { requiredResources } = getEligibleCourseResources(state, courseId);
  const modRequired = requiredResources.filter((r) => r.moduleId === moduleId);
  const demoStudent = studentRecord || getCourseStudents(state, courseId)[0];
  return computeRequiredProgress(modRequired, demoStudent);
}

export function getPrepPackProgressSummary(state, prepPack, studentRecord = null) {
  if (!prepPack) {
    return computeRequiredProgress([], null);
  }
  const { publishedResources } = getEligibleCourseResources(state, prepPack.courseId);
  const pubMap = new Map(publishedResources.map((r) => [r.id, r]));

  const reqIds = prepPack.requiredResourceIds || [];
  const requiredInPack = reqIds.map((id) => pubMap.get(id)).filter(Boolean);
  const reqIdSet = new Set(requiredInPack.map((r) => r.id));

  const optionalInPack = (prepPack.resourceIds || [])
    .filter((id) => !reqIdSet.has(id))
    .map((id) => pubMap.get(id))
    .filter(Boolean);

  const demoStudent = studentRecord || getCourseStudents(state, prepPack.courseId)[0];
  const base = computeRequiredProgress(requiredInPack, demoStudent);
  const completedOptionalCount = optionalInPack.filter((r) =>
    (demoStudent?.completedIds || []).includes(r.id)
  ).length;

  return {
    ...base,
    requiredResources: requiredInPack,
    optionalResources: optionalInPack,
    completedOptionalCount,
    allRequiredComplete: !base.emptyDenominator && base.completedCount === base.totalRequired,
    nextUnfinishedResource: base.unfinishedResources[0] || null,
  };
}

/**
 * Calculates mutually exclusive Professor Class Readiness across all enrolled students
 * for either a Prep Pack (`targetType === "prepPack"`) or a Module (`targetType === "module"`).
 */
export function getClassReadinessSummary({
  students,
  targetResources = [],
  courseId,
}) {
  const seen = new Set();
  const requiredTargets = [];
  for (const r of targetResources) {
    if (r && r.courseId === courseId && r.status === "published" && r.required && !seen.has(r.id)) {
      seen.add(r.id);
      requiredTargets.push(r);
    }
  }

  const totalStudents = students.length;
  const targetCount = requiredTargets.length;

  if (targetCount === 0) {
    return {
      emptyDenominator: true,
      emptyLabel: "No required materials yet.",
      totalStudents,
      completeCount: 0,
      partialCount: 0,
      noneCount: 0,
      completePercent: 0,
      resourceBreakdown: [],
      studentRows: students.map((s) => ({
        student: s,
        completedCount: 0,
        remainingCount: 0,
        totalRequired: 0,
        status: "none",
      })),
    };
  }

  const targetIds = requiredTargets.map((r) => r.id);
  const targetIdSet = new Set(targetIds);
  const resourceHitCounts = new Map(targetIds.map((id) => [id, 0]));

  let completeCount = 0;
  let partialCount = 0;
  let noneCount = 0;

  const studentRows = students.map((student) => {
    let matched = 0;
    const completedSet = new Set(student.completedIds || []);
    for (const id of targetIdSet) {
      if (completedSet.has(id)) {
        matched += 1;
        resourceHitCounts.set(id, (resourceHitCounts.get(id) || 0) + 1);
      }
    }

    let status = "none";
    if (matched >= targetCount) {
      status = "complete";
      completeCount += 1;
    } else if (matched > 0) {
      status = "partial";
      partialCount += 1;
    } else {
      noneCount += 1;
    }

    return {
      student,
      completedCount: matched,
      remainingCount: targetCount - matched,
      totalRequired: targetCount,
      status,
    };
  });

  const resourceBreakdown = requiredTargets.map((res) => {
    const count = resourceHitCounts.get(res.id) || 0;
    return {
      resource: res,
      completedCount: count,
      totalStudents,
      percent: totalStudents > 0 ? Math.round((count / totalStudents) * 100) : 0,
    };
  });

  return {
    emptyDenominator: false,
    emptyLabel: "",
    totalStudents,
    completeCount,
    partialCount,
    noneCount,
    completePercent: totalStudents > 0 ? Math.round((completeCount / totalStudents) * 100) : 0,
    resourceBreakdown,
    studentRows,
  };
}

/** Derives published announcement engagement metrics without inflating duplicate opens. */
export function getAnnouncementStats(announcement, students, state) {
  const totalStudents = students.length;
  const isPublished = announcement.status === "published";

  if (!isPublished || totalStudents === 0) {
    return {
      isPublished,
      audienceCount: totalStudents,
      uniqueOpenCount: 0,
      acknowledgedCount: 0,
      prepPackReadiness: null,
    };
  }

  let uniqueOpenCount = 0;
  let acknowledgedCount = 0;

  for (const s of students) {
    if (s.announcementOpenedIds?.includes(announcement.id)) {
      uniqueOpenCount += 1;
    }
    if (announcement.requiresAcknowledgement && s.announcementAckIds?.includes(announcement.id)) {
      acknowledgedCount += 1;
    }
  }

  let prepPackReadiness = null;
  if (announcement.prepPackId) {
    const pack = (state.prepPacks || []).find((p) => p.id === announcement.prepPackId);
    if (pack) {
      const { publishedResources } = getEligibleCourseResources(state, pack.courseId);
      const packReqSet = new Set(pack.requiredResourceIds || []);
      const packTargets = publishedResources.filter((r) => packReqSet.has(r.id));
      prepPackReadiness = getClassReadinessSummary({
        students,
        targetResources: packTargets,
        courseId: pack.courseId,
      });
    }
  }

  return {
    isPublished,
    audienceCount: totalStudents,
    uniqueOpenCount,
    acknowledgedCount,
    prepPackReadiness,
  };
}

/** Derives revision-specific Freshness Layer correction acknowledgement & pre-correction download counts. */
export function getCorrectionAckStats(factChange, fact, linkedResourceIds = [], students = []) {
  const totalStudents = students.length;
  if (!factChange || totalStudents === 0) {
    return {
      totalStudents,
      acknowledgedCount: 0,
      notAcknowledgedCount: totalStudents,
      priorDownloadCount: 0,
      acknowledgedStudents: [],
      notAcknowledgedStudents: students,
      priorDownloadStudents: [],
    };
  }

  const changeTime = new Date(factChange.publishedAt).getTime();
  const acknowledgedStudents = [];
  const notAcknowledgedStudents = [];
  const priorDownloadStudents = [];

  for (const student of students) {
    const ackEntry = student.acknowledgedCorrections?.[factChange.id];
    if (ackEntry) {
      acknowledgedStudents.push(student);
    } else {
      notAcknowledgedStudents.push(student);
    }

    const hasPreCorrectionDownload = linkedResourceIds.some((resId) => {
      const dl = student.priorDownloadIds?.[resId];
      if (!dl) return false;
      const recordedRev = dl.factRevisions?.[fact?.id];
      if (typeof recordedRev === "number" && recordedRev < factChange.revision) return true;
      return new Date(dl.at).getTime() < changeTime;
    });
    if (hasPreCorrectionDownload) {
      priorDownloadStudents.push(student);
    }
  }

  return {
    totalStudents,
    acknowledgedCount: acknowledgedStudents.length,
    notAcknowledgedCount: notAcknowledgedStudents.length,
    priorDownloadCount: priorDownloadStudents.length,
    acknowledgedStudents,
    notAcknowledgedStudents,
    priorDownloadStudents,
  };
}
