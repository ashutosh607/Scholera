import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createInitialSeedState } from "@/data/seed";
import { clearAllFileBlobs, deleteFileBlob } from "@/services/fileStorage";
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
      return { initial: migrateV2ToV3(migrateV1ToV2(parsed)), warning: "" };
    }
    if (parsed.version === 2) {
      return { initial: migrateV2ToV3(parsed), warning: "" };
    }
    return { initial: parsed, warning: "" };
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

        const newResources = items.map((item) => {
          maxOrder += 1;
          createdIds.push(item.id);
          return {
            id: item.id,
            courseId,
            moduleId: item.moduleId || moduleId,
            order: maxOrder,
            title: item.title,
            originalFilename: item.originalFilename,
            fileType: item.fileType,
            size: item.size,
            sizeBytes: item.sizeBytes,
            required: Boolean(item.required),
            status,
            version: 1,
            estimatedMinutes: item.estimatedMinutes || 15,
            description: item.description || "Uploaded course material.",
            externalUrl: item.externalUrl || undefined,
            tags: item.tags || [],
            hasLocalBlob: Boolean(item.hasLocalBlob),
            updatedAt: now,
            isNew: status === "published",
            addedAfterSeed: status === "published" && Boolean(item.required),
          };
        });

        let nextAnnouncements = prev.announcements;
        let nextPrepPacks = prev.prepPacks;
        let nextFacts = prev.facts;
        let nextFactLinks = prev.factLinks;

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
                ...prev.facts,
                {
                  id: prepFactId,
                  courseId,
                  kind: "deadline",
                  label: `${prepPackPayload.title || announcementPayload.title} preparation`,
                  value: prepPackPayload.prepDeadline,
                  timeLabel: "Before class",
                  timeZone: "IST",
                  revision: 1,
                  updatedAt: now,
                },
              ];
              nextFactLinks = [
                ...prev.factLinks,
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
                subtitle: prepPackPayload.subtitle || "Class preparation",
                instructions: announcementPayload.message,
                resourceIds: allLinkedIds,
                requiredResourceIds: Array.from(
                  new Set([
                    ...newResources.filter((r) => r.required).map((r) => r.id),
                    ...existingRequired,
                  ])
                ),
                prepFactId,
                estimatedMinutes:
                  Number(prepPackPayload.estimatedMinutes) ||
                  newResources.reduce((sum, r) => sum + (r.estimatedMinutes || 10), 0),
                publishedAt: now,
              },
              ...prev.prepPacks,
            ];
          }

          const course = prev.courses.find((c) => c.id === courseId);
          nextAnnouncements = [
            {
              id: `ann-${courseId}-${Date.now()}`,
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

  const replaceResourceFile = useCallback(
    (resourceId, { originalFilename, size, sizeBytes, versionNote, hasLocalBlob, notifyStudents }) => {
      const now = new Date().toISOString();
      setState((prev) => {
        const target = prev.resources.find((r) => r.id === resourceId);
        if (!target) return prev;
        const nextVersion = (target.version || 1) + 1;
        const course = prev.courses.find((c) => c.id === target.courseId);

        const updatedResources = prev.resources.map((r) =>
          r.id === resourceId
            ? {
                ...r,
                originalFilename: originalFilename || r.originalFilename,
                size: size || r.size,
                sizeBytes: sizeBytes ?? r.sizeBytes,
                version: nextVersion,
                versionNote: versionNote || `Updated to version ${nextVersion}`,
                hasLocalBlob: hasLocalBlob ?? r.hasLocalBlob,
                updatedAt: now,
                isNew: true,
              }
            : r
        );

        let nextAnnouncements = prev.announcements;
        if (notifyStudents) {
          nextAnnouncements = [
            {
              id: `ann-${target.courseId}-${Date.now()}`,
              courseId: target.courseId,
              title: `Updated material: ${target.title} (Version ${nextVersion})`,
              message:
                versionNote ||
                `A corrected file has been uploaded for ${target.title}. Please use Version ${nextVersion}.`,
              category: "material",
              pinned: false,
              priority: "normal",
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
          announcements: nextAnnouncements,
        };
      });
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
          linkedResourceIds: payload.linkedResourceIds || [],
          audienceCount: course?.enrolledCount ?? 200,
        };

        return {
          ...prev,
          announcements: existing
            ? prev.announcements.map((a) => (a.id === id ? record : a))
            : [record, ...prev.announcements],
        };
      });

      return { id };
    },
    [commitOperation]
  );

  const publishFactCorrection = useCallback(
    ({
      factId,
      newValue,
      note,
      reason,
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
      if (!/^\d{4}-\d{2}-\d{2}$/.test(newValue) || Number.isNaN(Date.parse(newValue)) || new Date(newValue).toISOString().slice(0, 10) !== newValue || newValue === targetFact.value) {
        throw new Error("New value must differ from the current value.");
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
                value: newValue,
                revision: nextRevision,
                updatedAt: now,
              }
            : f
        );

        const newChange = {
          id: changeId,
          factId,
          oldValue: fact.value,
          newValue,
          revision: nextRevision,
          note: note.trim(),
          reason: (reason || "").trim(),
          actorId: course?.instructor || "Prof. Sharma",
          publishedAt: now,
          announcementId,
        };

        const companionAnnouncement = {
          id: announcementId,
          courseId: fact.courseId,
          title: announcementTitle.trim(),
          message: announcementMessage.trim(),
          category: "deadline_change",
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
          factLinks: [...prev.factLinks, { factId, entityType: "announcement", entityId: announcementId }],
          facts: updatedFacts,
          factChanges: [newChange, ...prev.factChanges],
          announcements: [companionAnnouncement, ...prev.announcements],
        };
      });

      return { changeId, announcementId, revision: nextRevision };
    },
    [commitOperation]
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
    deleteModule,
    addUploadedResources,
    updateResource,
    replaceResourceFile,
    deleteResource,
    saveOrPublishAnnouncement,
    publishFactCorrection,
  };

  return (
    <CourseFlowContext.Provider value={value}>{children}</CourseFlowContext.Provider>
  );
}
