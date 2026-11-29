import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createInitialSeedState } from "@/data/seed";
import { clearAllFileBlobs, deleteFileBlob } from "@/services/fileStorage";
import { isDateFactKind } from "@/utils/format";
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

  const replaceResourceFile = useCallback(
    (
      resourceId,
      { originalFilename, formatKey, mimeType, size, sizeBytes, versionNote, hasLocalBlob, notifyStudents }
    ) => {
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
                formatKey: formatKey ?? r.formatKey,
                mimeType: mimeType ?? r.mimeType,
                size: size || r.size,
                sizeBytes: sizeBytes ?? r.sizeBytes,
                version: nextVersion,
                versionNote: versionNote || `Updated to version ${nextVersion}`,
                hasLocalBlob: hasLocalBlob ?? r.hasLocalBlob,
                uploadedAt: r.uploadedAt || r.updatedAt,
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
          factLinks: [...updatedFactLinks, { factId, entityType: "announcement", entityId: announcementId }],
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
    addResourceFact,
    updateDraftFact,
    saveOrPublishPrepPack,
    publishFactCorrection,
  };

  return (
    <CourseFlowContext.Provider value={value}>{children}</CourseFlowContext.Provider>
  );
}
