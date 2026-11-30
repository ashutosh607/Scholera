// Pure selectors and helpers for the Academic Learning Repair System:
// Revision Delta, Student Learning Repair Loop, Professor Clarification Workspace,
// Personal Revision Queue, Publishing Health Check, and Time-Budget Study Mode.

export const REVISION_CHANGE_TYPES = [
  {
    key: "conceptual",
    label: "Significant conceptual correction",
    description: "Corrects an incorrect rule, formula or explanation. Requests targeted independent rechecks from affected learners.",
    defaultReviewRequired: true,
  },
  {
    key: "minor",
    label: "Minor formatting or typo fix",
    description: "Typos, layout cleanup, or small wording fixes that do not change core concepts.",
    defaultReviewRequired: false,
  },
  {
    key: "academic",
    label: "Academic content update",
    description: "Clarified proofs, fixed examples, added diagrams, or updated code explanations.",
    defaultReviewRequired: true,
  },
  {
    key: "major",
    label: "Major revision or replacement",
    description: "Substantially rewritten sections, changed problem sets, or restructured material.",
    defaultReviewRequired: true,
  },
];

export const DIFFICULTY_CATEGORIES = [
  { key: "concept", label: "Concept clarification" },
  { key: "instructions", label: "Unclear instructions" },
  { key: "material_error", label: "Possible material error" },
  { key: "accessibility", label: "Resource accessibility problem" },
  { key: "general", label: "General course question" },
];

export const LEGACY_CATEGORY_LABELS = {
  example: "Confusing example or proof",
  missing_prereq: "Missing prerequisite or step",
  technical: "File, notation, or code issue",
};

export function getDifficultyCategoryLabel(key) {
  return (
    DIFFICULTY_CATEGORIES.find((c) => c.key === key)?.label ||
    LEGACY_CATEGORY_LABELS[key] ||
    "Concept clarification"
  );
}

export const CLARIFICATION_STATUS_META = {
  awaiting_response: {
    key: "awaiting_response",
    label: "Awaiting response",
    tone: "amber",
  },
  under_review: {
    key: "under_review",
    label: "Under review",
    tone: "mist",
  },
  answered: {
    key: "answered",
    label: "Answered",
    tone: "mist",
  },
  followup_needed: {
    key: "followup_needed",
    label: "Follow-up needed",
    tone: "amber",
  },
  resolved: {
    key: "resolved",
    label: "Resolved",
    tone: "success",
  },
  withdrawn: {
    key: "withdrawn",
    label: "Withdrawn",
    tone: "muted",
  },
};

export function normalizeThreadStatus(rawStatus = "awaiting_response") {
  if (rawStatus === "open") return "awaiting_response";
  if (rawStatus === "addressed") return "answered";
  if (CLARIFICATION_STATUS_META[rawStatus]) return rawStatus;
  return "awaiting_response";
}

export const UNDERSTANDING_OPTIONS = [
  { key: "understood", label: "I understand it" },
  { key: "review", label: "I need to review it" },
  { key: "clarification", label: "I need clarification" },
];

export const FOLLOWUP_OPTIONS = [
  { key: "resolved", label: "Yes, my difficulty is resolved" },
  { key: "partial", label: "Partially — I need more review" },
  { key: "still_needs_help", label: "I still need help" },
];

export function getAnchorGuideForFormat(formatKey = "pdf") {
  switch (formatKey) {
    case "pdf":
    case "doc":
      return {
        label: "Changed pages or sections",
        placeholder: "e.g., Pages 4–6, Section 2.3 (Rotation proof)",
        shortNoun: "pages / sections",
      };
    case "slides":
      return {
        label: "Changed slide numbers or topics",
        placeholder: "e.g., Slides 11–14 (Balance factor invariants)",
        shortNoun: "slides",
      };
    case "video":
    case "audio":
      return {
        label: "Changed timestamps or segments",
        placeholder: "e.g., 08:20–12:45 (Double rotation walkthrough)",
        shortNoun: "timestamps",
      };
    case "code":
    case "notebook":
      return {
        label: "Changed functions, cells, or sections",
        placeholder: "e.g., rotateLeft() lines 42–68, Cell 4",
        shortNoun: "code sections",
      };
    default:
      return {
        label: "Changed sections or parts",
        placeholder: "e.g., Part 2, Question 3",
        shortNoun: "sections",
      };
  }
}

export function parseChangedSectionsInput(raw = "") {
  return String(raw || "")
    .split(/[\n,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Computes Revision Delta state for a resource relative to a student's completedVersion and revisionReviews.
 * Handles multi-revision gaps (e.g. student completed v1, resource is now v3) by aggregating v2 + v3.
 */
export function getResourceRevisionDelta(resource, state) {
  if (!resource) {
    return {
      revisions: [],
      latestRevision: null,
      revisionsSinceCompletion: [],
      hasCumulativeDelta: false,
      changedSections: [],
      summaryLines: [],
      estimatedReviewMinutes: 0,
      reviewRequired: false,
      reviewInstructions: "",
      hasReviewedLatest: false,
      needsTargetedReview: false,
      completedVersion: null,
    };
  }

  const allRevisions = (state?.revisions || [])
    .filter((rev) => rev.resourceId === resource.id)
    .sort((a, b) => (a.newVersion || 0) - (b.newVersion || 0));

  const latestRevision = allRevisions.at(-1) || null;
  const completedIds = state?.completedResourceIds || [];
  const isCompleted = completedIds.includes(resource.id);
  const completedMeta = state?.completedResourceMeta?.[resource.id] || null;
  const completedVersion = isCompleted ? completedMeta?.completedVersion ?? 1 : null;

  const reviewRecord = state?.revisionReviews?.[resource.id] || null;
  const currentVersion = resource.version || 1;
  const hasReviewedLatest = Boolean(
    reviewRecord && (reviewRecord.reviewedVersion || 0) >= currentVersion
  );

  // Determine which revisions apply since the student completed the resource
  let relevantRevisions = [];
  if (isCompleted && completedVersion && currentVersion > completedVersion) {
    relevantRevisions = allRevisions.filter((rev) => (rev.newVersion || 0) > completedVersion);
    if (relevantRevisions.length === 0) {
      // Fallback for legacy v2+ files replaced before structured revisions existed
      relevantRevisions = [
        {
          id: `legacy-rev-${resource.id}-v${currentVersion}`,
          resourceId: resource.id,
          previousVersion: completedVersion,
          newVersion: currentVersion,
          changeType: "academic",
          changeSummary: resource.versionNote || `Updated to Version ${currentVersion}.`,
          changedSections: [],
          estimatedReviewMinutes: Math.min(15, resource.estimatedMinutes || 10),
          reviewRequired: true,
          reviewInstructions: "",
          publishedAt: resource.updatedAt,
        },
      ];
    }
  } else if (latestRevision) {
    relevantRevisions = [latestRevision];
  }

  const changedSections = [];
  const seenSections = new Set();
  for (const rev of relevantRevisions) {
    for (const sec of rev.changedSections || []) {
      const norm = sec.trim();
      if (norm && !seenSections.has(norm.toLowerCase())) {
        seenSections.add(norm.toLowerCase());
        changedSections.push(norm);
      }
    }
  }

  const summaryLines = relevantRevisions
    .map((rev) => ({
      version: rev.newVersion,
      previousVersion: rev.previousVersion,
      changeType: rev.changeType || "academic",
      summary: rev.changeSummary || "",
      publishedAt: rev.publishedAt,
      reviewRequired: Boolean(rev.reviewRequired),
      estimatedReviewMinutes: Number(rev.estimatedReviewMinutes || 0),
    }))
    .filter((item) => item.summary);

  const estimatedReviewMinutes = relevantRevisions.reduce(
    (sum, rev) => sum + Math.max(0, Number(rev.estimatedReviewMinutes || 0)),
    0
  );
  const reviewRequired = relevantRevisions.some((rev) => Boolean(rev.reviewRequired));
  const reviewInstructions =
    relevantRevisions
      .map((rev) => rev.reviewInstructions)
      .filter(Boolean)
      .at(-1) || "";

  const hasCumulativeDelta = Boolean(
    isCompleted && completedVersion && currentVersion > completedVersion
  );

  const needsTargetedReview = Boolean(
    hasCumulativeDelta && !hasReviewedLatest && (reviewRequired || relevantRevisions.some((r) => r.changeType !== "minor"))
  );

  return {
    revisions: allRevisions,
    latestRevision,
    revisionsSinceCompletion: hasCumulativeDelta ? relevantRevisions : [],
    hasCumulativeDelta,
    changedSections,
    summaryLines,
    estimatedReviewMinutes: estimatedReviewMinutes || (hasCumulativeDelta ? 5 : 0),
    reviewRequired,
    reviewInstructions,
    hasReviewedLatest,
    needsTargetedReview,
    completedVersion,
  };
}

export function normalizeLocationKey(location = "") {
  return String(location || "general")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[^\w\s\-.:]/g, "");
}

/**
 * Deterministic grouping of student difficulty reports for Professor Clarification Workspace.
 * Keyed by (courseId, resourceId, resourceVersion, normalizedLocation, category) unless explicitly grouped/merged.
 */
export function groupDifficultyReports(state, courseId, options = {}) {
  const { includeResolved = true, resourceIdFilter = "" } = options;
  const resourcesById = new Map((state?.resources || []).map((r) => [r.id, r]));
  const modulesById = new Map((state?.modules || []).map((m) => [m.id, m]));
  const groupOverrides = state?.issueGroups || {};
  const clarifications = state?.clarifications || [];
  const followups = state?.clarificationFollowups || [];

  const activeReports = (state?.difficultyReports || []).filter((rep) => {
    if (rep.courseId !== courseId) return false;
    if (rep.status === "withdrawn") return false;
    if (resourceIdFilter && rep.resourceId !== resourceIdFilter) return false;
    return true;
  });

  const groupsMap = new Map();

  for (const rep of activeReports) {
    const resource = resourcesById.get(rep.resourceId) || null;
    const mod = resource ? modulesById.get(resource.moduleId) || null : null;
    const normLoc = normalizeLocationKey(rep.location || "General");
    const defaultKey = `${rep.courseId}::${rep.resourceId}::v${rep.resourceVersion || 1}::${normLoc}::${rep.category || "concept"}`;
    const key = rep.groupId || defaultKey;

    if (!groupsMap.has(key)) {
      const override = groupOverrides[key] || {};
      const catLabel = getDifficultyCategoryLabel(override.category || rep.category);
      groupsMap.set(key, {
        id: key,
        courseId: rep.courseId,
        resourceId: rep.resourceId,
        resource,
        module: mod,
        resourceVersion: rep.resourceVersion || resource?.version || 1,
        isCurrentVersion: (resource?.version || 1) === (rep.resourceVersion || 1),
        location: override.location || rep.location || "General",
        category: override.category || rep.category || "concept",
        categoryLabel: catLabel,
        title:
          override.title ||
          `${resource?.title || "General course question"} — ${override.location || rep.location || catLabel}`,
        priority: override.priority || "auto",
        status: override.status || "open",
        reports: [],
        studentIds: new Set(),
        latestAt: rep.createdAt,
      });
    }

    const grp = groupsMap.get(key);
    grp.reports.push(rep);
    grp.studentIds.add(rep.studentId || "anonymous");
    if (new Date(rep.createdAt) > new Date(grp.latestAt)) {
      grp.latestAt = rep.createdAt;
    }
  }

  const groups = Array.from(groupsMap.values()).map((grp) => {
    const uniqueStudentCount = grp.studentIds.size;
    const reportCount = grp.reports.length;
    const linkedClarification =
      clarifications.find(
        (c) =>
          c.courseId === courseId &&
          (c.issueGroupId === grp.id ||
            (c.resourceId === grp.resourceId &&
              normalizeLocationKey(c.location) === normalizeLocationKey(grp.location)))
      ) || null;

    const clarificationFollowups = linkedClarification
      ? followups.filter((f) => f.clarificationId === linkedClarification.id)
      : [];
    const resolvedCount = clarificationFollowups.filter((f) => f.outcome === "resolved").length;
    const partialCount = clarificationFollowups.filter((f) => f.outcome === "partial").length;
    const stillNeedsHelpCount = clarificationFollowups.filter(
      (f) => f.outcome === "still_needs_help"
    ).length;

    const computedStatus =
      grp.status === "resolved" || linkedClarification?.status === "published"
        ? "addressed"
        : "open";

    const autoPriority =
      uniqueStudentCount >= 10 ? "high" : uniqueStudentCount >= 3 ? "medium" : "low";

    return {
      id: grp.id,
      courseId: grp.courseId,
      resourceId: grp.resourceId,
      resource: grp.resource,
      module: grp.module,
      resourceVersion: grp.resourceVersion,
      isCurrentVersion: grp.isCurrentVersion,
      location: grp.location,
      category: grp.category,
      categoryLabel: grp.categoryLabel,
      title: grp.title,
      priority: grp.priority === "auto" ? autoPriority : grp.priority,
      status: computedStatus,
      reports: grp.reports.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
      studentIds: Array.from(grp.studentIds),
      reportCount,
      uniqueStudentCount,
      latestAt: grp.latestAt,
      linkedClarification,
      followupStats: {
        total: clarificationFollowups.length,
        resolved: resolvedCount,
        partial: partialCount,
        stillNeedsHelp: stillNeedsHelpCount,
      },
    };
  });

  const filtered = includeResolved ? groups : groups.filter((g) => g.status !== "addressed");
  const priorityWeight = { high: 3, medium: 2, low: 1 };

  return filtered.sort((a, b) => {
    if (a.status !== b.status) return a.status === "open" ? -1 : 1;
    if (b.uniqueStudentCount !== a.uniqueStudentCount) {
      return b.uniqueStudentCount - a.uniqueStudentCount;
    }
    return (priorityWeight[b.priority] || 1) - (priorityWeight[a.priority] || 1);
  });
}

/**
 * Returns professor-published clarifications for a resource.
 * Strictly excludes private student report notes so student privacy is preserved.
 */
export function getPublishedClarificationsForResource(state, resourceId) {
  const resource = (state?.resources || []).find((r) => r.id === resourceId);
  const currentVersion = resource?.version || 1;
  return (state?.clarifications || [])
    .filter((c) => c.resourceId === resourceId && c.status === "published")
    .map((c) => ({
      id: c.id,
      courseId: c.courseId,
      resourceId: c.resourceId,
      resourceVersion: c.resourceVersion || 1,
      isSuperseded: Boolean(c.supersededByVersion && c.supersededByVersion > (c.resourceVersion || 1)) ||
        currentVersion > (c.resourceVersion || 1),
      supersededByVersion: c.supersededByVersion || (currentVersion > (c.resourceVersion || 1) ? currentVersion : null),
      title: c.title,
      location: c.location,
      category: c.category,
      explanation: c.explanation,
      linkedResourceIds: c.linkedResourceIds || [],
      announcementId: c.announcementId || null,
      selfCheck: c.selfCheck || null,
      publishedAt: c.publishedAt,
      updatedAt: c.updatedAt,
    }))
    .sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));
}

/**
 * Deduplicated Personal Revision Queue for a student in a course.
 * Combines:
 *  - Required or academic Revision Deltas after completion (not yet reviewed)
 *  - Published clarifications on resources the student marked for review/clarification or opened
 *  - Resources marked "I need to review it"
 * Excludes items dismissed voluntarily by the student (without touching official completion state).
 */
export function buildPersonalRevisionQueue(state, courseId) {
  const dismissed = new Set(state?.dismissedRevisionIds || []);
  const resources = (state?.resources || []).filter(
    (r) => r.courseId === courseId && r.status === "published"
  );
  const modulesById = new Map((state?.modules || []).map((m) => [m.id, m]));
  const followupsByClarification = new Map();
  for (const f of state?.clarificationFollowups || []) {
    if (f.studentId === "demo-student") {
      followupsByClarification.set(f.clarificationId, f);
    }
  }

  const items = [];
  const seenKeys = new Set();

  for (const res of resources) {
    const mod = modulesById.get(res.moduleId);
    if (!mod || mod.status !== "published") continue;

    const delta = getResourceRevisionDelta(res, state);
    const revQueueId = `rev-delta-${res.id}-v${res.version || 1}`;
    if (delta.hasCumulativeDelta && !delta.hasReviewedLatest && !dismissed.has(revQueueId)) {
      seenKeys.add(`resource:${res.id}`);
      items.push({
        id: revQueueId,
        kind: "revision_delta",
        kindLabel: delta.reviewRequired ? "Required revision review" : "Updated since completion",
        resource: res,
        module: mod,
        title: res.title,
        detail:
          delta.summaryLines.at(-1)?.summary ||
          `Updated from v${delta.completedVersion} to v${res.version}`,
        changedSections: delta.changedSections,
        estimatedMinutes: delta.estimatedReviewMinutes || 5,
        required: delta.reviewRequired,
        updatedAt: res.updatedAt,
      });
    }

    // Clarifications needing follow-up
    const clarifications = getPublishedClarificationsForResource(state, res.id);
    const hasStudentReport = (state?.difficultyReports || []).some(
      (rep) =>
        rep.studentId === "demo-student" &&
        rep.resourceId === res.id &&
        rep.status !== "withdrawn"
    );
    const understanding = state?.studentUnderstanding?.[res.id]?.status;
    for (const clr of clarifications) {
      if (clr.isSuperseded) continue;
      const followup = followupsByClarification.get(clr.id);
      const clrQueueId = `clr-followup-${clr.id}`;
      if (
        (!followup || followup.outcome !== "resolved") &&
        (hasStudentReport || understanding === "clarification" || understanding === "review") &&
        !dismissed.has(clrQueueId)
      ) {
        seenKeys.add(`clarification:${clr.id}`);
        items.push({
          id: clrQueueId,
          kind: "clarification_followup",
          kindLabel: "Professor explanation posted",
          resource: res,
          module: mod,
          clarification: clr,
          title: clr.title || `${res.title} — Clarification`,
          detail: clr.location ? `Covers ${clr.location}` : "Review the explanation and confirm if it helped.",
          changedSections: clr.location ? [clr.location] : [],
          estimatedMinutes: 5,
          required: false,
          updatedAt: clr.publishedAt,
        });
      }
    }

    // Self-flagged "I need to review it"
    const selfFlagId = `self-review-${res.id}`;
    if (
      understanding === "review" &&
      !seenKeys.has(`resource:${res.id}`) &&
      !dismissed.has(selfFlagId)
    ) {
      items.push({
        id: selfFlagId,
        kind: "self_review",
        kindLabel: "Marked for review",
        resource: res,
        module: mod,
        title: res.title,
        detail: "You flagged this material for follow-up review.",
        changedSections: [],
        estimatedMinutes: res.estimatedMinutes || 10,
        required: false,
        updatedAt: state?.studentUnderstanding?.[res.id]?.updatedAt || res.updatedAt,
      });
    }
  }

  return items.sort((a, b) => {
    if (a.required !== b.required) return a.required ? -1 : 1;
    return new Date(b.updatedAt) - new Date(a.updatedAt);
  });
}

/**
 * Publishing Health Check (P2) — pure validation hints before professor publishes content.
 */
export function evaluatePublishingHealth({
  kind = "upload",
  title = "",
  moduleId = "",
  items = [],
  estimatedMinutes = null,
  instructions = "",
  requiresAcknowledgement = false,
  hasDateMentions = false,
  hasLinkedFact = false,
}) {
  const warnings = [];
  if (kind === "upload") {
    if (!moduleId) {
      warnings.push("Select a target module so students know where these materials belong.");
    }
    const missingEstimates = (items || []).filter((i) => !i.estimatedMinutes || Number(i.estimatedMinutes) <= 0);
    if (missingEstimates.length > 0) {
      warnings.push("Add an estimated study time so student preparation gauges stay accurate.");
    }
    const missingRequiredDesc = (items || []).filter((i) => i.required && !(i.description || "").trim());
    if (missingRequiredDesc.length > 0) {
      warnings.push("Consider adding a short description for required materials.");
    }
  }

  if (kind === "prepPack") {
    if (!(title || "").trim()) warnings.push("Add a clear preparation pack title.");
    if (!estimatedMinutes || Number(estimatedMinutes) <= 0) {
      warnings.push("Specify estimated preparation minutes for the student study plan.");
    }
    if (!(instructions || "").trim()) {
      warnings.push("Add brief preparation instructions so students know what to focus on.");
    }
  }

  if (kind === "announcement") {
    if (hasDateMentions && !hasLinkedFact) {
      warnings.push(
        "This announcement mentions a date or deadline. Link a Course Fact if students may need synchronized Freshness Layer updates later."
      );
    }
    if (requiresAcknowledgement && (instructions || "").trim().length < 20) {
      warnings.push("Acknowledgement announcements work best with clear, specific action instructions.");
    }
  }

  return {
    healthy: warnings.length === 0,
    warnings,
  };
}

/**
 * Time-Budget Study Mode (P3) — deterministic prioritization for Prep Pack study sessions.
 */
export function buildTimeBudgetStudyPlan({
  resources = [],
  requiredResourceIds = [],
  budgetMinutes = 25,
  state,
}) {
  const requiredSet = new Set(requiredResourceIds);
  const completedSet = new Set(state?.completedResourceIds || []);
  const candidates = [];

  for (const res of resources) {
    const isRequired = requiredSet.has(res.id) || Boolean(res.required);
    const isCompleted = completedSet.has(res.id);
    const delta = getResourceRevisionDelta(res, state);

    if (isCompleted && !delta.needsTargetedReview) continue;

    const effectiveMinutes =
      isCompleted && delta.needsTargetedReview
        ? delta.estimatedReviewMinutes || 5
        : Number(res.estimatedMinutes || 10);

    candidates.push({
      resource: res,
      mode: isCompleted && delta.needsTargetedReview ? "revision_delta" : "full_study",
      modeLabel:
        isCompleted && delta.needsTargetedReview
          ? `Review v${res.version} changes`
          : isRequired
          ? "Required"
          : "Optional",
      priorityScore:
        (isRequired ? 100 : 20) +
        (delta.needsTargetedReview ? 40 : 0) +
        (!isCompleted ? 10 : 0),
      minutes: effectiveMinutes,
      hasMissingEstimate: !res.estimatedMinutes,
      changedSections: delta.changedSections,
    });
  }

  candidates.sort((a, b) => b.priorityScore - a.priorityScore || a.minutes - b.minutes);

  const selected = [];
  const deferred = [];
  let usedMinutes = 0;

  for (const item of candidates) {
    if (usedMinutes + item.minutes <= budgetMinutes || selected.length === 0) {
      selected.push(item);
      usedMinutes += item.minutes;
    } else {
      deferred.push(item);
    }
  }

  return {
    budgetMinutes,
    usedMinutes,
    selected,
    deferred,
    allDone: candidates.length === 0,
  };
}

/**
 * Resolves enriched Clarification Thread records for Student and Professor Clarifications pages.
 * Reuses `state.difficultyReports` as the single source of truth.
 */
export function getClarificationThreads(state, courseId, options = {}) {
  const { role = "student", studentId = "demo-student" } = options;
  const resourcesById = new Map((state?.resources || []).map((r) => [r.id, r]));
  const modulesById = new Map((state?.modules || []).map((m) => [m.id, m]));
  const studentsById = new Map((state?.simulatedStudents || []).map((s) => [s.id, s]));
  const factChangesById = new Map((state?.factChanges || []).map((c) => [c.id, c]));
  const revisionsById = new Map((state?.revisions || []).map((rev) => [rev.id, rev]));
  const activityByThread = state?.clarificationActivity || {};

  return (state?.difficultyReports || [])
    .filter((rep) => {
      if (rep.courseId !== courseId) return false;
      if (role === "student") return rep.studentId === studentId;
      return true;
    })
    .map((rep) => {
      const status = normalizeThreadStatus(rep.status);
      const resource = rep.resourceId ? resourcesById.get(rep.resourceId) || null : null;
      const mod =
        (rep.moduleId ? modulesById.get(rep.moduleId) : null) ||
        (resource ? modulesById.get(resource.moduleId) : null) ||
        null;
      const isStudentHiddenDraft = role === "student" && resource?.status === "draft";
      const visibleResource = isStudentHiddenDraft ? null : resource;
      const responses = Array.isArray(rep.responses) ? rep.responses : [];
      const professorResponses = responses.filter((r) => r.authorRole === "professor");
      const latestProfessorResponse = professorResponses.at(-1) || null;
      const activity = activityByThread[rep.id] || {};
      const lastReadResponseId = activity.lastReadResponseId || rep.lastReadResponseId || null;
      const hasUnreadResponse = Boolean(
        latestProfessorResponse &&
          lastReadResponseId !== latestProfessorResponse.id &&
          status !== "resolved" &&
          status !== "withdrawn"
      );

      const simStudent = studentsById.get(rep.studentId);
      const studentDisplayName =
        rep.studentId === "demo-student"
          ? "Aarav Sharma (You · Demo)"
          : simStudent?.name || rep.studentId;
      const studentDisplayId =
        rep.studentId === "demo-student"
          ? `${courseId.toUpperCase()}-001`
          : simStudent?.displayId || rep.studentId;

      const linkedFactChanges = (rep.linkedFactChangeIds || [])
        .map((id) => factChangesById.get(id))
        .filter(Boolean);
      const linkedRevisions = (rep.linkedRevisionIds || [])
        .map((id) => revisionsById.get(id))
        .filter(Boolean);

      return {
        ...rep,
        status,
        statusMeta: CLARIFICATION_STATUS_META[status],
        categoryLabel: getDifficultyCategoryLabel(rep.category),
        title:
          rep.title ||
          (visibleResource
            ? `${visibleResource.title} — ${rep.location || "Question"}`
            : rep.location && rep.location !== "General"
            ? rep.location
            : (rep.note || "").slice(0, 64) || "Course clarification question"),
        resource: visibleResource,
        resourceUnavailable: Boolean(rep.resourceId && !visibleResource),
        module: mod,
        responses,
        professorResponses,
        latestProfessorResponse,
        hasUnreadResponse,
        latestActivityAt: rep.updatedAt || rep.createdAt,
        studentDisplayName,
        studentDisplayId,
        linkedFactChanges,
        linkedRevisions,
      };
    })
    .sort((a, b) => new Date(b.latestActivityAt) - new Date(a.latestActivityAt));
}

/**
 * Returns sidebar navigation counts and status summaries for Student & Professor Clarifications.
 */
export function getClarificationNavCounts(state, courseId) {
  const studentThreads = getClarificationThreads(state, courseId, { role: "student" });
  const professorThreads = getClarificationThreads(state, courseId, { role: "professor" });

  const studentUnreadCount = studentThreads.filter((t) => t.hasUnreadResponse).length;
  const studentAwaitingCount = studentThreads.filter(
    (t) => t.status === "awaiting_response" || t.status === "under_review" || t.status === "followup_needed"
  ).length;
  const studentAnsweredCount = studentThreads.filter((t) => t.status === "answered").length;
  const studentResolvedCount = studentThreads.filter((t) => t.status === "resolved").length;

  const profAwaitingCount = professorThreads.filter((t) => t.status === "awaiting_response").length;
  const profFollowupCount = professorThreads.filter((t) => t.status === "followup_needed").length;
  const profUnderReviewCount = professorThreads.filter((t) => t.status === "under_review").length;
  const profAnsweredCount = professorThreads.filter((t) => t.status === "answered").length;
  const profResolvedCount = professorThreads.filter((t) => t.status === "resolved").length;

  return {
    studentUnreadCount,
    professorPendingCount: profAwaitingCount + profFollowupCount,
    studentSummary: {
      awaiting: studentAwaitingCount,
      answered: studentAnsweredCount,
      resolved: studentResolvedCount,
      active: studentAwaitingCount + studentAnsweredCount,
    },
    professorSummary: {
      awaiting: profAwaitingCount,
      underReview: profUnderReviewCount,
      followupNeeded: profFollowupCount,
      answered: profAnsweredCount,
      resolved: profResolvedCount,
    },
  };
}

/**
 * Returns course-wide or resource-relevant shared explanations for the Student Shared Explanations library.
 */
export function getSharedExplanationsForCourse(state, courseId) {
  const resourcesById = new Map((state?.resources || []).map((r) => [r.id, r]));
  const modulesById = new Map((state?.modules || []).map((m) => [m.id, m]));
  const followupsByClr = new Map();
  for (const f of state?.clarificationFollowups || []) {
    if (f.studentId === "demo-student") {
      followupsByClr.set(f.clarificationId, f);
    }
  }

  return (state?.clarifications || [])
    .filter((c) => c.courseId === courseId && c.status === "published")
    .map((c) => {
      const resource = c.resourceId ? resourcesById.get(c.resourceId) || null : null;
      const visibleResource = resource && resource.status !== "draft" ? resource : null;
      const mod =
        (c.moduleId ? modulesById.get(c.moduleId) : null) ||
        (visibleResource ? modulesById.get(visibleResource.moduleId) : null) ||
        null;
      const currentVersion = visibleResource?.version || 1;
      const isSuperseded =
        Boolean(c.supersededByVersion && c.supersededByVersion > (c.resourceVersion || 1)) ||
        (visibleResource ? currentVersion > (c.resourceVersion || 1) : false);
      const followup = followupsByClr.get(c.id) || null;

      return {
        ...c,
        categoryLabel: getDifficultyCategoryLabel(c.category),
        resource: visibleResource,
        resourceUnavailable: Boolean(c.resourceId && !visibleResource),
        module: mod,
        isSuperseded,
        supersededByVersion:
          c.supersededByVersion || (isSuperseded ? currentVersion : null),
        demoFollowup: followup,
      };
    })
    .sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));
}
