import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createInitialSeedState } from "@/data/seed";
import { createInitialLearningSeedState, CS201_CONCEPTS } from "@/data/learningSeed";
import { clearAllFileBlobs, deleteFileBlob } from "@/services/fileStorage";
import { isDateFactKind } from "@/utils/format";
import {
  validateConceptDag,
  buildKnowledgeRechecks,
} from "@/utils/learningEngine";
import { proposeDeadlineSchedule, studyToday, validStudyDate } from "@/utils/studyPlan";
import { CourseFlowContext } from "./useCourseFlow";

const STORAGE_KEY = "scholera_courseflow_v1";

function migrateV1ToV2(v1State) {
  const freshSeed = createInitialSeedState();
  const hasW14Pack = (v1State.prepPacks || []).some((p) => p.id === "pack-cs201-w14");
  const hasW14Fact = (v1State.facts || []).some((f) => f.id === "fact-prep-week14");
  const hasW14Ann = (v1State.announcements || []).some((a) => a.id === "ann-cs201-w14-prep");

  return {
    ...v1State,
    version: 2,
    demoDateLabel: freshSeed.demoDateLabel,
    prepPacks: hasW14Pack
      ? v1State.prepPacks
      : [freshSeed.prepPacks[0], ...(v1State.prepPacks || [])],
    facts: hasW14Fact
      ? v1State.facts
      : [...(v1State.facts || []), freshSeed.facts.find((f) => f.id === "fact-prep-week14")].filter(Boolean),
    factLinks: hasW14Fact
      ? v1State.factLinks
      : [
          ...(v1State.factLinks || []),
          { factId: "fact-prep-week14", entityType: "prepPack", entityId: "pack-cs201-w14" },
        ],
    announcements: hasW14Ann
      ? v1State.announcements
      : [freshSeed.announcements[0], ...(v1State.announcements || [])],
  };
}

function migrateV2ToV3(v2State) {
  const freshSeed = createInitialSeedState();
  const completedMeta = { ...(v2State.completedResourceMeta || {}) };
  for (const resId of v2State.completedResourceIds || []) {
    if (!completedMeta[resId]) {
      const res = (v2State.resources || []).find((r) => r.id === resId);
      completedMeta[resId] = {
        completedAt: "2026-11-27T18:00:00Z",
        completedVersion: res?.version || 1,
      };
    }
  }

  return {
    ...v2State,
    version: 3,
    completedResourceMeta: completedMeta,
    announcementOpens: Array.from(
      new Set([...(v2State.announcementOpens || []), ...(v2State.readAnnouncementIds || [])])
    ),
    acknowledgedCorrections: v2State.acknowledgedCorrections || {},
    simulatedStudents: v2State.simulatedStudents?.length
      ? v2State.simulatedStudents
      : freshSeed.simulatedStudents,
  };
}

function migrateV3ToV4(v3State) {
  const freshSeed = createInitialSeedState();
  return {
    ...v3State,
    version: 4,
    revisions: Array.isArray(v3State.revisions) ? v3State.revisions : freshSeed.revisions,
    revisionReviews: v3State.revisionReviews || {},
    studentUnderstanding: v3State.studentUnderstanding || {},
    difficultyReports: Array.isArray(v3State.difficultyReports)
      ? v3State.difficultyReports
      : freshSeed.difficultyReports,
    issueGroups: v3State.issueGroups || {},
    clarifications: Array.isArray(v3State.clarifications) ? v3State.clarifications : [],
    clarificationFollowups: Array.isArray(v3State.clarificationFollowups)
      ? v3State.clarificationFollowups
      : [],
    dismissedRevisionIds: Array.isArray(v3State.dismissedRevisionIds)
      ? v3State.dismissedRevisionIds
      : [],
  };
}

function migrateV4ToV5(v4State) {
  return {
    ...v4State,
    version: 5,
    difficultyReports: (v4State.difficultyReports || []).map((rep) => ({
      ...rep,
      status:
        rep.status === "open"
          ? "awaiting_response"
          : rep.status === "addressed"
          ? "answered"
          : rep.status || "awaiting_response",
      responses: Array.isArray(rep.responses) ? rep.responses : [],
      linkedFactChangeIds: Array.isArray(rep.linkedFactChangeIds)
        ? rep.linkedFactChangeIds
        : [],
      linkedRevisionIds: Array.isArray(rep.linkedRevisionIds) ? rep.linkedRevisionIds : [],
      resolvedAt: rep.resolvedAt || null,
      willAddressInClass: Boolean(rep.willAddressInClass),
    })),
    clarificationActivity: v4State.clarificationActivity || {},
    clarificationDrafts: v4State.clarificationDrafts || {},
  };
}

function normalizeQuestions(questions = [], defaultPool = []) {
  const base = Array.isArray(questions) && questions.length > 0 ? questions : defaultPool;
  return base.map((q) => {
    const rawOpts = q.options || [];
    const options = rawOpts.map((opt, idx) =>
      typeof opt === "string"
        ? { id: `opt-${idx + 1}`, label: String.fromCharCode(65 + idx), text: opt }
        : opt
    );
    const correctOptionIds = q.correctOptionIds || (q.correctIndex != null && options[q.correctIndex] ? [options[q.correctIndex].id] : [options[0]?.id]);
    return {
      ...q,
      type: q.type || "single_choice",
      difficulty: q.difficulty || (q.isPrerequisiteDiagnostic ? "medium" : "easy"),
      marks: q.marks || 1,
      options,
      correctOptionIds,
      correctIndex: options.findIndex((o) => correctOptionIds.includes(o.id)),
      explanation: q.explanation || q.hints?.find((h) => h.stage === 4)?.text || "",
      status: q.status || "published",
      source: q.source || "seed",
      createdAt: q.createdAt || "2026-11-20T10:00:00Z",
      updatedAt: q.updatedAt || "2026-11-20T10:00:00Z",
      version: q.version || 1,
    };
  });
}

function migrateV5ToV6(v5State) {
  const learningDefaults = createInitialLearningSeedState();
  return {
    ...v5State,
    version: 6,
    concepts: Array.isArray(v5State.concepts) ? v5State.concepts : learningDefaults.concepts,
    materialConceptLinks: v5State.materialConceptLinks || learningDefaults.materialConceptLinks,
    conceptQuestions: normalizeQuestions(v5State.conceptQuestions, learningDefaults.conceptQuestions),
    assessments: Array.isArray(v5State.assessments) ? v5State.assessments : learningDefaults.assessments,
    assessmentAttempts: Array.isArray(v5State.assessmentAttempts) ? v5State.assessmentAttempts : [],
    learningAttempts: Array.isArray(v5State.learningAttempts)
      ? v5State.learningAttempts
      : learningDefaults.learningAttempts,
    mistakeNotebook: Array.isArray(v5State.mistakeNotebook)
      ? v5State.mistakeNotebook
      : learningDefaults.mistakeNotebook,
    confusionReports: Array.isArray(v5State.confusionReports)
      ? v5State.confusionReports
      : learningDefaults.confusionReports,
    externalLearning: v5State.externalLearning || learningDefaults.externalLearning,
    recommendationDecisions: v5State.recommendationDecisions || learningDefaults.recommendationDecisions,
    studyPreferences: v5State.studyPreferences || learningDefaults.studyPreferences,
    studyPlanTasks: Array.isArray(v5State.studyPlanTasks)
      ? v5State.studyPlanTasks
      : learningDefaults.studyPlanTasks,
    knowledgeRechecks: Array.isArray(v5State.knowledgeRechecks)
      ? v5State.knowledgeRechecks
      : learningDefaults.knowledgeRechecks,
    professorInterventions: Array.isArray(v5State.professorInterventions)
      ? v5State.professorInterventions
      : learningDefaults.professorInterventions,
  };
}

function loadPersistedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { initial: createInitialSeedState(), warning: "" };
    }
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.courses) || !Array.isArray(parsed.modules)) {
      return {
        initial: createInitialSeedState(),
        warning: "Stored local state was unrecognized and left untouched. Demo data is shown for recovery; saving is disabled.",
      };
    }
    if (parsed.version === 1) {
      return {
        initial: migrateV5ToV6(migrateV4ToV5(migrateV3ToV4(migrateV2ToV3(migrateV1ToV2(parsed))))),
        warning: "",
      };
    }
    if (parsed.version === 2) {
      return { initial: migrateV5ToV6(migrateV4ToV5(migrateV3ToV4(migrateV2ToV3(parsed)))), warning: "" };
    }
    if (parsed.version === 3) {
      return { initial: migrateV5ToV6(migrateV4ToV5(migrateV3ToV4(parsed))), warning: "" };
    }
    if (parsed.version === 4) {
      return { initial: migrateV5ToV6(migrateV4ToV5(parsed)), warning: "" };
    }
    if (parsed.version === 5) {
      return { initial: migrateV5ToV6(parsed), warning: "" };
    }
    return { initial: migrateV5ToV6(parsed), warning: "" };
  } catch {
    return {
      initial: createInitialSeedState(),
      warning: "Unable to read local browser storage; stored data has not been overwritten. Saving is disabled until recovery.",
    };
  }
}

export function CourseFlowProvider({ children }) {
  const [{ initial, warning }] = useState(loadPersistedState);
  const [state, setReactState] = useState(initial);
  const stateRef = useRef(initial);
  const persistenceBlocked = useRef(Boolean(warning));
  const setState = useCallback((update) => {
    if (persistenceBlocked.current) throw new Error("Existing browser data could not be read. Export or recover it before saving changes.");
    const next = typeof update === "function" ? update(stateRef.current) : update;
    if (next === stateRef.current) return;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); }
    catch { throw new Error("Unable to save changes. Browser storage may be full or restricted. Your published data is unchanged; retry after freeing space."); }
    stateRef.current = next;
    setReactState(next);
  }, []);
  const commitOperation = useCallback((operationId, update) => {
    setState(prev => {
      if (operationId && prev.operationIds?.includes(operationId)) return prev;
      const next = update(prev);
      return operationId ? { ...next, operationIds: [...(prev.operationIds || []), operationId] } : next;
    });
  }, [setState]);
  const [storageWarning, setStorageWarning] = useState(warning);
  useEffect(() => {
    if (warning || stateRef.current !== initial) return;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(initial)); }
    catch { queueMicrotask(() => setStorageWarning("Browser storage is unavailable. Changes cannot be saved on this device.")); }
  }, [initial, warning]);
  const [moduleFilterPreset, setModuleFilterPreset] = useState("byModule");
  const activeCourse = useMemo(
    () => state.courses.find((c) => c.id === state.activeCourseId) || state.courses[0],
    [state.courses, state.activeCourseId]
  );

  const setRole = useCallback((role) => {
    setState((prev) => ({ ...prev, role }));
    setModuleFilterPreset((prev) => {
      if (role === "student" && prev === "drafts") return "byModule";
      if (role === "professor" && (prev === "saved" || prev === "recent")) return "byModule";
      return prev;
    });
  }, [setState]);

  const setActiveCourseId = useCallback((courseId) => {
    setState((prev) => ({ ...prev, activeCourseId: courseId }));
    setModuleFilterPreset("byModule");
  }, [setState]);

  const resetDemoData = useCallback(async () => {
    try {
      await clearAllFileBlobs();
    } catch {
      // Ignore if IndexedDB unavailable
    }
    const fresh = createInitialSeedState();
    persistenceBlocked.current = false;
    setState(fresh);
    setStorageWarning("");
    setModuleFilterPreset("byModule");

  }, [setState]);

  const getLinkedFactsForEntity = useCallback(
    (entityType, entityId) => {
      const links = state.factLinks.filter(
        (l) => l.entityType === entityType && l.entityId === entityId
      );
      return links
        .map((link) => {
          const fact = state.facts.find((f) => f.id === link.factId);
          if (!fact) return null;
          const changes = state.factChanges
            .filter((ch) => ch.factId === fact.id)
            .sort((a, b) => b.revision - a.revision);
          return {
            fact,
            link,
            latestChange: changes[0] || null,
            changes,
          };
        })
        .filter(Boolean);
    },
    [state.factLinks, state.facts, state.factChanges]
  );

  const getStaleAccessInfo = useCallback(
    (resourceId) => {
      const linkedFacts = getLinkedFactsForEntity("resource", resourceId);
      const resource = state.resources.find((r) => r.id === resourceId);
      if (!resource) {
        return { staleFacts: [], staleFileVersion: null, lastDownload: null, lastOpen: null };
      }

      const records = state.accessRecords
        .filter((r) => r.studentId === "demo-student" && r.resourceId === resourceId)
        .sort((a, b) => new Date(b.at) - new Date(a.at));

      const lastDownload = records.find((r) => r.action === "downloadRequested") || null;
      const lastOpen = records.find((r) => r.action === "open") || null;

      const staleFacts = [];
      for (const item of linkedFacts) {
        if (!item.latestChange) continue;
        if (lastDownload) {
          const recordedRev = lastDownload.factRevisions?.[item.fact.id] ?? 1;
          if (recordedRev < item.fact.revision) {
            staleFacts.push({
              ...item,
              downloadAt: lastDownload.at,
              illustrative: Boolean(lastDownload.illustrative),
            });
          }
        }
      }

      const latestAccess = records[0] || null;
      const staleFileVersion =
        latestAccess && latestAccess.fileVersion < resource.version
          ? {
              previousVersion: latestAccess.fileVersion,
              currentVersion: resource.version,
              accessedAt: latestAccess.at,
              action: latestAccess.action,
            }
          : null;

      return { staleFacts, staleFileVersion, lastDownload, lastOpen };
    },
    [getLinkedFactsForEntity, state.accessRecords, state.resources]
  );

  const calculateFactImpact = useCallback(
    (factId) => {
      const fact = state.facts.find((f) => f.id === factId);
      const links = state.factLinks.filter((l) => l.factId === factId);
      const course = state.courses.find((c) => c.id === fact?.courseId);

      const resourceIds = Array.from(
        new Set(links.filter((l) => l.entityType === "resource").map((l) => l.entityId))
      );
      const moduleIds = Array.from(
        new Set(links.filter((l) => l.entityType === "module").map((l) => l.entityId))
      );
      const prepPackIds = Array.from(
        new Set(links.filter((l) => l.entityType === "prepPack").map((l) => l.entityId))
      );
      const announcementIds = Array.from(
        new Set(links.filter((l) => l.entityType === "announcement").map((l) => l.entityId))
      );

      return {
        resourceCount: resourceIds.length,
        moduleCount: moduleIds.length,
        prepPackCount: prepPackIds.length,
        announcementCount: announcementIds.length,
        audienceCount: course?.enrolledCount ?? 200,
        resourceIds,
        moduleIds,
        prepPackIds,
        announcementIds,
      };
    },
    [state.facts, state.factLinks, state.courses]
  );

  const toggleBookmark = useCallback((resourceId) => {
    setState((prev) => {
      const exists = prev.bookmarkedResourceIds.includes(resourceId);
      return {
        ...prev,
        bookmarkedResourceIds: exists
          ? prev.bookmarkedResourceIds.filter((id) => id !== resourceId)
          : [...prev.bookmarkedResourceIds, resourceId],
      };
    });
  }, [setState]);

  const toggleComplete = useCallback((resourceId, explicitCompleted = null) => {
    setState((prev) => {
      const exists = prev.completedResourceIds.includes(resourceId);
      const shouldComplete = explicitCompleted !== null ? explicitCompleted : !exists;
      const resource = prev.resources.find((r) => r.id === resourceId);
      const nextMeta = { ...(prev.completedResourceMeta || {}) };
      if (shouldComplete) {
        nextMeta[resourceId] = {
          completedAt: new Date().toISOString(),
          completedVersion: resource?.version || 1,
        };
      } else {
        delete nextMeta[resourceId];
      }
      const nextIds = shouldComplete
        ? exists
          ? prev.completedResourceIds
          : [...prev.completedResourceIds, resourceId]
        : prev.completedResourceIds.filter((id) => id !== resourceId);
      return {
        ...prev,
        completedResourceIds: nextIds,
        completedResourceMeta: nextMeta,
      };
    });
  }, [setState]);

  const recordAccess = useCallback((resourceId, action = "open") => {
    setState((prev) => {
      const resource = prev.resources.find((r) => r.id === resourceId);
      if (!resource) return prev;
      const linkedFactIds = prev.factLinks
        .filter((l) => l.entityType === "resource" && l.entityId === resourceId)
        .map((l) => l.factId);
      const factRevisions = {};
      for (const fId of linkedFactIds) {
        const f = prev.facts.find((fact) => fact.id === fId);
        if (f) factRevisions[fId] = f.revision;
      }

      const newRecord = {
        id: `acc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        studentId: "demo-student",
        resourceId,
        action,
        at: new Date().toISOString(),
        fileVersion: resource.version,
        factRevisions,
        illustrative: false,
      };

      return {
        ...prev,
        accessRecords: [newRecord, ...prev.accessRecords],
      };
    });
  }, [setState]);

  const recordAnnouncementOpen = useCallback((announcementId) => {
    setState((prev) => {
      if ((prev.announcementOpens || []).includes(announcementId)) return prev;
      return {
        ...prev,
        announcementOpens: [...(prev.announcementOpens || []), announcementId],
      };
    });
  }, [setState]);

  const markAnnouncementRead = useCallback((announcementId, isRead = true) => {
    setState((prev) => {
      const exists = prev.readAnnouncementIds.includes(announcementId);
      const nextOpens = (prev.announcementOpens || []).includes(announcementId)
        ? prev.announcementOpens || []
        : [...(prev.announcementOpens || []), announcementId];
      if (isRead && exists) {
        return nextOpens === prev.announcementOpens ? prev : { ...prev, announcementOpens: nextOpens };
      }
      if (!isRead && !exists) return prev;
      return {
        ...prev,
        announcementOpens: isRead ? nextOpens : (prev.announcementOpens || []),
        readAnnouncementIds: isRead
          ? [...prev.readAnnouncementIds, announcementId]
          : prev.readAnnouncementIds.filter((id) => id !== announcementId),
      };
    });
  }, [setState]);

  const toggleAnnouncementAcknowledge = useCallback((announcementId) => {
    setState((prev) => {
      const exists = prev.acknowledgedAnnouncementIds.includes(announcementId);
      const readIds = prev.readAnnouncementIds.includes(announcementId)
        ? prev.readAnnouncementIds
        : [...prev.readAnnouncementIds, announcementId];
      const opens = (prev.announcementOpens || []).includes(announcementId)
        ? prev.announcementOpens || []
        : [...(prev.announcementOpens || []), announcementId];
      return {
        ...prev,
        readAnnouncementIds: readIds,
        announcementOpens: opens,
        acknowledgedAnnouncementIds: exists
          ? prev.acknowledgedAnnouncementIds.filter((id) => id !== announcementId)
          : [...prev.acknowledgedAnnouncementIds, announcementId],
      };
    });
  }, [setState]);

  const acknowledgeCorrection = useCallback((changeId, factId, revision) => {
    if (!changeId) return;
    setState((prev) => ({
      ...prev,
      acknowledgedCorrections: {
        ...(prev.acknowledgedCorrections || {}),
        [changeId]: {
          factId,
          revision,
          acknowledgedAt: new Date().toISOString(),
        },
      },
    }));
  }, [setState]);

  const dismissChangelogItem = useCallback((itemId) => {
    setState((prev) => {
      if (prev.dismissedChangelogIds.includes(itemId)) return prev;
      return {
        ...prev,
        dismissedChangelogIds: [...prev.dismissedChangelogIds, itemId],
      };
    });
  }, [setState]);

  const createModule = useCallback((courseId, payload) => {
    const newId = `mod-${courseId}-${Date.now()}`;
    setState((prev) => {
      const existing = prev.modules.filter((m) => m.courseId === courseId);
      const nextNum =
        payload.number ||
        (existing.length > 0 ? Math.max(...existing.map((m) => m.number)) + 1 : 1);
      const newMod = {
        id: newId,
        courseId,
        number: Number(nextNum),
        title: payload.title.trim(),
        objective: (payload.objective || "").trim(),
        description: (payload.description || "").trim(),
        status: payload.status === "draft" ? "draft" : "published",
        createdAt: new Date().toISOString(),
      };
      return {
        ...prev,
        modules: [...prev.modules, newMod],
      };
    });
    return newId;
  }, [setState]);

  const updateModule = useCallback((moduleId, updates) => {
    setState((prev) => ({
      ...prev,
      modules: prev.modules.map((m) => (m.id === moduleId ? { ...m, ...updates } : m)),
    }));
  }, [setState]);

  const reorderModule = useCallback((moduleId, direction) => {
    setState((prev) => {
      const target = prev.modules.find((m) => m.id === moduleId);
      if (!target) return prev;
      const courseMods = prev.modules
        .filter((m) => m.courseId === target.courseId)
        .sort((a, b) => a.number - b.number);
      const idx = courseMods.findIndex((m) => m.id === moduleId);
      const swapIdx = direction === "up" ? idx - 1 : idx + 1;
      if (swapIdx < 0 || swapIdx >= courseMods.length) return prev;

      const other = courseMods[swapIdx];
      const numA = target.number;
      const numB = other.number;

      return {
        ...prev,
        modules: prev.modules.map((m) => {
          if (m.id === target.id) return { ...m, number: numB };
          if (m.id === other.id) return { ...m, number: numA };
          return m;
        }),
      };
    });
  }, [setState]);

  const reorderModules = useCallback(
    (courseId, orderedModuleIds) => {
      const uniqueIds = Array.from(new Set(orderedModuleIds || []));
      if (!courseId || uniqueIds.length === 0) {
        return { ok: false, error: "Invalid module order." };
      }
      const previousOrder = stateRef.current.modules
        .filter((m) => m.courseId === courseId)
        .map((m) => ({ id: m.id, number: m.number }));

      try {
        setState((prev) => {
          const courseModIds = new Set(
            prev.modules.filter((m) => m.courseId === courseId).map((m) => m.id)
          );
          const validOrdered = uniqueIds.filter((id) => courseModIds.has(id));
          if (validOrdered.length === 0) return prev;
          const remaining = prev.modules
            .filter((m) => m.courseId === courseId && !validOrdered.includes(m.id))
            .sort((a, b) => a.number - b.number)
            .map((m) => m.id);
          const finalOrder = [...validOrdered, ...remaining];
          const numberById = new Map(finalOrder.map((id, idx) => [id, idx + 1]));
          return {
            ...prev,
            modules: prev.modules.map((m) =>
              m.courseId === courseId && numberById.has(m.id)
                ? { ...m, number: numberById.get(m.id) }
                : m
            ),
          };
        });
        return { ok: true, previousOrder };
      } catch (err) {
        return { ok: false, error: err.message || "Unable to save module order." };
      }
    },
    [setState]
  );

  const restoreModulesOrder = useCallback(
    (courseId, previousOrder = []) => {
      if (!courseId || !previousOrder.length) return { ok: false };
      const map = new Map(previousOrder.map((item) => [item.id, item.number]));
      try {
        setState((prev) => ({
          ...prev,
          modules: prev.modules.map((m) =>
            m.courseId === courseId && map.has(m.id) ? { ...m, number: map.get(m.id) } : m
          ),
        }));
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err.message || "Unable to restore module order." };
      }
    },
    [setState]
  );

  const deleteModule = useCallback((moduleId) => {
    setState((prev) => {
      const deletedResIds = prev.resources
        .filter((r) => r.moduleId === moduleId)
        .map((r) => r.id);
      deletedResIds.forEach((id) => {
        deleteFileBlob(id).catch(() => {});
      });

      return {
        ...prev,
        modules: prev.modules.filter((m) => m.id !== moduleId),
        resources: prev.resources.filter((r) => r.moduleId !== moduleId),
        factLinks: prev.factLinks.filter(
          (l) =>
            !(l.entityType === "module" && l.entityId === moduleId) &&
            !(l.entityType === "resource" && deletedResIds.includes(l.entityId))
        ),
      };
    });
  }, [setState]);

  const addUploadedResources = useCallback(
    ({ courseId, moduleId, items, publishMode, announcementPayload, prepPackPayload, operationId }) => {
      if (operationId && stateRef.current.operationIds?.includes(operationId)) {
        return { duplicate: true };
      }

      const now = new Date().toISOString();
      const status = publishMode === "draft" ? "draft" : "published";
      const createdIds = [];

      commitOperation(operationId, (prev) => {
        const currentCourseRes = prev.resources.filter((r) => r.moduleId === moduleId);
        let maxOrder = currentCourseRes.reduce((max, r) => Math.max(max, r.order || 0), 0);

        const extraFacts = [];
        const extraFactLinks = [];

        const newResources = items.map((item) => {
          maxOrder += 1;
          createdIds.push(item.id);
          const targetModuleId = item.moduleId || moduleId;
          const resObj = {
            id: item.id,
            courseId,
            moduleId: targetModuleId,
            order: maxOrder,
            title: item.title,
            originalFilename: item.originalFilename,
            fileType: item.fileType,
            formatKey: item.formatKey || undefined,
            purpose: item.purpose || undefined,
            mimeType: item.mimeType || undefined,
            size: item.size,
            sizeBytes: item.sizeBytes,
            required: Boolean(item.required),
            status,
            version: 1,
            estimatedMinutes: Number(item.estimatedMinutes) || 15,
            description: item.description || "Uploaded course material.",
            whyItMatters: (item.whyItMatters || "").trim() || undefined,
            externalUrl: item.externalUrl || undefined,
            tags: item.tags || [],
            hasLocalBlob: Boolean(item.hasLocalBlob),
            uploadedAt: now,
            updatedAt: now,
            isNew: status === "published",
            addedAfterSeed: status === "published" && Boolean(item.required),
          };

          if (item.initialDeadline && /^\d{4}-\d{2}-\d{2}$/.test(item.initialDeadline)) {
            const newFactId = `fact-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
            extraFacts.push({
              id: newFactId,
              courseId,
              kind: "deadline",
              label: `${item.title} submission deadline`,
              value: item.initialDeadline,
              timeLabel: (item.deadlineTimeLabel || "11:59 PM IST").trim(),
              timeZone: "IST",
              revision: 1,
              updatedAt: now,
              isUserCreated: true,
            });
            extraFactLinks.push(
              { factId: newFactId, entityType: "resource", entityId: item.id },
              { factId: newFactId, entityType: "module", entityId: targetModuleId }
            );
          }

          return resObj;
        });

        let nextAnnouncements = prev.announcements;
        let nextPrepPacks = prev.prepPacks;
        let nextFacts = [...prev.facts, ...extraFacts];
        let nextFactLinks = [...prev.factLinks, ...extraFactLinks];

        if (publishMode === "publishAndAnnounce" && announcementPayload) {
          const allLinkedIds = Array.from(
            new Set([...createdIds, ...(prepPackPayload?.existingResourceIds || [])])
          );
          let newPackId = undefined;

          if (prepPackPayload && prepPackPayload.enabled) {
            newPackId = `pack-${courseId}-${Date.now()}`;
            let prepFactId = undefined;

            if (prepPackPayload.prepDeadline) {
              prepFactId = `fact-prep-${Date.now()}`;
              nextFacts = [
                ...nextFacts,
                {
                  id: prepFactId,
                  courseId,
                  kind: "prep_date",
                  label: `${prepPackPayload.title || announcementPayload.title} target date`,
                  value: prepPackPayload.prepDeadline,
                  timeLabel: "Before class",
                  timeZone: "IST",
                  revision: 1,
                  updatedAt: now,
                  isUserCreated: true,
                },
              ];
              nextFactLinks = [
                ...nextFactLinks,
                {
                  factId: prepFactId,
                  entityType: "prepPack",
                  entityId: newPackId,
                },
              ];
            }

            const existingRequired = prev.resources
              .filter(
                (r) =>
                  (prepPackPayload.existingResourceIds || []).includes(r.id) && r.required
              )
              .map((r) => r.id);

            nextPrepPacks = [
              {
                id: newPackId,
                courseId,
                moduleId,
                title: prepPackPayload.title || announcementPayload.title,
                subtitle: prepPackPayload.subtitle || "Class preparation pack",
                instructions: announcementPayload.message,
                resourceIds: allLinkedIds,
                requiredResourceIds: Array.from(
                  new Set([
                    ...newResources.filter((r) => r.required).map((r) => r.id),
                    ...existingRequired,
                  ])
                ),
                prepFactId,
                status: prepPackPayload.status === "draft" ? "draft" : "published",
                estimatedMinutes:
                  Number(prepPackPayload.estimatedMinutes) ||
                  newResources.reduce((sum, r) => sum + (r.estimatedMinutes || 10), 0),
                publishedAt: now,
              },
              ...prev.prepPacks,
            ];
          }

          const course = prev.courses.find((c) => c.id === courseId);
          const annId = `ann-${courseId}-${Date.now()}`;
          nextAnnouncements = [
            {
              id: annId,
              courseId,
              title: announcementPayload.title,
              message: announcementPayload.message,
              category: newPackId ? "preparation" : "material",
              pinned: Boolean(announcementPayload.pinned),
              priority: announcementPayload.priority || "normal",
              requiresAcknowledgement: Boolean(announcementPayload.requiresAcknowledgement),
              status: "published",
              author: course?.instructor || "Prof. Sharma",
              publishedAt: now,
              linkedResourceIds: allLinkedIds,
              prepPackId: newPackId,
              audienceCount: course?.enrolledCount ?? 200,
            },
            ...prev.announcements,
          ];

          const relatedFactIds = Array.from(
            new Set(
              nextFactLinks
                .filter((l) => l.entityType === "resource" && allLinkedIds.includes(l.entityId))
                .map((l) => l.factId)
            )
          );
          relatedFactIds.forEach((fid) => {
            if (!nextFactLinks.some((l) => l.factId === fid && l.entityType === "announcement" && l.entityId === annId)) {
              nextFactLinks = [...nextFactLinks, { factId: fid, entityType: "announcement", entityId: annId }];
            }
          });
        }

        return {
          ...prev,
          resources: [...prev.resources, ...newResources],
          announcements: nextAnnouncements,
          prepPacks: nextPrepPacks,
          facts: nextFacts,
          factLinks: nextFactLinks,
        };
      });

      return { createdIds };
    },
    [commitOperation]
  );

  const updateResource = useCallback((resourceId, updates) => {
    setState((prev) => ({
      ...prev,
      resources: prev.resources.map((r) => {
        if (r.id !== resourceId) return r;
        const nextReq = updates.required !== undefined ? updates.required : r.required;
        const nextStatus = updates.status !== undefined ? updates.status : r.status;
        const becameNewReq =
          nextStatus === "published" &&
          nextReq &&
          (!r.required || r.status !== "published");
        return {
          ...r,
          ...updates,
          addedAfterSeed: r.addedAfterSeed || becameNewReq,
          updatedAt: new Date().toISOString(),
        };
      }),
    }));
  }, [setState]);

  const reorderModuleResources = useCallback(
    (moduleId, orderedResourceIds) => {
      const uniqueIds = Array.from(new Set(orderedResourceIds || []));
      if (!moduleId || uniqueIds.length === 0) {
        return { ok: false, error: "Invalid material order." };
      }
      const previousResources = stateRef.current.resources
        .filter((r) => r.moduleId === moduleId)
        .map((r) => ({ id: r.id, moduleId: r.moduleId, order: r.order }));

      try {
        setState((prev) => {
          const modResIds = new Set(
            prev.resources.filter((r) => r.moduleId === moduleId).map((r) => r.id)
          );
          const validOrdered = uniqueIds.filter((id) => modResIds.has(id));
          if (validOrdered.length === 0) return prev;
          const remaining = prev.resources
            .filter((r) => r.moduleId === moduleId && !validOrdered.includes(r.id))
            .sort((a, b) => (a.order || 0) - (b.order || 0))
            .map((r) => r.id);
          const finalOrder = [...validOrdered, ...remaining];
          const orderById = new Map(finalOrder.map((id, idx) => [id, idx + 1]));
          return {
            ...prev,
            resources: prev.resources.map((r) =>
              r.moduleId === moduleId && orderById.has(r.id)
                ? { ...r, order: orderById.get(r.id) }
                : r
            ),
          };
        });
        return { ok: true, previousResources };
      } catch (err) {
        return { ok: false, error: err.message || "Unable to save material order." };
      }
    },
    [setState]
  );

  const moveResourceToModule = useCallback(
    (resourceId, targetModuleId, targetIndex = null) => {
      const targetRes = stateRef.current.resources.find((r) => r.id === resourceId);
      const targetMod = stateRef.current.modules.find((m) => m.id === targetModuleId);
      if (!targetRes || !targetMod || targetRes.courseId !== targetMod.courseId) {
        return { ok: false, error: "Invalid destination module." };
      }

      const sourceModuleId = targetRes.moduleId;
      const previousResources = stateRef.current.resources
        .filter((r) => r.moduleId === sourceModuleId || r.moduleId === targetModuleId)
        .map((r) => ({ id: r.id, moduleId: r.moduleId, order: r.order }));

      try {
        setState((prev) => {
          const sourceList = prev.resources
            .filter((r) => r.moduleId === sourceModuleId && r.id !== resourceId)
            .sort((a, b) => (a.order || 0) - (b.order || 0));

          const destList =
            sourceModuleId === targetModuleId
              ? [...sourceList]
              : prev.resources
                  .filter((r) => r.moduleId === targetModuleId && r.id !== resourceId)
                  .sort((a, b) => (a.order || 0) - (b.order || 0));

          const insertAt =
            typeof targetIndex === "number" && targetIndex >= 0
              ? Math.min(targetIndex, destList.length)
              : destList.length;
          destList.splice(insertAt, 0, targetRes);

          const updates = new Map();
          if (sourceModuleId !== targetModuleId) {
            sourceList.forEach((r, idx) => {
              updates.set(r.id, { moduleId: sourceModuleId, order: idx + 1 });
            });
          }
          destList.forEach((r, idx) => {
            updates.set(r.id, { moduleId: targetModuleId, order: idx + 1 });
          });

          return {
            ...prev,
            resources: prev.resources.map((r) => {
              const patch = updates.get(r.id);
              if (!patch) return r;
              return {
                ...r,
                moduleId: patch.moduleId,
                order: patch.order,
                updatedAt: r.id === resourceId ? new Date().toISOString() : r.updatedAt,
              };
            }),
          };
        });
        return { ok: true, previousResources, targetModuleTitle: targetMod.title };
      } catch (err) {
        return { ok: false, error: err.message || "Unable to move material." };
      }
    },
    [setState]
  );

  const restoreResourcesOrder = useCallback(
    (previousResources = []) => {
      if (!previousResources.length) return { ok: false };
      const map = new Map(previousResources.map((item) => [item.id, item]));
      try {
        setState((prev) => ({
          ...prev,
          resources: prev.resources.map((r) => {
            const snap = map.get(r.id);
            return snap ? { ...r, moduleId: snap.moduleId, order: snap.order } : r;
          }),
        }));
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err.message || "Unable to restore material order." };
      }
    },
    [setState]
  );

  const replaceResourceFile = useCallback(
    (
      resourceId,
      {
        originalFilename,
        formatKey,
        mimeType,
        size,
        sizeBytes,
        versionNote,
        changeType = "academic",
        changeSummary,
        changedSections = [],
        estimatedReviewMinutes = 5,
        reviewRequired = false,
        reviewInstructions = "",
        hasLocalBlob,
        notifyStudents,
      }
    ) => {
      const now = new Date().toISOString();
      const revisionId = `rev-${resourceId}-${Date.now()}`;
      setState((prev) => {
        const target = prev.resources.find((r) => r.id === resourceId);
        if (!target) return prev;
        const previousVersion = target.version || 1;
        const nextVersion = previousVersion + 1;
        const course = prev.courses.find((c) => c.id === target.courseId);
        const resolvedSummary =
          (changeSummary || versionNote || "").trim() || `Updated to version ${nextVersion}`;

        const updatedResources = prev.resources.map((r) =>
          r.id === resourceId
            ? {
                ...r,
                originalFilename: originalFilename || r.originalFilename,
                formatKey: formatKey ?? r.formatKey,
                mimeType: mimeType ?? r.mimeType,
                size: size || r.size,
                sizeBytes: sizeBytes ?? r.sizeBytes,
                version: nextVersion,
                versionNote: resolvedSummary,
                hasLocalBlob: hasLocalBlob ?? r.hasLocalBlob,
                uploadedAt: r.uploadedAt || r.updatedAt,
                updatedAt: now,
                isNew: true,
              }
            : r
        );

        const newRevision = {
          id: revisionId,
          resourceId,
          courseId: target.courseId,
          previousVersion,
          newVersion: nextVersion,
          changeType: changeType || "academic",
          changeSummary: resolvedSummary,
          changedSections: Array.isArray(changedSections)
            ? changedSections.map((s) => String(s).trim()).filter(Boolean)
            : [],
          estimatedReviewMinutes: Math.max(0, Number(estimatedReviewMinutes || 0)),
          reviewRequired: Boolean(reviewRequired),
          reviewInstructions: (reviewInstructions || "").trim(),
          supersedesRevisionIds: (prev.revisions || [])
            .filter((rev) => rev.resourceId === resourceId)
            .map((rev) => rev.id),
          publishedAt: now,
        };

        // Mark older version-specific clarifications on this resource as superseded by the new file version
        const updatedClarifications = (prev.clarifications || []).map((clr) =>
          clr.resourceId === resourceId &&
          (clr.resourceVersion || 1) < nextVersion &&
          !clr.supersededByVersion
            ? { ...clr, supersededByVersion: nextVersion, updatedAt: now }
            : clr
        );

        let nextAnnouncements = prev.announcements;
        if (notifyStudents) {
          const sectionText =
            newRevision.changedSections.length > 0
              ? ` Changed: ${newRevision.changedSections.join(", ")}.`
              : "";
          nextAnnouncements = [
            {
              id: `ann-${target.courseId}-${Date.now()}`,
              courseId: target.courseId,
              title: `Updated material: ${target.title} (Version ${nextVersion})`,
              message: `${resolvedSummary}${sectionText}`,
              category: "material",
              pinned: false,
              priority: reviewRequired ? "important" : "normal",
              requiresAcknowledgement: false,
              status: "published",
              author: course?.instructor || "Prof. Sharma",
              publishedAt: now,
              linkedResourceIds: [resourceId],
              audienceCount: course?.enrolledCount ?? 200,
            },
            ...prev.announcements,
          ];
        }

        return {
          ...prev,
          resources: updatedResources,
          revisions: [...(prev.revisions || []), newRevision],
          knowledgeRechecks: changeType === "conceptual" ? [
            ...buildKnowledgeRechecks(prev, { courseId: target.courseId, conceptIds: prev.materialConceptLinks?.[resourceId] || [], resourceIds: [resourceId], createdAt: now, id: `recheck-${revisionId}`, revisionId, materialVersion: nextVersion, summary: resolvedSummary }),
            ...(prev.knowledgeRechecks || []),
          ] : prev.knowledgeRechecks || [],
          clarifications: updatedClarifications,
          announcements: nextAnnouncements,
        };
      });
      return { revisionId };
    },
    [setState]
  );

  const deleteResource = useCallback((resourceId) => {
    deleteFileBlob(resourceId).catch(() => {});
    setState((prev) => ({
      ...prev,
      resources: prev.resources.filter((r) => r.id !== resourceId),
      bookmarkedResourceIds: prev.bookmarkedResourceIds.filter((id) => id !== resourceId),
      completedResourceIds: prev.completedResourceIds.filter((id) => id !== resourceId),
      factLinks: prev.factLinks.filter(
        (l) => !(l.entityType === "resource" && l.entityId === resourceId)
      ),
    }));
  }, [setState]);

  const saveOrPublishAnnouncement = useCallback(
    (payload, operationId) => {
      if (operationId && stateRef.current.operationIds?.includes(operationId)) {
        return { duplicate: true };
      }

      const now = new Date().toISOString();
      const id = payload.id || `ann-${payload.courseId}-${Date.now()}`;

      commitOperation(operationId, (prev) => {
        const course = prev.courses.find((c) => c.id === payload.courseId);
        const existing = prev.announcements.find((a) => a.id === id);
        const linkedResIds = Array.from(new Set(payload.linkedResourceIds || []));
        const record = {
          id,
          courseId: payload.courseId,
          title: payload.title.trim(),
          message: payload.message.trim(),
          category: payload.category || "general",
          pinned: Boolean(payload.pinned),
          priority: payload.priority || "normal",
          requiresAcknowledgement: Boolean(payload.requiresAcknowledgement),
          status: payload.status === "draft" ? "draft" : "published",
          author: course?.instructor || "Prof. Sharma",
          publishedAt: now,
          linkedResourceIds: linkedResIds,
          prepPackId: payload.prepPackId || undefined,
          audienceCount: course?.enrolledCount ?? 200,
        };

        let nextFactLinks = prev.factLinks;
        if (record.status === "published" && linkedResIds.length > 0) {
          const relatedFactIds = Array.from(
            new Set(
              prev.factLinks
                .filter((l) => l.entityType === "resource" && linkedResIds.includes(l.entityId))
                .map((l) => l.factId)
            )
          );
          relatedFactIds.forEach((fid) => {
            if (
              !nextFactLinks.some(
                (l) => l.factId === fid && l.entityType === "announcement" && l.entityId === id
              )
            ) {
              nextFactLinks = [...nextFactLinks, { factId: fid, entityType: "announcement", entityId: id }];
            }
          });
        }

        return {
          ...prev,
          announcements: existing
            ? prev.announcements.map((a) => (a.id === id ? record : a))
            : [record, ...prev.announcements],
          factLinks: nextFactLinks,
        };
      });

      return { id };
    },
    [commitOperation]
  );

  const addResourceFact = useCallback(
    (resourceId, { kind = "deadline", label, value, timeLabel = "", page }) => {
      const resource = stateRef.current.resources.find((r) => r.id === resourceId);
      if (!resource) {
        throw new Error("Target resource not found.");
      }
      const trimmedVal = String(value || "").trim();
      if (!trimmedVal) {
        throw new Error("Please enter a valid value.");
      }
      if (
        isDateFactKind(kind) &&
        (!/^\d{4}-\d{2}-\d{2}$/.test(trimmedVal) ||
          Number.isNaN(Date.parse(trimmedVal)) ||
          new Date(trimmedVal).toISOString().slice(0, 10) !== trimmedVal)
      ) {
        throw new Error("Please select a valid calendar date.");
      }

      const now = new Date().toISOString();
      const factId = `fact-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const cleanLabel = (label || "").trim() || `${resource.title} submission deadline`;

      setState((prev) => {
        const res = prev.resources.find((r) => r.id === resourceId);
        if (!res) return prev;
        const newFact = {
          id: factId,
          courseId: res.courseId,
          kind,
          label: cleanLabel,
          value: trimmedVal,
          timeLabel: (timeLabel || "").trim(),
          timeZone: "IST",
          revision: 1,
          updatedAt: now,
          isUserCreated: true,
        };

        const newLinks = [
          {
            factId,
            entityType: "resource",
            entityId: resourceId,
            ...(page ? { page: Number(page) } : {}),
          },
          { factId, entityType: "module", entityId: res.moduleId },
        ];

        // Link any Prep Packs already referencing this resource
        (prev.prepPacks || []).forEach((pack) => {
          if (pack.resourceIds?.includes(resourceId) || pack.requiredResourceIds?.includes(resourceId)) {
            newLinks.push({ factId, entityType: "prepPack", entityId: pack.id });
          }
        });

        // Link any published announcements referencing this resource
        (prev.announcements || []).forEach((ann) => {
          if (ann.status === "published" && ann.linkedResourceIds?.includes(resourceId)) {
            newLinks.push({ factId, entityType: "announcement", entityId: ann.id });
          }
        });

        return {
          ...prev,
          facts: [...prev.facts, newFact],
          factLinks: [...prev.factLinks, ...newLinks],
        };
      });

      return { factId };
    },
    [setState]
  );

  const updateDraftFact = useCallback(
    (factId, { label, value, timeLabel, page }) => {
      const target = stateRef.current.facts.find((f) => f.id === factId);
      if (!target) {
        throw new Error("Course fact not found.");
      }
      const trimmedVal = String(value || "").trim();
      if (!trimmedVal) {
        throw new Error("Please enter a valid value.");
      }
      if (
        isDateFactKind(target.kind) &&
        (!/^\d{4}-\d{2}-\d{2}$/.test(trimmedVal) ||
          Number.isNaN(Date.parse(trimmedVal)) ||
          new Date(trimmedVal).toISOString().slice(0, 10) !== trimmedVal)
      ) {
        throw new Error("Please select a valid calendar date.");
      }

      const now = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        facts: prev.facts.map((f) =>
          f.id === factId
            ? {
                ...f,
                label: label ? label.trim() : f.label,
                value: trimmedVal,
                timeLabel: timeLabel !== undefined ? timeLabel.trim() : f.timeLabel,
                updatedAt: now,
              }
            : f
        ),
        factLinks:
          page !== undefined
            ? prev.factLinks.map((l) =>
                l.factId === factId && l.entityType === "resource"
                  ? { ...l, page: page ? Number(page) : undefined }
                  : l
              )
            : prev.factLinks,
      }));
    },
    [setState]
  );

  const saveOrPublishPrepPack = useCallback(
    ({
      id,
      courseId,
      moduleId,
      title,
      subtitle,
      instructions,
      prepDeadline,
      requiredResourceIds = [],
      optionalResourceIds = [],
      estimatedMinutes,
      status = "published",
      purpose,
    }) => {
      const cleanTitle = (title || "").trim();
      if (!cleanTitle) {
        throw new Error("Preparation pack title is required.");
      }
      const cleanStatus = status === "draft" ? "draft" : "published";
      const now = new Date().toISOString();
      const packId = id || `pack-${courseId}-${Date.now()}`;

      setState((prev) => {
        const existing = (prev.prepPacks || []).find((p) => p.id === packId);
        const courseResMap = new Map(
          prev.resources.filter((r) => r.courseId === courseId).map((r) => [r.id, r])
        );

        const isEligibleForPack = (resId) => {
          const r = courseResMap.get(resId);
          if (!r) return false;
          if (cleanStatus === "published") return r.status === "published";
          return true;
        };

        const reqIds = Array.from(new Set(requiredResourceIds)).filter(isEligibleForPack);
        const reqSet = new Set(reqIds);
        const optIds = Array.from(new Set(optionalResourceIds)).filter(
          (rid) => !reqSet.has(rid) && isEligibleForPack(rid)
        );
        const allResIds = [...reqIds, ...optIds];

        let nextFacts = prev.facts;
        let nextFactLinks = prev.factLinks;
        let prepFactId = existing?.prepFactId;

        if (prepDeadline && /^\d{4}-\d{2}-\d{2}$/.test(prepDeadline)) {
          if (prepFactId && nextFacts.some((f) => f.id === prepFactId)) {
            nextFacts = nextFacts.map((f) =>
              f.id === prepFactId
                ? {
                    ...f,
                    value: prepDeadline,
                    label: `${cleanTitle} target date`,
                    updatedAt: now,
                  }
                : f
            );
          } else {
            prepFactId = `fact-prep-${Date.now()}`;
            nextFacts = [
              ...nextFacts,
              {
                id: prepFactId,
                courseId,
                kind: "prep_date",
                label: `${cleanTitle} target date`,
                value: prepDeadline,
                timeLabel: "Before class",
                timeZone: "IST",
                revision: 1,
                updatedAt: now,
                isUserCreated: true,
              },
            ];
            nextFactLinks = [
              ...nextFactLinks,
              { factId: prepFactId, entityType: "prepPack", entityId: packId },
            ];
          }
        }

        // Also link any existing resource facts of included resources to this Prep Pack so updates synchronize
        const linkedResourceFactIds = Array.from(
          new Set(
            nextFactLinks
              .filter((l) => l.entityType === "resource" && allResIds.includes(l.entityId))
              .map((l) => l.factId)
          )
        );
        linkedResourceFactIds.forEach((fid) => {
          if (
            !nextFactLinks.some(
              (l) => l.factId === fid && l.entityType === "prepPack" && l.entityId === packId
            )
          ) {
            nextFactLinks = [
              ...nextFactLinks,
              { factId: fid, entityType: "prepPack", entityId: packId },
            ];
          }
        });

        const computedMinutes =
          Number(estimatedMinutes) > 0
            ? Number(estimatedMinutes)
            : reqIds.reduce(
                (sum, rid) => sum + (courseResMap.get(rid)?.estimatedMinutes || 0),
                0
              );

        const nextPack = {
          id: packId,
          courseId,
          purpose: purpose || existing?.purpose || "course",
          moduleId: moduleId || existing?.moduleId || "",
          title: cleanTitle,
          subtitle: (subtitle || "").trim() || "Class preparation pack",
          instructions: (instructions || "").trim() || "Review the selected readings before the next lecture.",
          resourceIds: allResIds,
          requiredResourceIds: reqIds,
          prepFactId,
          submissionFactId: existing?.submissionFactId,
          status: cleanStatus,
          estimatedMinutes: computedMinutes,
          publishedAt: existing?.publishedAt || now,
          updatedAt: now,
        };

        return {
          ...prev,
          prepPacks: existing
            ? prev.prepPacks.map((p) => (p.id === packId ? nextPack : p))
            : [nextPack, ...(prev.prepPacks || [])],
          facts: nextFacts,
          factLinks: nextFactLinks,
        };
      });

      return { packId };
    },
    [setState]
  );

  const publishFactCorrection = useCallback(
    ({
      factId,
      newValue,
      timeLabel,
      page,
      note,
      reason,
      classification = "administrative",
      affectedConceptId,
      announcementTitle,
      announcementMessage,
      operationId,
    }) => {
      if (operationId && stateRef.current.operationIds?.includes(operationId)) {
        return { duplicate: true };
      }

      const targetFact = stateRef.current.facts.find((f) => f.id === factId);
      if (!targetFact) {
        throw new Error("Course fact not found.");
      }
      const trimmedVal = String(newValue || "").trim();
      if (!trimmedVal || trimmedVal === targetFact.value) {
        throw new Error("New value must differ from the current value.");
      }
      if (
        isDateFactKind(targetFact.kind) &&
        (!/^\d{4}-\d{2}-\d{2}$/.test(trimmedVal) ||
          Number.isNaN(Date.parse(trimmedVal)) ||
          new Date(trimmedVal).toISOString().slice(0, 10) !== trimmedVal)
      ) {
        throw new Error("Please select a valid calendar date.");
      }

      const now = new Date().toISOString();
      const nextRevision = targetFact.revision + 1;
      const announcementId = `ann-corr-${Date.now()}`;
      const changeId = `chg-${Date.now()}`;

      commitOperation(operationId, (prev) => {
        const fact = prev.facts.find((f) => f.id === factId);
        if (!fact) return prev;
        const course = prev.courses.find((c) => c.id === fact.courseId);
        const linkedResourceIds = prev.factLinks
          .filter((l) => l.factId === factId && l.entityType === "resource")
          .map((l) => l.entityId);
        const linkedPrepPack = prev.factLinks.find(
          (l) => l.factId === factId && l.entityType === "prepPack"
        );

        const updatedFacts = prev.facts.map((f) =>
          f.id === factId
            ? {
                ...f,
                value: trimmedVal,
                timeLabel: timeLabel !== undefined ? timeLabel.trim() : f.timeLabel,
                revision: nextRevision,
                updatedAt: now,
              }
            : f
        );

        let updatedFactLinks = prev.factLinks;
        if (page !== undefined) {
          updatedFactLinks = prev.factLinks.map((l) =>
            l.factId === factId && l.entityType === "resource"
              ? { ...l, page: page ? Number(page) : undefined }
              : l
          );
        }

        const newChange = {
          id: changeId,
          factId,
          oldValue: fact.value,
          newValue: trimmedVal,
          revision: nextRevision,
          classification,
          note: note.trim(),
          reason: (reason || "").trim(),
          actorId: course?.instructor || "Prof. Sharma",
          publishedAt: now,
          announcementId,
        };

        const updatedStudyPlanTasks = isDateFactKind(fact.kind)
          ? proposeDeadlineSchedule(
              prev.studyPlanTasks || [],
              factId,
              trimmedVal,
              fact.value
            )
          : prev.studyPlanTasks || [];

        const affectedConceptIds = affectedConceptId ? [affectedConceptId] : linkedResourceIds.flatMap(id => prev.materialConceptLinks?.[id] || []);
        const nextRechecks = classification === "conceptual" ? [
          ...buildKnowledgeRechecks(prev, { courseId: fact.courseId, conceptIds: affectedConceptIds, resourceIds: linkedResourceIds, createdAt: now, id: `recheck-${changeId}`, factChangeId: changeId, summary: note.trim() || announcementTitle.trim() }),
          ...(prev.knowledgeRechecks || []),
        ] : prev.knowledgeRechecks || [];

        const companionAnnouncement = {
          id: announcementId,
          courseId: fact.courseId,
          title: announcementTitle.trim(),
          message: announcementMessage.trim(),
          category: isDateFactKind(fact.kind) ? "deadline_change" : "material",
          pinned: false,
          priority: "important",
          requiresAcknowledgement: false,
          status: "published",
          author: course?.instructor || "Prof. Sharma",
          publishedAt: now,
          linkedResourceIds,
          prepPackId: linkedPrepPack?.entityId,
          factChangeId: changeId,
          factId,
          audienceCount: course?.enrolledCount ?? 200,
        };

        return {
          ...prev,
          factLinks: [...updatedFactLinks, { factId, entityType: "announcement", entityId: announcementId }],
          facts: updatedFacts,
          factChanges: [newChange, ...prev.factChanges],
          announcements: [companionAnnouncement, ...prev.announcements],
          studyPlanTasks: updatedStudyPlanTasks,
          knowledgeRechecks: nextRechecks,
        };
      });

      return { changeId, announcementId, revision: nextRevision };
    },
    [commitOperation]
  );

  // --- Academic Learning Repair System Actions (Phases 1-4) ---

  const markRevisionReviewed = useCallback((resourceId) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const resource = prev.resources.find((r) => r.id === resourceId);
      if (!resource) return prev;
      const revIds = (prev.revisions || [])
        .filter((rev) => rev.resourceId === resourceId)
        .map((rev) => rev.id);
      return {
        ...prev,
        revisionReviews: {
          ...(prev.revisionReviews || {}),
          [resourceId]: {
            reviewedVersion: resource.version || 1,
            reviewedRevisionIds: revIds,
            reviewedAt: now,
          },
        },
      };
    });
  }, [setState]);

  const setResourceUnderstanding = useCallback((resourceId, status) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const resource = prev.resources.find((r) => r.id === resourceId);
      if (!resource) return prev;
      return {
        ...prev,
        studentUnderstanding: {
          ...(prev.studentUnderstanding || {}),
          [resourceId]: {
            status,
            version: resource.version || 1,
            updatedAt: now,
          },
        },
      };
    });
  }, [setState]);

  const submitDifficultyReport = useCallback(
    ({
      courseId = null,
      moduleId = null,
      resourceId = null,
      title = "",
      location = "",
      category = "concept",
      note = "",
      simulateFailure = false,
      operationId = null,
    }) => {
      const trimmedNote = (note || "").trim();
      const trimmedTitle = (title || "").trim();
      const trimmedLoc = (location || "").trim() || "General";
      if (!trimmedNote) {
        return { ok: false, error: "Please describe what you are struggling with so your professor can help." };
      }
      if (simulateFailure) {
        return {
          ok: false,
          error: "Simulated submission failure: your question could not be saved. Your text is preserved — please retry.",
        };
      }

      const prevSnapshot = stateRef.current;
      const resource = resourceId
        ? prevSnapshot.resources.find((r) => r.id === resourceId) || null
        : null;
      if (resourceId && !resource) {
        return { ok: false, error: "This resource could not be found." };
      }
      const targetCourseId = resource?.courseId || courseId || prevSnapshot.activeCourseId;
      const targetModuleId = resource?.moduleId || moduleId || null;

      const existingDuplicate = (prevSnapshot.difficultyReports || []).find(
        (rep) =>
          rep.studentId === "demo-student" &&
          rep.courseId === targetCourseId &&
          (rep.resourceId || null) === (resource?.id || null) &&
          ["open", "awaiting_response", "under_review", "followup_needed"].includes(rep.status) &&
          (rep.location || "General").toLowerCase() === trimmedLoc.toLowerCase() &&
          (rep.note || "").trim().toLowerCase() === trimmedNote.toLowerCase()
      );
      if (existingDuplicate) {
        return {
          ok: false,
          duplicate: true,
          error: "You already submitted this question.",
        };
      }

      const now = new Date().toISOString();
      const resolvedTitle =
        trimmedTitle ||
        (resource
          ? `${resource.title} — ${trimmedLoc}`
          : trimmedNote.split("\n")[0].slice(0, 72));

      const newReport = {
        id: `rep-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        courseId: targetCourseId,
        moduleId: targetModuleId,
        resourceId: resource?.id || null,
        resourceVersion: resource ? resource.version || 1 : null,
        studentId: "demo-student",
        title: resolvedTitle,
        location: trimmedLoc,
        category: category || "concept",
        note: trimmedNote,
        createdAt: now,
        updatedAt: now,
        status: "awaiting_response",
        responses: [],
        resolvedAt: null,
        linkedFactChangeIds: [],
        linkedRevisionIds: [],
        willAddressInClass: false,
        groupId: null,
      };

      commitOperation(operationId, (prev) => ({
        ...prev,
        difficultyReports: [newReport, ...(prev.difficultyReports || [])],
        studentUnderstanding: resource
          ? {
              ...(prev.studentUnderstanding || {}),
              [resource.id]: {
                status: "clarification",
                version: resource.version || 1,
                updatedAt: now,
              },
            }
          : prev.studentUnderstanding || {},
      }));

      return { ok: true, report: newReport };
    },
    [commitOperation]
  );

  const updateDifficultyReport = useCallback((reportId, updates) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      difficultyReports: (prev.difficultyReports || []).map((rep) =>
        rep.id === reportId && (rep.status === "open" || rep.status === "awaiting_response")
          ? {
              ...rep,
              title: updates.title !== undefined ? updates.title.trim() || rep.title : rep.title,
              location: updates.location !== undefined ? updates.location.trim() || "General" : rep.location,
              category: updates.category ?? rep.category,
              note: updates.note !== undefined ? updates.note.trim() : rep.note,
              updatedAt: now,
            }
          : rep
      ),
    }));
  }, [setState]);

  const withdrawDifficultyReport = useCallback((reportId) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      difficultyReports: (prev.difficultyReports || []).map((rep) =>
        rep.id === reportId && ["open", "awaiting_response", "under_review"].includes(rep.status)
          ? { ...rep, status: "withdrawn", updatedAt: now }
          : rep
      ),
    }));
  }, [setState]);

  const updateIssueGroup = useCallback((groupId, updates) => {
    setState((prev) => ({
      ...prev,
      issueGroups: {
        ...(prev.issueGroups || {}),
        [groupId]: {
          ...(prev.issueGroups?.[groupId] || {}),
          ...updates,
          updatedAt: new Date().toISOString(),
        },
      },
    }));
  }, [setState]);

  const mergeIssueGroups = useCallback((sourceGroupIds, targetGroupId) => {
    const sourceSet = new Set(sourceGroupIds || []);
    if (!targetGroupId || sourceSet.size === 0) return;
    setState((prev) => ({
      ...prev,
      difficultyReports: (prev.difficultyReports || []).map((rep) => {
        const normLoc = String(rep.location || "General").trim().toLowerCase().replace(/\s+/g, " ").replace(/[^\w\s\-.:]/g, "");
        const defaultKey = `${rep.courseId}::${rep.resourceId}::v${rep.resourceVersion || 1}::${normLoc}::${rep.category || "concept"}`;
        const currentKey = rep.groupId || defaultKey;
        if (sourceSet.has(currentKey)) {
          return { ...rep, groupId: targetGroupId };
        }
        return rep;
      }),
    }));
  }, [setState]);

  const separateIssueReport = useCallback((reportId) => {
    setState((prev) => ({
      ...prev,
      difficultyReports: (prev.difficultyReports || []).map((rep) =>
        rep.id === reportId ? { ...rep, groupId: `custom-group-${reportId}` } : rep
      ),
    }));
  }, [setState]);

  const publishClarification = useCallback(
    ({
      issueGroupId = null,
      resourceId,
      title,
      location,
      category,
      explanation,
      linkedResourceIds = [],
      publishAnnouncement = false,
      selfCheck = null,
      operationId = null,
    }) => {
      const now = new Date().toISOString();
      const snap = stateRef.current;
      const resource = snap.resources.find((r) => r.id === resourceId);
      if (!resource) return { ok: false, error: "Resource not found." };
      const course = snap.courses.find((c) => c.id === resource.courseId);

      const clarificationId = `clr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const announcementId = publishAnnouncement ? `ann-clr-${Date.now()}` : null;

      commitOperation(operationId, (prev) => {
        const newClarification = {
          id: clarificationId,
          courseId: resource.courseId,
          resourceId: resource.id,
          resourceVersion: resource.version || 1,
          issueGroupId,
          title: (title || `${resource.title} — Clarification`).trim(),
          location: (location || "General").trim(),
          category: category || "concept",
          explanation: (explanation || "").trim(),
          linkedResourceIds: Array.from(new Set((linkedResourceIds || []).filter(Boolean))),
          announcementId,
          selfCheck:
            selfCheck && selfCheck.question?.trim()
              ? {
                  question: selfCheck.question.trim(),
                  options: (selfCheck.options || []).map((o) => o.trim()).filter(Boolean),
                  correctIndex: Number(selfCheck.correctIndex || 0),
                  explanation: (selfCheck.explanation || "").trim(),
                }
              : null,
          status: "published",
          supersededByVersion: null,
          publishedAt: now,
          updatedAt: now,
        };

        const nextGroups = issueGroupId
          ? {
              ...(prev.issueGroups || {}),
              [issueGroupId]: {
                ...(prev.issueGroups?.[issueGroupId] || {}),
                status: "resolved",
                clarificationId,
                updatedAt: now,
              },
            }
          : prev.issueGroups || {};

        const nextReports = (prev.difficultyReports || []).map((rep) => {
          const normLoc = String(rep.location || "General").trim().toLowerCase().replace(/\s+/g, " ").replace(/[^\w\s\-.:]/g, "");
          const defaultKey = `${rep.courseId}::${rep.resourceId}::v${rep.resourceVersion || 1}::${normLoc}::${rep.category || "concept"}`;
          const key = rep.groupId || defaultKey;
          if ((issueGroupId && key === issueGroupId) || (!issueGroupId && rep.resourceId === resourceId && ["open", "awaiting_response", "under_review", "followup_needed"].includes(rep.status))) {
            const sharedResp = {
              id: `resp-shared-${clarificationId}`,
              authorRole: "professor",
              authorId: course?.instructor || "Prof. Sharma",
              content: newClarification.explanation,
              createdAt: now,
              linkedResourceIds: newClarification.linkedResourceIds,
              visibility: "shared",
              sharedClarificationId: clarificationId,
            };
            return {
              ...rep,
              status: "answered",
              updatedAt: now,
              responses: [...(rep.responses || []), sharedResp],
            };
          }
          return rep;
        });

        let nextAnnouncements = prev.announcements;
        if (announcementId) {
          nextAnnouncements = [
            {
              id: announcementId,
              courseId: resource.courseId,
              title: `Clarification: ${newClarification.title}`,
              message: `${newClarification.explanation}`,
              category: "material",
              pinned: false,
              priority: "normal",
              requiresAcknowledgement: false,
              status: "published",
              author: course?.instructor || "Prof. Sharma",
              publishedAt: now,
              linkedResourceIds: Array.from(new Set([resourceId, ...newClarification.linkedResourceIds])),
              audienceCount: course?.enrolledCount ?? 200,
            },
            ...prev.announcements,
          ];
        }

        return {
          ...prev,
          clarifications: [newClarification, ...(prev.clarifications || [])],
          issueGroups: nextGroups,
          difficultyReports: nextReports,
          announcements: nextAnnouncements,
        };
      });

      return { ok: true, clarificationId, announcementId };
    },
    [commitOperation]
  );

  const submitClarificationFollowup = useCallback(
    ({ clarificationId, outcome, selfCheckAnswerIndex = null }) => {
      const now = new Date().toISOString();
      setState((prev) => {
        const clr = (prev.clarifications || []).find((c) => c.id === clarificationId);
        if (!clr) return prev;
        const selfCheckAttempted = selfCheckAnswerIndex !== null && selfCheckAnswerIndex !== undefined;
        const selfCheckCorrect =
          selfCheckAttempted && clr.selfCheck
            ? Number(selfCheckAnswerIndex) === Number(clr.selfCheck.correctIndex)
            : null;

        const filtered = (prev.clarificationFollowups || []).filter(
          (f) => !(f.clarificationId === clarificationId && f.studentId === "demo-student")
        );

        return {
          ...prev,
          clarificationFollowups: [
            {
              id: `flw-${clarificationId}-demo`,
              clarificationId,
              resourceId: clr.resourceId,
              courseId: clr.courseId,
              studentId: "demo-student",
              outcome,
              selfCheckAttempted,
              selfCheckCorrect,
              respondedAt: now,
            },
            ...filtered,
          ],
        };
      });
    },
    [setState]
  );

  const dismissRevisionItem = useCallback((itemId) => {
    setState((prev) => {
      if ((prev.dismissedRevisionIds || []).includes(itemId)) return prev;
      return {
        ...prev,
        dismissedRevisionIds: [...(prev.dismissedRevisionIds || []), itemId],
      };
    });
  }, [setState]);

  const markClarificationThreadRead = useCallback((threadId) => {
    setState((prev) => {
      const thread = (prev.difficultyReports || []).find((r) => r.id === threadId);
      if (!thread) return prev;
      const profResponses = (thread.responses || []).filter((r) => r.authorRole === "professor");
      const latest = profResponses.at(-1);
      if (!latest) return prev;
      if (prev.clarificationActivity?.[threadId]?.lastReadResponseId === latest.id) return prev;
      return {
        ...prev,
        clarificationActivity: {
          ...(prev.clarificationActivity || {}),
          [threadId]: {
            ...(prev.clarificationActivity?.[threadId] || {}),
            lastReadResponseId: latest.id,
            readAt: new Date().toISOString(),
          },
        },
      };
    });
  }, [setState]);

  const setClarificationThreadStatus = useCallback((threadId, nextStatus, extra = {}) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      difficultyReports: (prev.difficultyReports || []).map((rep) => {
        if (rep.id !== threadId) return rep;
        return {
          ...rep,
          status: nextStatus,
          resolvedAt: nextStatus === "resolved" ? now : nextStatus === "answered" || nextStatus === "followup_needed" ? null : rep.resolvedAt,
          willAddressInClass: extra.willAddressInClass !== undefined ? extra.willAddressInClass : rep.willAddressInClass,
          updatedAt: now,
        };
      }),
    }));
  }, [setState]);

  const submitClarificationFollowupMessage = useCallback(({ threadId, content, operationId = null }) => {
    const trimmed = (content || "").trim();
    if (!trimmed) return { ok: false, error: "Please enter your follow-up question." };

    const snap = stateRef.current;
    const thread = (snap.difficultyReports || []).find((r) => r.id === threadId);
    if (!thread) return { ok: false, error: "Clarification thread not found." };

    const lastMsg = (thread.responses || []).at(-1);
    if (lastMsg && lastMsg.authorRole === "student" && lastMsg.content.trim().toLowerCase() === trimmed.toLowerCase()) {
      return { ok: false, duplicate: true, error: "You already sent this follow-up message." };
    }

    const now = new Date().toISOString();
    const followupMsg = {
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      authorRole: "student",
      authorId: "demo-student",
      content: trimmed,
      createdAt: now,
      visibility: "private",
    };

    commitOperation(operationId, (prev) => ({
      ...prev,
      difficultyReports: (prev.difficultyReports || []).map((rep) =>
        rep.id === threadId
          ? {
              ...rep,
              status: "followup_needed",
              resolvedAt: null,
              updatedAt: now,
              responses: [...(rep.responses || []), followupMsg],
            }
          : rep
      ),
    }));

    return { ok: true, message: followupMsg };
  }, [commitOperation]);

  const publishThreadResponse = useCallback(({
    threadId,
    content,
    linkedResourceIds = [],
    linkedPrepPackId = "",
    reviewInstructions = "",
    sectionReference = "",
    willAddressInClass = false,
    relatedFactChangeId = null,
    relatedRevisionId = null,
    simulateFailure = false,
    operationId = null,
  }) => {
    const trimmed = (content || "").trim();
    if (!trimmed) return { ok: false, error: "Please enter an explanation before publishing." };
    if (simulateFailure) {
      return {
        ok: false,
        error: "Simulated publication failure: response was not published. Your draft is preserved.",
      };
    }

    const snap = stateRef.current;
    const thread = (snap.difficultyReports || []).find((r) => r.id === threadId);
    if (!thread) return { ok: false, error: "Clarification thread not found." };
    const course = snap.courses.find((c) => c.id === thread.courseId);

    const now = new Date().toISOString();
    const newResponse = {
      id: `resp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      authorRole: "professor",
      authorId: course?.instructor || "Prof. Sharma",
      content: trimmed,
      createdAt: now,
      linkedResourceIds: Array.from(new Set((linkedResourceIds || []).filter(Boolean))),
      linkedPrepPackId: linkedPrepPackId || null,
      reviewInstructions: (reviewInstructions || "").trim(),
      sectionReference: (sectionReference || "").trim(),
      relatedFactChangeId,
      relatedRevisionId,
      visibility: "private",
    };

    commitOperation(operationId, (prev) => {
      const nextDrafts = { ...(prev.clarificationDrafts || {}) };
      delete nextDrafts[threadId];

      return {
        ...prev,
        clarificationDrafts: nextDrafts,
        difficultyReports: (prev.difficultyReports || []).map((rep) =>
          rep.id === threadId
            ? {
                ...rep,
                status: "answered",
                willAddressInClass: Boolean(willAddressInClass),
                updatedAt: now,
                responses: [...(rep.responses || []), newResponse],
              }
            : rep
        ),
      };
    });

    return { ok: true, response: newResponse };
  }, [commitOperation]);

  const saveClarificationDraft = useCallback((key, draft) => {
    setState((prev) => ({
      ...prev,
      clarificationDrafts: {
        ...(prev.clarificationDrafts || {}),
        [key]: { ...draft, savedAt: new Date().toISOString() },
      },
    }));
  }, [setState]);

  const clearClarificationDraft = useCallback((key) => {
    setState((prev) => {
      const nextDrafts = { ...(prev.clarificationDrafts || {}) };
      delete nextDrafts[key];
      return { ...prev, clarificationDrafts: nextDrafts };
    });
  }, [setState]);

  const linkFactChangeToThread = useCallback((threadId, factChangeId) => {
    if (!threadId || !factChangeId) return;
    setState((prev) => ({
      ...prev,
      difficultyReports: (prev.difficultyReports || []).map((rep) =>
        rep.id === threadId
          ? {
              ...rep,
              linkedFactChangeIds: Array.from(
                new Set([...(rep.linkedFactChangeIds || []), factChangeId])
              ),
              updatedAt: new Date().toISOString(),
            }
          : rep
      ),
    }));
  }, [setState]);

  const linkRevisionToThread = useCallback((threadId, revisionId) => {
    if (!threadId || !revisionId) return;
    setState((prev) => ({
      ...prev,
      difficultyReports: (prev.difficultyReports || []).map((rep) =>
        rep.id === threadId
          ? {
              ...rep,
              linkedRevisionIds: Array.from(
                new Set([...(rep.linkedRevisionIds || []), revisionId])
              ),
              updatedAt: new Date().toISOString(),
            }
          : rep
      ),
    }));
  }, [setState]);

  // --- Intelligent Learning Experience Actions (Version 6) ---

  const submitLearningAttempt = useCallback(
    ({
      courseId,
      conceptId,
      resourceId = null,
      questionId,
      selectedIndex,
      confidence = null,
      hintsUsed = 0,
      answerRevealed = false,
      mode = "practice",
    }) => {
      const question = (stateRef.current.conceptQuestions || []).find((q) => q.id === questionId);
      if (!question) throw new Error("Question not found.");
      if ((courseId && courseId !== question.courseId) || (conceptId && conceptId !== question.conceptId) || (resourceId && question.resourceId && resourceId !== question.resourceId)) throw new Error("Question does not belong to the selected learning resource.");

      let isCorrect = false;
      let effectiveIndex = selectedIndex;
      if (typeof selectedIndex === "number" && Number.isInteger(selectedIndex)) {
        if (selectedIndex < 0 || selectedIndex >= question.options.length) throw new Error("Select a valid answer.");
        isCorrect = Number(selectedIndex) === Number(question.correctIndex);
      } else if (typeof selectedIndex === "string") {
        const correctIds = question.correctOptionIds || (question.options[question.correctIndex] ? [question.options[question.correctIndex].id] : []);
        isCorrect = correctIds.includes(selectedIndex);
        effectiveIndex = question.options.findIndex((o) => (typeof o === "object" ? o.id === selectedIndex : false));
        if (effectiveIndex === -1) effectiveIndex = 0;
      } else {
        throw new Error("Select a valid answer.");
      }
      const now = new Date().toISOString();
      const attemptId = `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const res = question.resourceId
        ? (stateRef.current.resources || []).find((r) => r.id === question.resourceId)
        : null;
      const immediateRetry = (stateRef.current.learningAttempts || []).some(a => a.studentId === "demo-student" && a.questionId === questionId && a.materialVersion === (res?.version || 1) && Date.parse(now) - Date.parse(a.createdAt) < 60 * 60 * 1000);
      const assisted = answerRevealed || immediateRetry || Number(hintsUsed) > 0;
      const independentSuccess = isCorrect && !assisted;

      setState((prev) => {
        const nextAttempt = {
          id: attemptId,
          studentId: "demo-student",
          courseId: question.courseId,
          conceptId: question.conceptId,
          resourceId: question.resourceId || null,
          questionId,
          selectedIndex: Number(effectiveIndex),
          isCorrect,
          confidence: !answerRevealed && !immediateRetry && confidence != null && Number.isFinite(Number(confidence)) && Number(confidence) >= 0 && Number(confidence) <= 100 ? Number(confidence) : null,
          hintsUsed: Math.max(0, Number(hintsUsed) || 0),
          answerRevealed: Boolean(answerRevealed || immediateRetry),
          assisted,
          mode,
          createdAt: now,
          materialVersion: res?.version || 1,
          materialVersions: Object.fromEntries((prev.resources || []).filter(r => r.courseId === question.courseId && (prev.materialConceptLinks?.[r.id] || []).includes(question.conceptId)).map(r => [r.id, r.version || 1])),
        };

        let nextMistakes = [...(prev.mistakeNotebook || [])];
        if (!isCorrect) {
          const repeated = nextMistakes.find(m => m.studentId === "demo-student" && m.courseId === nextAttempt.courseId && m.questionId === questionId && m.status === "open");
          if (repeated) {
            nextMistakes = nextMistakes.map(m => m.id === repeated.id ? { ...m, attemptIds: [...(m.attemptIds || [m.attemptId]), attemptId], occurrenceCount: (m.occurrenceCount || 1) + 1, lastAttemptAt: now, selectedIndex: Number(selectedIndex) } : m);
          } else nextMistakes.unshift({
            id: `mist-${attemptId}`,
            studentId: "demo-student",
            courseId: nextAttempt.courseId,
            conceptId: nextAttempt.conceptId,
            resourceId: nextAttempt.resourceId,
            questionId,
            attemptId,
            selectedIndex: Number(selectedIndex),
            note: "",
            status: "open",
            resolvedAt: null,
            resolutionAttemptId: null,
            createdAt: now,
          });
        } else if (independentSuccess) {
          // Resolve open mistakes for the same concept/question when answered correctly
          nextMistakes = nextMistakes.map((m) =>
            m.studentId === "demo-student" &&
            m.courseId === nextAttempt.courseId &&
            m.status === "open" &&
            (m.questionId === questionId || m.conceptId === nextAttempt.conceptId)
              ? { ...m, status: "resolved", resolvedAt: now, resolutionAttemptId: attemptId }
              : m
          );
        }

        const nextRechecks = independentSuccess
          ? (prev.knowledgeRechecks || []).map((rec) =>
              rec.conceptId === nextAttempt.conceptId &&
              rec.courseId === nextAttempt.courseId &&
              Date.parse(now) >= Date.parse(rec.createdAt) &&
              (!rec.materialVersion || (nextAttempt.materialVersions[rec.resourceId] || 0) >= rec.materialVersion) &&
              rec.affectedStudentIds?.includes("demo-student") &&
              !rec.completedByStudentIds?.includes("demo-student")
                ? {
                    ...rec,
                    completedByStudentIds: [...(rec.completedByStudentIds || []), "demo-student"],
                  }
                : rec
            )
          : prev.knowledgeRechecks || [];

        const nextExternal = { ...(prev.externalLearning || {}) };
        if (independentSuccess && nextExternal[nextAttempt.conceptId]?.status === "self_assessed") {
          nextExternal[nextAttempt.conceptId] = {
            ...nextExternal[nextAttempt.conceptId],
            status: "verified",
            verifiedAt: now,
          };
        }

        return {
          ...prev,
          learningAttempts: [...(prev.learningAttempts || []), nextAttempt],
          mistakeNotebook: nextMistakes,
          knowledgeRechecks: nextRechecks,
          externalLearning: nextExternal,
        };
      });

      return { attemptId, isCorrect, independent: independentSuccess, assisted, correctIndex: question.correctIndex };
    },
    [setState]
  );

  const saveMistakeNote = useCallback((mistakeId, note) => {
    setState((prev) => ({
      ...prev,
      mistakeNotebook: (prev.mistakeNotebook || []).map((m) =>
        m.id === mistakeId ? { ...m, note: String(note || "") } : m
      ),
    }));
  }, [setState]);

  const submitConfusionReport = useCallback(
    ({ courseId, resourceId, moduleId, conceptId = null, rating, topicNote = "", difficultyCategory = "" }) => {
      if (!resourceId || !rating) throw new Error("Rating and resource are required.");
      const resource = (stateRef.current.resources || []).find(r => r.id === resourceId);
      if (!resource || (courseId && resource.courseId !== courseId) || !["clear", "somewhat_confusing", "very_confusing"].includes(rating)) throw new Error("Select valid feedback for this course material.");
      const now = new Date().toISOString();
      setState((prev) => {
        const res = (prev.resources || []).find((r) => r.id === resourceId);
        const derivedConcept =
          conceptId || (prev.materialConceptLinks?.[resourceId] || [])[0] || null;
        const filtered = (prev.confusionReports || []).filter(
          (r) => !(r.studentId === "demo-student" && r.resourceId === resourceId)
        );
        return {
          ...prev,
          confusionReports: [
            ...filtered,
            {
              id: `conf-${Date.now()}`,
              courseId: courseId || res?.courseId || prev.activeCourseId,
              resourceId,
              moduleId: moduleId || res?.moduleId,
              conceptId: derivedConcept,
              studentId: "demo-student",
              rating,
              topicNote: String(topicNote || "").trim(),
              difficultyCategory: ["concept", "example", "notation", "prerequisite", "instructions"].includes(difficultyCategory) ? difficultyCategory : "",
              createdAt: now,
            },
          ],
        };
      });
    },
    [setState]
  );

  const setExternalLearning = useCallback(({ conceptId, status = "self_assessed", note = "" }) => {
    if (!(stateRef.current.concepts || []).some(c => c.id === conceptId && c.courseId === stateRef.current.activeCourseId)) throw new Error("Choose a concept in the active course.");
    if (status && status !== "self_assessed") throw new Error("External learning is verified only by an independent assessment.");
    const now = new Date().toISOString();
    setState((prev) => {
      const nextMap = { ...(prev.externalLearning || {}) };
      if (!status) {
        delete nextMap[conceptId];
      } else {
        nextMap[conceptId] = {
          status,
          note: String(note || "").trim(),
          updatedAt: now,
          verifiedAt: null,
        };
      }
      return { ...prev, externalLearning: nextMap };
    });
  }, [setState]);

  const decideRecommendation = useCallback((recId, status, until = null) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      recommendationDecisions: {
        ...(prev.recommendationDecisions || {}),
        [`demo-student:${prev.activeCourseId}:${recId}`]: { status, at: now, until },
      },
    }));
  }, [setState]);

  const updateStudyPreferences = useCallback((prefs) => {
    setState((prev) => ({
      ...prev,
      studyPreferences: {
        ...(prev.studyPreferences || { dailyMinutes: 45, preferredDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], pace: "steady" }),
        ...prefs,
      },
    }));
  }, [setState]);

  const toggleStudyTask = useCallback((taskId) => {
    setState((prev) => ({
      ...prev,
      studyPlanTasks: (prev.studyPlanTasks || []).map((t) =>
        t.id === taskId
          ? { ...t, status: t.status === "completed" ? "pending" : "completed" }
          : t
      ),
    }));
  }, [setState]);

  const toggleStudyTaskLock = useCallback((taskId) => {
    setState((prev) => ({
      ...prev,
      studyPlanTasks: (prev.studyPlanTasks || []).map((t) =>
        t.id === taskId ? { ...t, locked: !t.locked } : t
      ),
    }));
  }, [setState]);

  const moveStudyTask = useCallback((taskId, scheduledDate) => {
    if (!validStudyDate(scheduledDate)) return;
    setState((prev) => ({
      ...prev,
      studyPlanTasks: (prev.studyPlanTasks || []).map((t) =>
        t.id === taskId && t.courseId === prev.activeCourseId && t.status === "pending" && !t.locked
          ? { ...t, scheduledDate, pendingSchedule: null, freshnessAdjustedReason: undefined } : t
      ),
    }));
  }, [setState]);

  const reorderStudyTasks = useCallback((activeId, overId) => {
    if (!activeId || !overId || activeId === overId) return;
    setState((prev) => {
      const list = [...(prev.studyPlanTasks || [])];
      const fromIdx = list.findIndex((t) => t.id === activeId);
      const toIdx = list.findIndex((t) => t.id === overId);
      if (fromIdx < 0 || toIdx < 0) return prev;
      if (list[fromIdx].courseId !== prev.activeCourseId || list[toIdx].courseId !== prev.activeCourseId ||
          list[fromIdx].status !== "pending" || list[toIdx].status !== "pending" || list[fromIdx].locked || list[toIdx].locked) return prev;
      const [moved] = list.splice(fromIdx, 1);
      list.splice(toIdx, 0, moved);
      return { ...prev, studyPlanTasks: list };
    });
  }, [setState]);

  const addStudyTask = useCallback((task) => {
    if (!task.title?.trim() || !validStudyDate(task.scheduledDate) || !validStudyDate(task.dueDate) ||
        !Number.isFinite(Number(task.estimatedMinutes)) || Number(task.estimatedMinutes) < 5 || Number(task.estimatedMinutes) > 180) return;
    setState((prev) => ({
      ...prev,
      studyPlanTasks: [
        {
          id: `task-${crypto.randomUUID()}`,
          status: "pending",
          locked: false,
          scheduledDate: studyToday(),
          dueDate: studyToday(),
          type: "practice",
          ...task,
          courseId: prev.activeCourseId,
          title: task.title.trim(),
          estimatedMinutes: Number(task.estimatedMinutes),
        },
        ...(prev.studyPlanTasks || []),
      ],
    }));
  }, [setState]);

  const applyStudySchedule = useCallback((suggestions) => {
    const dates = new Map(suggestions.filter(s => validStudyDate(s.scheduledDate)).map(s => [s.taskId, s.scheduledDate]));
    setState(prev => ({ ...prev, studyPlanTasks: (prev.studyPlanTasks || []).map(task =>
      task.courseId === prev.activeCourseId && task.status === "pending" && !task.locked && dates.has(task.id)
        ? { ...task, scheduledDate: dates.get(task.id), pendingSchedule: null,
            freshnessAdjustedReason: task.pendingSchedule ? `Accepted deadline adjustment to ${dates.get(task.id)}.` : undefined }
        : task) }));
  }, [setState]);

  const dismissStudyProposal = useCallback((taskId) => {
    setState(prev => ({ ...prev, studyPlanTasks: (prev.studyPlanTasks || []).map(task =>
      task.id === taskId && task.courseId === prev.activeCourseId ? { ...task, pendingSchedule: null } : task) }));
  }, [setState]);

  const updateConceptPrerequisites = useCallback((conceptId, prerequisiteIds) => {
    const cleanPrereqs = Array.from(new Set(prerequisiteIds || [])).filter((id) => id !== conceptId);
    const prevConcept = (stateRef.current.concepts || []).find((c) => c.id === conceptId);
    const prevPrereqs = prevConcept?.prerequisiteIds || [];
    const isStrictSubset = cleanPrereqs.every((id) => prevPrereqs.includes(id)) && cleanPrereqs.length < prevPrereqs.length;

    const nextConcepts = (stateRef.current.concepts || []).map((c) =>
      c.id === conceptId ? { ...c, prerequisiteIds: cleanPrereqs } : c
    );

    if (!isStrictSubset) {
      const check = validateConceptDag(nextConcepts, prevConcept?.courseId);
      if (!check.valid) {
        throw new Error(check.reason || "Circular prerequisite dependency detected. Prerequisite graphs must remain acyclic.");
      }
    }
    setState((prev) => ({
      ...prev,
      concepts: (prev.concepts || []).map((c) =>
        c.id === conceptId ? { ...c, prerequisiteIds: cleanPrereqs } : c
      ),
    }));
  }, [setState]);

  const resetCourseLearningPath = useCallback((courseId) => {
    const selectedCourse = courseId || stateRef.current.activeCourseId;
    if (selectedCourse === "cs201") {
      setState((prev) => ({
        ...prev,
        concepts: (prev.concepts || []).map((c) => {
          if (c.courseId !== "cs201") return c;
          const original = CS201_CONCEPTS.find((sc) => sc.id === c.id);
          return original ? { ...c, prerequisiteIds: original.prerequisiteIds } : c;
        }),
      }));
    }
  }, [setState]);

  // --- Question Bank Actions ---

  const createQuestion = useCallback((questionData) => {
    const id = questionData.id || `q-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const now = new Date().toISOString();
    const newQuestion = {
      ...questionData,
      id,
      courseId: questionData.courseId || stateRef.current.activeCourseId,
      status: questionData.status || "draft",
      type: questionData.type || "single_choice",
      difficulty: questionData.difficulty || "medium",
      marks: Number(questionData.marks) || 1,
      createdAt: now,
      updatedAt: now,
      version: 1,
    };
    setState((prev) => ({
      ...prev,
      conceptQuestions: [newQuestion, ...(prev.conceptQuestions || [])],
    }));
    return newQuestion;
  }, [setState]);

  const updateQuestion = useCallback((questionId, updates) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      conceptQuestions: (prev.conceptQuestions || []).map((q) =>
        q.id === questionId
          ? { ...q, ...updates, updatedAt: now, version: (q.version || 1) + 1 }
          : q
      ),
    }));
  }, [setState]);

  const duplicateQuestion = useCallback((questionId) => {
    const source = (stateRef.current.conceptQuestions || []).find((q) => q.id === questionId);
    if (!source) return;
    const now = new Date().toISOString();
    const copy = {
      ...source,
      id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      prompt: `${source.prompt} (Copy)`,
      status: "draft",
      createdAt: now,
      updatedAt: now,
      version: 1,
    };
    setState((prev) => ({
      ...prev,
      conceptQuestions: [copy, ...(prev.conceptQuestions || [])],
    }));
    return copy;
  }, [setState]);

  const publishQuestion = useCallback((questionId) => {
    updateQuestion(questionId, { status: "published" });
  }, [updateQuestion]);

  const unpublishQuestion = useCallback((questionId) => {
    updateQuestion(questionId, { status: "draft" });
  }, [updateQuestion]);

  const archiveQuestion = useCallback((questionId) => {
    updateQuestion(questionId, { status: "archived" });
  }, [updateQuestion]);

  const deleteQuestion = useCallback((questionId) => {
    setState((prev) => ({
      ...prev,
      conceptQuestions: (prev.conceptQuestions || []).filter((q) => q.id !== questionId),
    }));
  }, [setState]);

  const bulkPublishQuestions = useCallback((questionIds) => {
    const now = new Date().toISOString();
    const idSet = new Set(questionIds);
    setState((prev) => ({
      ...prev,
      conceptQuestions: (prev.conceptQuestions || []).map((q) =>
        idSet.has(q.id) ? { ...q, status: "published", updatedAt: now } : q
      ),
    }));
  }, [setState]);

  const bulkArchiveQuestions = useCallback((questionIds) => {
    const now = new Date().toISOString();
    const idSet = new Set(questionIds);
    setState((prev) => ({
      ...prev,
      conceptQuestions: (prev.conceptQuestions || []).map((q) =>
        idSet.has(q.id) ? { ...q, status: "archived", updatedAt: now } : q
      ),
    }));
  }, [setState]);

  const bulkAssignTopic = useCallback((questionIds, conceptId) => {
    const now = new Date().toISOString();
    const idSet = new Set(questionIds);
    setState((prev) => ({
      ...prev,
      conceptQuestions: (prev.conceptQuestions || []).map((q) =>
        idSet.has(q.id) ? { ...q, conceptId, updatedAt: now } : q
      ),
    }));
  }, [setState]);

  const createQuestionBatch = useCallback((questionsArray) => {
    if (!Array.isArray(questionsArray) || questionsArray.length === 0) return;
    setState((prev) => ({
      ...prev,
      conceptQuestions: [...questionsArray, ...(prev.conceptQuestions || [])],
    }));
  }, [setState]);

  // --- Formal Assessment Actions ---

  const createAssessment = useCallback((assessmentData) => {
    const id = assessmentData.id || `asmt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const now = new Date().toISOString();
    const newAssessment = {
      ...assessmentData,
      id,
      courseId: assessmentData.courseId || stateRef.current.activeCourseId,
      status: assessmentData.status || "draft",
      type: assessmentData.type || "formal",
      createdAt: now,
      updatedAt: now,
      version: 1,
    };
    setState((prev) => ({
      ...prev,
      assessments: [newAssessment, ...(prev.assessments || [])],
    }));
    return newAssessment;
  }, [setState]);

  const updateAssessment = useCallback((assessmentId, updates) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      assessments: (prev.assessments || []).map((a) =>
        a.id === assessmentId ? { ...a, ...updates, updatedAt: now, version: (a.version || 1) + 1 } : a
      ),
    }));
  }, [setState]);

  const publishAssessment = useCallback((assessmentId) => {
    updateAssessment(assessmentId, { status: "published" });
  }, [updateAssessment]);

  const archiveAssessment = useCallback((assessmentId) => {
    updateAssessment(assessmentId, { status: "archived" });
  }, [updateAssessment]);

  const deleteAssessment = useCallback((assessmentId) => {
    setState((prev) => ({
      ...prev,
      assessments: (prev.assessments || []).filter((a) => a.id !== assessmentId),
    }));
  }, [setState]);

  const submitAssessmentAttempt = useCallback(({ assessmentId, answers, timeSpentSeconds = 0 }) => {
    const assessment = (stateRef.current.assessments || []).find((a) => a.id === assessmentId);
    if (!assessment) throw new Error("Assessment not found.");
    const questions = (stateRef.current.conceptQuestions || []).filter((q) => (assessment.questionIds || []).includes(q.id));
    let score = 0;
    let totalMarks = 0;
    const evaluatedAnswers = {};

    questions.forEach((q) => {
      const marks = q.marks || 1;
      totalMarks += marks;
      const studentSelected = answers[q.id];
      const correctOptionIds = q.correctOptionIds || (q.options[q.correctIndex] ? [q.options[q.correctIndex].id] : []);
      const isCorrect = Array.isArray(studentSelected)
        ? studentSelected.length === correctOptionIds.length && studentSelected.every((id) => correctOptionIds.includes(id))
        : correctOptionIds.includes(studentSelected);
      if (isCorrect) score += marks;
      evaluatedAnswers[q.id] = { selected: studentSelected, isCorrect, marksEarned: isCorrect ? marks : 0 };
    });

    const percentage = totalMarks > 0 ? Math.round((score / totalMarks) * 100) : 0;
    const passed = percentage >= (assessment.passingPercentage || 70);
    const now = new Date().toISOString();
    const attempt = {
      id: `asmt-att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      assessmentId,
      courseId: assessment.courseId,
      studentId: "demo-student",
      score,
      totalMarks,
      percentage,
      passed,
      timeSpentSeconds,
      answers: evaluatedAnswers,
      submittedAt: now,
    };

    setState((prev) => ({
      ...prev,
      assessmentAttempts: [attempt, ...(prev.assessmentAttempts || [])],
    }));

    return attempt;
  }, [setState]);

  const updateQuestionHints = useCallback((questionId, hints) => {
    setState((prev) => ({
      ...prev,
      conceptQuestions: (prev.conceptQuestions || []).map((q) =>
        q.id === questionId ? { ...q, hints } : q
      ),
    }));
  }, [setState]);

  const recordProfessorIntervention = useCallback(
    ({ courseId, targetType, targetId, targetLabel, actionType, note }) => {
      const now = new Date().toISOString();
      const snapshot = stateRef.current;
      const selectedCourse = courseId || snapshot.activeCourseId;
      const explanation = String(note || "").trim();
      if (!explanation) throw new Error("Describe the teaching action first.");
      let clarificationId = null;
      if (actionType === "clarification" || actionType === "worked_example") {
        const resource = (snapshot.resources || []).find(r => r.courseId === selectedCourse && r.status === "published" && (targetType === "resource" ? r.id === targetId : (snapshot.materialConceptLinks?.[r.id] || []).includes(targetId)));
        if (!resource) throw new Error("Link a published material to this concept before publishing a clarification.");
        const published = publishClarification({ resourceId: resource.id, title: `${targetLabel} — ${actionType === "worked_example" ? "Worked example" : "Clarification"}`, explanation, category: "concept", publishAnnouncement: true });
        if (!published.ok) throw new Error(published.error);
        clarificationId = published.clarificationId;
      }
      setState((prev) => ({
        ...prev,
        professorInterventions: [
          {
            id: `int-${Date.now()}`,
            courseId: courseId || prev.activeCourseId,
            targetType,
            targetId,
            targetLabel,
            actionType,
            note: explanation,
            clarificationId,
            createdAt: now,
            status: "active",
          },
          ...(prev.professorInterventions || []),
        ],
      }));
    },
    [setState, publishClarification]
  );

  const value = {
    state,
    storageWarning,
    dismissStorageWarning: () => setStorageWarning(""),
    activeCourse,
    moduleFilterPreset,
    setModuleFilterPreset,
    setRole,
    setActiveCourseId,
    resetDemoData,
    getLinkedFactsForEntity,
    getStaleAccessInfo,
    calculateFactImpact,
    toggleBookmark,
    toggleComplete,
    recordAccess,
    recordAnnouncementOpen,
    markAnnouncementRead,
    toggleAnnouncementAcknowledge,
    acknowledgeCorrection,
    dismissChangelogItem,
    createModule,
    updateModule,
    reorderModule,
    reorderModules,
    restoreModulesOrder,
    deleteModule,
    addUploadedResources,
    updateResource,
    reorderModuleResources,
    moveResourceToModule,
    restoreResourcesOrder,
    replaceResourceFile,
    deleteResource,
    saveOrPublishAnnouncement,
    addResourceFact,
    updateDraftFact,
    saveOrPublishPrepPack,
    publishFactCorrection,
    markRevisionReviewed,
    setResourceUnderstanding,
    submitDifficultyReport,
    updateDifficultyReport,
    withdrawDifficultyReport,
    updateIssueGroup,
    mergeIssueGroups,
    separateIssueReport,
    publishClarification,
    submitClarificationFollowup,
    dismissRevisionItem,
    markClarificationThreadRead,
    setClarificationThreadStatus,
    submitClarificationFollowupMessage,
    publishThreadResponse,
    saveClarificationDraft,
    clearClarificationDraft,
    linkFactChangeToThread,
    linkRevisionToThread,
    submitLearningAttempt,
    saveMistakeNote,
    submitConfusionReport,
    setExternalLearning,
    decideRecommendation,
    updateStudyPreferences,
    toggleStudyTask,
    toggleStudyTaskLock,
    moveStudyTask,
    reorderStudyTasks,
    addStudyTask,
    applyStudySchedule,
    dismissStudyProposal,
    updateConceptPrerequisites,
    resetCourseLearningPath,
    updateQuestionHints,
    recordProfessorIntervention,
    createQuestion,
    updateQuestion,
    duplicateQuestion,
    publishQuestion,
    unpublishQuestion,
    archiveQuestion,
    deleteQuestion,
    bulkPublishQuestions,
    bulkArchiveQuestions,
    bulkAssignTopic,
    createQuestionBatch,
    createAssessment,
    updateAssessment,
    publishAssessment,
    archiveAssessment,
    deleteAssessment,
    submitAssessmentAttempt,
  };

  return (
    <CourseFlowContext.Provider value={value}>{children}</CourseFlowContext.Provider>
  );
}
