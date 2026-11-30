import { scrollToElement } from "@/components/motion/scroll";
import { AnimatedAccordion, MotionList } from "@/components/motion/MotionSystem";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Edit3,
  Eye,
  EyeOff,
  FolderPlus,
  GitBranch,
  GripVertical,
  Megaphone,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { SortableModuleItem, SortableResourceItem } from "@/components/modules/DndCourseWrappers";
import { ActionDisclosure } from "@/components/common/ActionDisclosure";
import { MaterialSection } from "@/components/modules/MaterialSection";
import { LearningPathView } from "@/components/learning/LearningPathView";
import { HorizontalProgressBar } from "@/components/common/HorizontalProgressBar";
import { SearchField } from "@/components/common/SearchField";
import { Tabs } from "@/components/common/Tabs";
import { EmptyState } from "@/components/common/EmptyState";
import { Modal } from "@/components/common/Modal";
import { Button } from "@/components/ui/button";
import { ResourceRow } from "@/components/resources/ResourceRow";
import { ResourcePassport } from "@/components/resources/ResourcePassport";
import { PrepPackPanel } from "@/components/modules/PrepPackPanel";
import { PrepPackDrawer } from "@/components/modules/PrepPackDrawer";
import { PrepPackEditorModal } from "@/components/modules/PrepPackEditorModal";
import { CourseOverview } from "@/components/progress/CourseOverview";
import { AnnouncementComposerModal } from "@/components/announcements/AnnouncementComposerModal";
import { StudentProgressDrawer } from "@/components/progress/StudentProgressDrawer";
import { ClassReadinessDrawer } from "@/components/progress/ClassReadinessDrawer";
import { ModuleFormModal } from "@/components/modules/ModuleFormModal";
import { UploadWorkspaceModal } from "@/components/modules/UploadWorkspaceModal";
import { ReplaceFileModal } from "@/components/modules/ReplaceFileModal";
import { ResourceEditModal } from "@/components/modules/ResourceEditModal";
import { CorrectionEditorModal } from "@/components/freshness/CorrectionEditorModal";
import { useCourseFlow } from "@/store/useCourseFlow";
import { getFileBlob } from "@/services/fileStorage";
import { createSeededResourceBlob } from "@/utils/samplePdf";
import { formatFactDisplayValue, formatShortDate, getFileTypeLabel } from "@/utils/format";
import {
  buildPersonalRevisionQueue,
  getClarificationThreads,
  getPublishedClarificationsForResource,
  getResourceRevisionDelta,
} from "@/utils/learningRepair";
import {
  getCourseProgressSummary,
  getCourseStudents,
  getModuleProgressSummary,
  getPrepPackProgressSummary,
} from "@/utils/progress";
import {
  groupResourcesByType,
  groupResourcesForModule,
  searchCourseResources,
} from "@/utils/search";
import { cn } from "@/lib/utils";

export function ModulesPage() {
  const {
    state,
    activeCourse,
    moduleFilterPreset,
    setModuleFilterPreset,
    getLinkedFactsForEntity,
    toggleBookmark,
    recordAccess,
    dismissChangelogItem,
    dismissRevisionItem,
    markClarificationThreadRead,
    createModule,
    updateModule,
    reorderModule,
    reorderModules,
    restoreModulesOrder,
    deleteModule,
    updateResource,
    reorderModuleResources,
    moveResourceToModule,
    restoreResourcesOrder,
    replaceResourceFile,
    deleteResource,
  } = useCourseFlow();

  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedResourceId = searchParams.get("resource");
  const isStudent = state.role === "student";
  const courseId = activeCourse?.id;

  const [fileError, setFileError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [fileTypeFilter, setFileTypeFilter] = useState("all");
  const [moduleFilter, setModuleFilter] = useState("all");
  const [requiredOnly, setRequiredOnly] = useState(false);
  const [sortBy, setSortBy] = useState("order");
  const [groupSearchByType, setGroupSearchByType] = useState(true);
  const [moduleViewModes, setModuleViewModes] = useState({});
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [learningPathOpen, setLearningPathOpen] = useState(false);
  const filterPopoverRef = useRef(null);

  const [expandedModuleIds, setExpandedModuleIds] = useState(
    () => new Set(["mod-cs201-08"])
  );
  const moduleRefs = useRef({});
  const [currentModuleId, setCurrentModuleId] = useState("mod-cs201-08");
  const [composerOpen, setComposerOpen] = useState(false);

  const [selectedPassportResource, setPassportResourceState] = useState(null);
  const setPassportResource = (resource) => {
    setPassportResourceState(resource);
    if (requestedResourceId) {
      const next = new URLSearchParams(searchParams);
      if (resource) next.set("resource", resource.id); else next.delete("resource");
      setSearchParams(next, { replace: true });
    }
    if (resource?.moduleId) setCurrentModuleId(resource.moduleId);
  };
  const [prepDrawerOpen, setPrepDrawerOpen] = useState(false);
  const [selectedPrepPackId, setSelectedPrepPackId] = useState(null);
  const [prepEditorState, setPrepEditorState] = useState({
    open: false,
    pack: null,
    defaultModuleId: "",
  });
  const [moduleModalState, setModuleModalState] = useState({
    open: false,
    mode: "create",
    module: null,
  });
  const [uploadModalState, setUploadModalState] = useState({
    open: false,
    defaultModuleId: "",
  });
  const [editResource, setEditResource] = useState(null);
  const [moveResourceTarget, setMoveResourceTarget] = useState(null);
  const [replaceResource, setReplaceResource] = useState(null);
  const [correctionResource, setCorrectionResource] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [studentProgressOpen, setStudentProgressOpen] = useState(false);
  const [selectedReadinessTargetKey] = useState("");
  const [readinessDrawerState, setReadinessDrawerState] = useState({
    open: false,
    initialTab: "overview",
    initialTargetKey: "",
    initialCorrectionId: "",
  });

  // Drag-and-drop & Undo toast state (Professor only)
  const [activeDragItem, setActiveDragItem] = useState(null);
  const [dropTargetModId, setDropTargetModId] = useState(null);
  const hoverExpandTimerRef = useRef(null);
  const hoverTargetModRef = useRef(null);
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  const showToast = (message, { type = "success", undoFn = null } = {}) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ message, type, undoFn });
    toastTimerRef.current = setTimeout(() => setToast(null), 6500);
  };

  useEffect(() => {
    return () => {
      if (hoverExpandTimerRef.current) clearTimeout(hoverExpandTimerRef.current);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  useEffect(() => {
    if (!filtersOpen) return;
    const handlePointer = (e) => {
      if (filterPopoverRef.current && !filterPopoverRef.current.contains(e.target)) {
        setFiltersOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === "Escape") setFiltersOpen(false);
    };
    document.addEventListener("mousedown", handlePointer);
    window.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handlePointer);
      window.removeEventListener("keydown", handleKey);
    };
  }, [filtersOpen]);

  const courseModules = useMemo(() => {
    return state.modules
      .filter((m) => m.courseId === courseId && (!isStudent || m.status === "published"))
      .sort((a, b) => a.number - b.number);
  }, [state.modules, courseId, isStudent]);

  const publishedModuleIds = useMemo(
    () => new Set(courseModules.map((m) => m.id)),
    [courseModules]
  );

  const courseResources = useMemo(() => {
    return state.resources.filter((r) => {
      if (r.courseId !== courseId) return false;
      if (isStudent) {
        return r.status === "published" && publishedModuleIds.has(r.moduleId);
      }
      return true;
    });
  }, [state.resources, courseId, isStudent, publishedModuleIds]);

  const passportResource = courseResources.find(resource => resource.id === (requestedResourceId || selectedPassportResource?.id)) || null;
  const recordedDeepLink = useRef(null);
  useEffect(() => {
    const key = `${courseId}:${requestedResourceId}:${isStudent}`;
    if (requestedResourceId && passportResource && isStudent && recordedDeepLink.current !== key) {
      recordedDeepLink.current = key;
      recordAccess(passportResource.id, "open");
    }
    if (!requestedResourceId) recordedDeepLink.current = null;
  }, [courseId, requestedResourceId, passportResource, isStudent, recordAccess]);

  const moduleMap = useMemo(() => {
    const map = new Map();
    courseModules.forEach((m) => map.set(m.id, m));
    return map;
  }, [courseModules]);

  const activePrepPack = useMemo(() => {
    if (!isStudent) return null;
    return state.prepPacks.find((p) => p.courseId === courseId && p.status !== "draft" && p.purpose !== "recovery") || null;
  }, [state.prepPacks, courseId, isStudent]);

  const drawerPrepPack = useMemo(() => {
    if (selectedPrepPackId) {
      const found = state.prepPacks.find((p) => p.id === selectedPrepPackId);
      if (found && (!isStudent || found.status !== "draft")) return found;
    }
    return activePrepPack;
  }, [state.prepPacks, selectedPrepPackId, activePrepPack, isStudent]);

  const prepFact = activePrepPack
    ? state.facts.find((f) => f.id === activePrepPack.prepFactId)
    : null;
  const submissionFact = activePrepPack
    ? state.facts.find((f) => f.id === activePrepPack.submissionFactId)
    : null;
  const submissionLatestChange = submissionFact
    ? state.factChanges
        .filter((c) => c.factId === submissionFact.id)
        .sort((a, b) => b.revision - a.revision)[0] || null
    : null;

  const courseStudents = useMemo(
    () => getCourseStudents(state, courseId),
    [state, courseId]
  );
  const demoStudentRecord = courseStudents[0] || null;

  const courseProgressSummary = useMemo(
    () => getCourseProgressSummary(state, courseId, demoStudentRecord),
    [state, courseId, demoStudentRecord]
  );

  const activePrepProgress = useMemo(
    () => (activePrepPack ? getPrepPackProgressSummary(state, activePrepPack, demoStudentRecord) : null),
    [state, activePrepPack, demoStudentRecord]
  );

  const studentModuleRows = useMemo(() => {
    const publishedMods = courseModules.filter((m) => m.status === "published");
    return publishedMods.map((mod) => ({
      module: mod,
      progress: getModuleProgressSummary(state, courseId, mod.id, demoStudentRecord),
    }));
  }, [courseModules, state, courseId, demoStudentRecord]);

  const moduleProgressMap = useMemo(() => {
    const map = new Map();
    studentModuleRows.forEach((row) => map.set(row.module.id, row.progress));
    return map;
  }, [studentModuleRows]);

  const nextStudyResource =
    activePrepProgress?.nextUnfinishedResource ||
    courseProgressSummary?.unfinishedResources?.[0] ||
    null;

  const readinessTargets = useMemo(() => {
    const publishedResources = courseResources.filter((r) => r.status === "published");
    const resourceById = new Map(publishedResources.map((r) => [r.id, r]));
    const coursePacks = (state.prepPacks || []).filter((p) => p.courseId === courseId);
    const packTargets = coursePacks.map((pack) => {
      const shortTitle = pack.title.split("—")[0].trim();
      return {
        key: `pack:${pack.id}`,
        label: `Prep Pack · ${shortTitle}`,
        targetResources: (pack.requiredResourceIds || [])
          .map((id) => resourceById.get(id))
          .filter(Boolean),
      };
    });
    const modTargets = courseModules
      .filter((m) => m.status === "published")
      .map((mod) => ({
        key: `mod:${mod.id}`,
        label: `Week ${String(mod.number).padStart(2, "0")} · ${mod.title}`,
        targetResources: publishedResources.filter((r) => r.moduleId === mod.id),
      }));
    return [...packTargets, ...modTargets];
  }, [state.prepPacks, courseId, courseModules, courseResources]);

  const activeReadinessTargetKey = readinessTargets.some(
    (t) => t.key === selectedReadinessTargetKey
  )
    ? selectedReadinessTargetKey
    : readinessTargets[0]?.key || "";

  const personalRevisionQueue = useMemo(
    () => (isStudent ? buildPersonalRevisionQueue(state, courseId) : []),
    [isStudent, state, courseId]
  );

  const isSearching = searchQuery.trim().length > 0;
  const activeTab =
    !isStudent && (moduleFilterPreset === "saved" || moduleFilterPreset === "recent")
      ? "byModule"
      : isStudent && moduleFilterPreset === "drafts"
      ? "byModule"
      : moduleFilterPreset;

  const publishedCourseAnnouncements = useMemo(
    () =>
      state.announcements.filter(
        (a) => a.courseId === courseId && a.status === "published"
      ),
    [state.announcements, courseId]
  );

  const matchingAnnouncements = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const tokens = q.split(/\s+/).filter(Boolean);
    return publishedCourseAnnouncements.filter((a) => {
      const hay = `${a.title} ${a.message} ${a.category}`.toLowerCase();
      return tokens.every((tok) => hay.includes(tok));
    });
  }, [searchQuery, publishedCourseAnnouncements]);

  const filteredResources = useMemo(() => {
    const preFiltered = courseResources.filter((r) => {
      if (activeTab === "drafts" && r.status !== "draft") return false;
      if (activeTab === "saved" && !state.bookmarkedResourceIds.includes(r.id)) return false;
      if (activeTab === "recent") {
        const accessed = state.accessRecords.some(
          (acc) => acc.studentId === "demo-student" && acc.resourceId === r.id
        );
        if (!accessed) return false;
      }
      if (activeTab === "whatsNew") {
        const hasFactChange = getLinkedFactsForEntity("resource", r.id).some(
          (f) => f.fact.revision > 1
        );
        if (!r.isNew && r.version <= 1 && !hasFactChange) return false;
      }

      if (fileTypeFilter !== "all" && r.fileType !== fileTypeFilter) return false;
      if (moduleFilter !== "all" && r.moduleId !== moduleFilter) return false;
      if (requiredOnly && !r.required) return false;
      return true;
    });

    if (isSearching) {
      const ranked = searchCourseResources({
        resources: preFiltered,
        query: searchQuery,
        moduleMap,
        publishedAnnouncements: publishedCourseAnnouncements,
      }).map((entry) => entry.resource);

      if (sortBy === "title") {
        return [...ranked].sort((a, b) => a.title.localeCompare(b.title));
      }
      if (sortBy === "updated") {
        return [...ranked].sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
      }
      return ranked;
    }

    if (sortBy === "title") {
      return [...preFiltered].sort((a, b) => a.title.localeCompare(b.title));
    }
    if (sortBy === "updated") {
      return [...preFiltered].sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
    }
    if (activeTab === "recent") {
      const latestAccessMap = new Map();
      state.accessRecords.forEach((acc) => {
        if (acc.studentId !== "demo-student") return;
        const ts = new Date(acc.at).getTime();
        if (!latestAccessMap.has(acc.resourceId) || ts > latestAccessMap.get(acc.resourceId)) {
          latestAccessMap.set(acc.resourceId, ts);
        }
      });
      return [...preFiltered].sort(
        (a, b) => (latestAccessMap.get(b.id) || 0) - (latestAccessMap.get(a.id) || 0)
      );
    }
    return [...preFiltered].sort((a, b) => {
      const modA = moduleMap.get(a.moduleId)?.number ?? 999;
      const modB = moduleMap.get(b.moduleId)?.number ?? 999;
      if (modA !== modB) return modA - modB;
      return (a.order || 0) - (b.order || 0);
    });
  }, [
    courseResources,
    activeTab,
    state.bookmarkedResourceIds,
    state.accessRecords,
    fileTypeFilter,
    moduleFilter,
    requiredOnly,
    isSearching,
    searchQuery,
    sortBy,
    moduleMap,
    publishedCourseAnnouncements,
    getLinkedFactsForEntity,
  ]);

  useEffect(() => {
    let frame;
    const trackModule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const visible = courseModules.find((mod) => {
          const rect = moduleRefs.current[mod.id]?.getBoundingClientRect();
          return rect && rect.top <= 180 && rect.bottom > 180;
        });
        if (visible) setCurrentModuleId(visible.id);
      });
    };
    window.addEventListener("scroll", trackModule, { passive: true });
    return () => { window.removeEventListener("scroll", trackModule); cancelAnimationFrame(frame); };
  }, [courseModules, activeTab, isSearching]);

  const groupedSearchResults = useMemo(() => {
    if (!isSearching || !groupSearchByType) return null;
    return groupResourcesByType(filteredResources);
  }, [isSearching, groupSearchByType, filteredResources]);

  const changelogItems = useMemo(() => {
    const items = [];
    const courseFactChanges = state.factChanges.filter((chg) => {
      const f = state.facts.find((fact) => fact.id === chg.factId);
      return f?.courseId === courseId;
    });

    courseFactChanges.forEach((chg) => {
      const fact = state.facts.find((f) => f.id === chg.factId);
      const linkedResId = state.factLinks.find(
        (l) => l.factId === chg.factId && l.entityType === "resource"
      )?.entityId;
      const res = courseResources.find((r) => r.id === linkedResId);
      items.push({
        id: `chg-item-${chg.id}`,
        kind: "correction",
        whatChanged: fact?.label || "Course information corrected",
        title: res
          ? `${res.title.split("—")[0].trim()} · ${fact?.label || "Deadline"} corrected`
          : `${fact?.label || "Course fact"} corrected`,
        detail: `${formatFactDisplayValue(fact, chg.oldValue, false)} → ${formatFactDisplayValue(fact, chg.newValue, false)}`,
        author: chg.actorId || activeCourse?.instructor || "Prof. Sharma",
        note: chg.note || chg.reason || "",
        date: chg.publishedAt,
        resource: res || null,
      });
    });

    const updatedRes = courseResources.filter((r) => r.version > 1 && r.status === "published");
    updatedRes.forEach((r) => {
      items.push({
        id: `ver-item-${r.id}-v${r.version}`,
        kind: "version",
        whatChanged: `Replaced file (v${r.version})`,
        title: `${r.title} (v${r.version})`,
        detail: "Replacement file uploaded while keeping your study status and links.",
        author: activeCourse?.instructor || "Prof. Sharma",
        note: r.versionNote || "",
        date: r.updatedAt,
        resource: r,
      });
    });

    const newRes = courseResources.filter((r) => r.isNew && r.status === "published");
    if (newRes.length > 0) {
      items.push({
        id: "new-materials-group",
        kind: "new",
        whatChanged: "Added course materials",
        title: `${newRes.length} new ${newRes.length === 1 ? "material" : "materials"}`,
        detail: newRes
          .slice(0, 3)
          .map((r) => r.title)
          .join(", "),
        author: activeCourse?.instructor || "Prof. Sharma",
        note: "Newly published to module",
        date: newRes[0].updatedAt,
        resource: newRes[0],
      });
    }

    if (isStudent) {
      const studentThreads = getClarificationThreads(state, courseId, { role: "student" });
      for (const t of studentThreads) {
        if (!t.latestProfessorResponse) continue;
        items.push({
          id: `clr-resp-${t.latestProfessorResponse.id}`,
          kind: "clarification",
          whatChanged: "Professor response",
          title: `Your professor responded to your question about ${t.title}`,
          detail: t.latestProfessorResponse.content.slice(0, 140),
          author: t.latestProfessorResponse.authorId || activeCourse?.instructor || "Prof. Sharma",
          note: "",
          date: t.latestProfessorResponse.createdAt,
          resource: t.resource || null,
          threadId: t.id,
        });
      }
    }

    return items.filter((item) => !state.dismissedChangelogIds.includes(item.id));
  }, [
    state,
    courseId,
    isStudent,
    courseResources,
    activeCourse?.instructor,
  ]);

  const activeFilterCount =
    (fileTypeFilter !== "all" ? 1 : 0) +
    (moduleFilter !== "all" ? 1 : 0) +
    (requiredOnly ? 1 : 0) +
    (sortBy !== "order" ? 1 : 0);

  const handleDownloadResource = async (resource, actionType = "downloadRequested") => {
    setFileError("");
    if (resource.externalUrl) { recordAccess(resource.id, actionType); return; }
    try {
    const blob = resource.hasLocalBlob
      ? await getFileBlob(resource.id)
      : createSeededResourceBlob(resource);
    if (!blob) throw new Error("This uploaded file is unavailable in this browser. Ask your professor to replace it.");
    recordAccess(resource.id, actionType);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = resource.mediaUnavailable
      ? `${resource.originalFilename}.transcript.txt`
      : resource.originalFilename || `${resource.title}.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    } catch (err) { setFileError(err.message || "Unable to download this file. Retry or open its details."); }
  };

  const toggleModuleExpand = (id) => {
    setCurrentModuleId(id);
    setExpandedModuleIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const expandAllModules = () => {
    setExpandedModuleIds(new Set(courseModules.map((m) => m.id)));
  };

  const collapseAllModules = () => {
    setExpandedModuleIds(new Set());
  };

  const collapseModuleFromBottom = (modId) => {
    const el = moduleRefs.current[modId];
    const topBefore = el?.getBoundingClientRect().top ?? 0;
    toggleModuleExpand(modId);
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (topBefore < 72 && el) {
      setTimeout(() => {
        scrollToElement(el, {
          behavior: prefersReduced ? "auto" : "smooth",
          block: "nearest",
        });
      }, 25);
    }
  };

  const jumpToModuleById = (modId) => {
    if (!modId) return;
    setCurrentModuleId(modId);
    clearAllFilters();
    setModuleFilterPreset("byModule");
    setExpandedModuleIds((prev) => new Set(prev).add(modId));
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    setTimeout(() => {
      scrollToElement(moduleRefs.current[modId], {
        behavior: prefersReduced ? "auto" : "smooth",
        block: "start",
      });
    }, 60);
  };

  const jumpToCurrentWeek = () => {
    const week14 =
      courseModules.find((m) => m.number === 14) || courseModules[courseModules.length - 1];
    if (!week14) return;
    jumpToModuleById(week14.id);
  };

  const clearAllFilters = () => {
    setSearchQuery("");
    setFileTypeFilter("all");
    setModuleFilter("all");
    setRequiredOnly(false);
    setSortBy("order");
  };

  const tabs = isStudent
    ? [
        { id: "byModule", label: "By module" },
        { id: "all", label: "All resources" },
        { id: "whatsNew", label: "What's new", count: changelogItems.length },
        ...(activeTab === "saved" ? [{ id: "saved", label: "Saved" }] : []),
        ...(activeTab === "recent" ? [{ id: "recent", label: "Recently opened" }] : []),
      ]
    : [
        { id: "byModule", label: "All modules", count: courseModules.length },
        { id: "all", label: "All resources", count: courseResources.length },
        {
          id: "drafts",
          label: "Drafts",
          count: courseResources.filter((r) => r.status === "draft").length,
        },
      ];

  const hasFilterCriteria =
    isSearching || fileTypeFilter !== "all" || moduleFilter !== "all" || requiredOnly;

  const showListInsteadOfAccordions =
    activeTab !== "byModule" || hasFilterCriteria;

  const clearHoverExpand = () => {
    if (hoverExpandTimerRef.current) {
      clearTimeout(hoverExpandTimerRef.current);
      hoverExpandTimerRef.current = null;
    }
    hoverTargetModRef.current = null;
    setDropTargetModId(null);
  };

  const handleDragStart = (event) => {
    if (isStudent) return;
    const data = event.active.data.current;
    if (!data) return;
    setActiveDragItem({
      type: data.type,
      item: data.type === "module" ? data.module : data.resource,
      moduleId: data.moduleId || data.module?.id || null,
    });
  };

  const handleDragOver = (event) => {
    if (isStudent || !activeDragItem || activeDragItem.type !== "resource") {
      clearHoverExpand();
      return;
    }
    const overData = event.over?.data?.current;
    const overModId =
      overData?.type === "module-drop" || overData?.type === "module"
        ? overData.module?.id || overData.moduleId
        : overData?.type === "resource"
        ? overData.moduleId
        : null;

    if (!overModId || overModId === activeDragItem.moduleId) {
      clearHoverExpand();
      return;
    }

    setDropTargetModId(overModId);
    if (!expandedModuleIds.has(overModId) && hoverTargetModRef.current !== overModId) {
      if (hoverExpandTimerRef.current) clearTimeout(hoverExpandTimerRef.current);
      hoverTargetModRef.current = overModId;
      hoverExpandTimerRef.current = setTimeout(() => {
        setExpandedModuleIds((prev) => new Set(prev).add(overModId));
      }, 450);
    }
  };

  const handleDragCancel = () => {
    clearHoverExpand();
    setActiveDragItem(null);
  };

  const handleDragEnd = (event) => {
    const { active, over } = event;
    clearHoverExpand();
    setActiveDragItem(null);
    if (isStudent || !over || active.id === over.id) return;

    const activeData = active.data.current;
    const overData = over.data.current;
    if (!activeData) return;

    if (activeData.type === "module" && overData?.type === "module") {
      const ids = courseModules.map((m) => m.id);
      const oldIndex = ids.indexOf(active.id);
      const newIndex = ids.indexOf(over.id);
      if (oldIndex === -1 || newIndex === -1 || oldIndex === newIndex) return;
      const nextIds = arrayMove(ids, oldIndex, newIndex);
      const res = reorderModules(courseId, nextIds);
      if (!res.ok) {
        showToast(res.error || "Unable to save module order.", { type: "error" });
        return;
      }
      showToast("Module order updated.", {
        undoFn: () => restoreModulesOrder(courseId, res.previousOrder),
      });
      return;
    }

    if (activeData.type === "resource") {
      const sourceModuleId = activeData.moduleId;
      const targetModuleId =
        overData?.type === "resource"
          ? overData.moduleId
          : overData?.type === "module-drop" || overData?.type === "module"
          ? overData.moduleId || overData.module?.id
          : null;

      if (!targetModuleId) return;

      if (targetModuleId === sourceModuleId) {
        const modResIds = courseResources
          .filter((r) => r.moduleId === sourceModuleId)
          .sort((a, b) => (a.order || 0) - (b.order || 0))
          .map((r) => r.id);
        const oldIndex = modResIds.indexOf(active.id);
        const newIndex = overData?.type === "resource" ? modResIds.indexOf(over.id) : -1;
        if (oldIndex === -1 || newIndex === -1 || oldIndex === newIndex) return;
        const nextIds = arrayMove(modResIds, oldIndex, newIndex);
        const res = reorderModuleResources(sourceModuleId, nextIds);
        if (!res.ok) {
          showToast(res.error || "Unable to save material order.", { type: "error" });
          return;
        }
        showToast("Material order updated.", {
          undoFn: () => restoreResourcesOrder(res.previousResources),
        });
      } else {
        const destList = courseResources
          .filter((r) => r.moduleId === targetModuleId)
          .sort((a, b) => (a.order || 0) - (b.order || 0));
        const targetIndex =
          overData?.type === "resource"
            ? Math.max(0, destList.findIndex((r) => r.id === over.id))
            : destList.length;
        const res = moveResourceToModule(active.id, targetModuleId, targetIndex);
        if (!res.ok) {
          showToast(res.error || "Unable to move material.", { type: "error" });
          return;
        }
        setExpandedModuleIds((prev) => new Set(prev).add(targetModuleId));
        showToast(`Moved to ${res.targetModuleTitle || "module"}.`, {
          undoFn: () => restoreResourcesOrder(res.previousResources),
        });
      }
    }
  };

  const renderResourceItem = (
    res,
    showModuleContext = false,
    nested = false,
    { dragHandleProps = null, isDragging = false } = {}
  ) => {
    const mod = moduleMap.get(res.moduleId);
    const delta = isStudent ? getResourceRevisionDelta(res, state) : null;
    const hasClarification = getPublishedClarificationsForResource(state, res.id).length > 0;
    return (
      <ResourceRow
        key={res.id}
        resource={res}
        nested={nested}
        dragHandleProps={dragHandleProps}
        isDragging={isDragging}
        moduleName={
          showModuleContext && mod
            ? `Week ${String(mod.number).padStart(2, "0")} · ${mod.title}`
            : ""
        }
        role={state.role}
        linkedFacts={getLinkedFactsForEntity("resource", res.id)}
        isBookmarked={state.bookmarkedResourceIds.includes(res.id)}
        isCompleted={state.completedResourceIds.includes(res.id)}
        needsRevisionReview={Boolean(delta?.needsTargetedReview)}
        hasPublishedClarification={hasClarification}
        onOpen={(r) => {
          if (isStudent) recordAccess(r.id, "open");
          setPassportResource(r);
        }}
        onDownload={handleDownloadResource}
        onToggleBookmark={toggleBookmark}
        onCorrectFact={(r) => setCorrectionResource(r)}
        onEditResource={(r) => setEditResource(r)}
        onMoveToModule={(r) => setMoveResourceTarget(r)}
        onReplaceFile={(r) => setReplaceResource(r)}
        onTogglePublish={(r) =>
          updateResource(r.id, {
            status: r.status === "draft" ? "published" : "draft",
          })
        }
        onToggleRequired={(r) => updateResource(r.id, { required: !r.required })}
        onDelete={(r) => setDeleteConfirm({ type: "resource", item: r })}
      />
    );
  };

  const deleteImpactCount = useMemo(() => {
    if (!deleteConfirm) return 0;
    const ids =
      deleteConfirm.type === "module"
        ? state.resources
            .filter((r) => r.moduleId === deleteConfirm.item.id)
            .map((r) => r.id)
        : [deleteConfirm.item.id];
    return state.announcements.filter((a) =>
      a.linkedResourceIds?.some((id) => ids.includes(id))
    ).length;
  }, [deleteConfirm, state.resources, state.announcements]);

  const semesterShort = (activeCourse?.semester || "Semester IV").split("·")[0].trim();

  return (
    <div className="space-y-4">
      {/* Compact Course Breadcrumb + Title Header */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5 text-[12.5px] text-[var(--muted)]">
            <span className="hidden sm:inline">My courses</span>
            <span className="hidden sm:inline" aria-hidden="true">/</span>
            <span className="font-medium text-[var(--ink)]">{activeCourse?.code}</span>
            <span aria-hidden="true">/</span>
            <span className="truncate">{isStudent ? "Modules" : "Publishing studio"}</span>
          </div>

          <span className="inline-flex shrink-0 items-center rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[12px] font-medium text-[var(--muted)]">
            Week 14 of 15
          </span>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-[24px] sm:text-[26px] font-semibold leading-tight tracking-[-0.02em] text-[var(--ink)]">
              {activeCourse?.title}
            </h1>
            <p className="mt-0.5 text-[13px] text-[var(--muted)] tabular-nums">
              {activeCourse?.instructor} · {semesterShort} · {courseModules.length}{" "}
              {courseModules.length === 1 ? "module" : "modules"} · {courseResources.length}{" "}
              {courseResources.length === 1 ? "material" : "materials"}
              {!isStudent ? ` · ${activeCourse?.enrolledCount ?? 200} demo students` : ""}
            </p>
          </div>

          {!isStudent && (
            <div className="flex flex-wrap items-center gap-2.5 sm:shrink-0">
              <Button
                variant="outline"
                onClick={() => navigate("/assessments?tab=learning-path")}
              >
                <GitBranch className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                <span>Learning Path</span>
              </Button>
              <Button
                variant="outline"
                onClick={() => setModuleModalState({ open: true, mode: "create", module: null })}
              >
                <FolderPlus className="h-4 w-4" aria-hidden="true" />
                <span>Add module</span>
              </Button>
              <Button
                onClick={() =>
                  setUploadModalState({
                    open: true,
                    defaultModuleId: courseModules[0]?.id || "",
                  })
                }
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                <span>Upload materials</span>
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Prominent Universal Course Search */}
      {requestedResourceId && !passportResource && <p role="status" className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 text-sm text-[var(--muted)]">This material is unavailable in the selected course. Choose its course or browse the materials below.</p>}
      <SearchField
        value={searchQuery}
        onChange={setSearchQuery}
        placeholder={
          isStudent
            ? "Find a reading, topic or lab..."
            : "Search modules, resources, drafts or filenames..."
        }
      />

      {fileError && <p role="alert" className="rounded-md bg-[var(--error-bg)] p-4 text-sm text-[var(--error)]">{fileError}</p>}
      {/* Empty Course State (e.g., CS305) */}
      {courseModules.length === 0 ? (
        <EmptyState
          showIllustration
          title={
            isStudent
              ? `${activeCourse?.code} has no published modules yet`
              : `Set up ${activeCourse?.code} — ${activeCourse?.title}`
          }
          description={
            isStudent
              ? "Your professor has not published any course modules or readings yet. Check Announcements for updates."
              : "This course is currently empty. Create your first module to start organizing lecture notes, slides, and labs."
          }
          action={
            !isStudent ? (
              <Button
                onClick={() => setModuleModalState({ open: true, mode: "create", module: null })}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Create first module</span>
              </Button>
            ) : (
              <Button variant="outline" onClick={() => navigate("/announcements")}>
                Check announcements
              </Button>
            )
          }
        />
      ) : (
        <>
          {/* Compact Featured Preparation Panel (suppressed while searching) */}
          {isStudent && activePrepPack && !isSearching && activeTab === "byModule" && (
            <PrepPackPanel
              prepPack={activePrepPack}
              prepFact={prepFact}
              submissionFact={submissionFact}
              submissionChange={submissionLatestChange}
              progress={activePrepProgress}
              onOpen={() => {
                setSelectedPrepPackId(null);
                setPrepDrawerOpen(true);
              }}
              onContinueResource={(res) => {
                recordAccess(res.id, "open");
                setPassportResource(res);
              }}
            />
          )}

          {/* Student Featured Examination Card */}
          {isStudent && !isSearching && activeTab === "byModule" && (() => {
            const publishedAsmts = (state.assessments || []).filter(
              (a) => a.courseId === courseId && a.status === "published"
            );
            if (!publishedAsmts.length) return null;
            const asmt = publishedAsmts[0];
            const myAttempts = (state.assessmentAttempts || []).filter(
              (att) => att.assessmentId === asmt.id && att.studentId === "demo-student"
            );
            const maxAttempts = asmt.allowedAttempts || 1;
            const attemptsUsed = myAttempts.length;

            return (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-[var(--radius-feature)] border border-[var(--border)] bg-[var(--surface)] p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--soft-blue)] text-[var(--accent)]">
                    <Award className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-semibold text-[var(--accent)] bg-[var(--soft-blue)] px-2 py-0.5 rounded-full">
                        Course Examination
                      </span>
                      {asmt.dueDate && (
                        <span className="text-xs text-[var(--muted)]">Due {asmt.dueDate}</span>
                      )}
                    </div>
                    <h3 className="text-sm font-bold text-[var(--ink)] mt-0.5">{asmt.title}</h3>
                    <p className="text-xs text-[var(--muted)]">
                      {(asmt.questionIds || []).length} questions · {asmt.timeLimitMinutes ? `${asmt.timeLimitMinutes} min` : "Untimed"} · Attempts: {attemptsUsed}/{maxAttempts}
                    </p>
                  </div>
                </div>
                <Button
                  size="sm"
                  variant={attemptsUsed > 0 ? "outline" : "accent"}
                  onClick={() => navigate("/assessments")}
                  className="text-xs self-start sm:self-center"
                >
                  <Award className="h-4 w-4 mr-1" />
                  {attemptsUsed > 0 ? "View Assessment" : "Take Assessment"}
                </Button>
              </div>
            );
          })()}

          {/* Tabs */}
          <Tabs
            tabs={tabs}
            activeTab={activeTab}
            onChange={(tabId) => setModuleFilterPreset(tabId)}
            ariaLabel="Resource views"
          />

          <div className="course-content-grid">
            <CourseOverview
              state={state} courseId={courseId} modules={courseModules} resources={courseResources}
              currentModule={courseModules.find((m) => m.id === currentModuleId) || courseModules[0]}
              summary={courseProgressSummary} student={demoStudentRecord} students={courseStudents}
              nextStudyResource={nextStudyResource} changes={changelogItems}
              isLibraryView={isStudent && (activeTab === "saved" || activeTab === "recent")}
              onOpenResource={(res) => { if (isStudent) recordAccess(res.id, "open"); setPassportResource(res); }}
              onDetails={() => setStudentProgressOpen(true)}
              onChecklist={(pack) => { setSelectedPrepPackId(pack.id); setPrepDrawerOpen(true); }}
              onPrepPackEditor={(pack, modId) =>
                setPrepEditorState({
                  open: true,
                  pack: pack || null,
                  defaultModuleId:
                    modId ||
                    (courseModules.find((m) => m.id === currentModuleId) || courseModules[0])?.id ||
                    "",
                })
              }
              onFilter={(preset) => { clearAllFilters(); setModuleFilterPreset(preset); }}
              onUpload={() => setUploadModalState({ open: true, defaultModuleId: (courseModules.find((m) => m.id === currentModuleId) || courseModules[0])?.id || "" })}
              onAnnouncement={() => setComposerOpen(true)}
              onAnalytics={(targetKey, tab = "overview") => setReadinessDrawerState({ open: true, initialTab: tab, initialTargetKey: targetKey, initialCorrectionId: "" })}
              onCorrect={setCorrectionResource}
            />
            <div key={activeTab} className="course-content-main tab-panel-enter min-w-0 space-y-3.5">
              {/* Unified Section Toolbar & Accessible Filters Popover */}
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-[20px] font-semibold leading-snug tracking-tight text-[var(--ink)]">
                      {isSearching
                        ? "Search results"
                        : activeTab === "saved"
                        ? "Saved materials"
                        : activeTab === "recent"
                        ? "Recently opened"
                        : activeTab === "whatsNew"
                        ? "What's new"
                        : activeTab === "drafts"
                        ? "Draft materials"
                        : activeTab === "all"
                        ? "All resources"
                        : "Course content"}
                    </h2>
                    {showListInsteadOfAccordions && (
                      <span className="rounded-full bg-[var(--surface-muted)] px-2 py-0.5 text-[12px] font-semibold text-[var(--muted)] tabular-nums">
                        {filteredResources.length}{" "}
                        {filteredResources.length === 1 ? "resource" : "resources"}
                      </span>
                    )}
                  </div>
                  {!isSearching && activeTab === "saved" && (
                    <p className="mt-0.5 text-[13px] text-[var(--muted)]">
                      Bookmarked readings, slides, and labs saved for quick review across modules.
                    </p>
                  )}
                  {!isSearching && activeTab === "recent" && (
                    <p className="mt-0.5 text-[13px] text-[var(--muted)]">
                      Materials you opened or downloaded recently, ordered by your latest visit.
                    </p>
                  )}
                  {!isStudent && !showListInsteadOfAccordions && (
                    <p className="mt-0.5 text-[12.5px] text-[var(--muted)]">
                      Drag modules to rearrange their order.
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {!showListInsteadOfAccordions && (
                    <>
                      {courseModules.some((m) => m.number === 14) && (
                        <button
                          type="button"
                          onClick={jumpToCurrentWeek}
                          className="text-[13px] font-semibold text-[var(--link)] hover:underline cursor-pointer"
                        >
                          Jump to Week 14
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={
                          expandedModuleIds.size === courseModules.length
                            ? collapseAllModules
                            : expandAllModules
                        }
                        className="text-[13px] font-medium text-[var(--muted)] hover:text-[var(--ink)] hover:underline cursor-pointer"
                      >
                        {expandedModuleIds.size === courseModules.length
                          ? "Collapse all"
                          : "Expand all"}
                      </button>
                      {!isStudent && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setLearningPathOpen(true)}
                          className="text-[12.5px] font-semibold gap-1.5 h-8 text-[var(--accent)]"
                        >
                          <GitBranch className="h-3.5 w-3.5" />
                          <span>Learning Path</span>
                        </Button>
                      )}
                    </>
                  )}

                  {isSearching && (
                    <label className="inline-flex items-center gap-1.5 text-[13px] text-[var(--ink)] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={groupSearchByType}
                        onChange={(e) => setGroupSearchByType(e.target.checked)}
                        className="h-3.5 w-3.5 accent-[var(--primary)]"
                      />
                      <span>Group by type</span>
                    </label>
                  )}

                  {/* Filters Popover Trigger */}
                  <div ref={filterPopoverRef} className="relative">
                    <Button
                      variant="outline"
                      size="sm"
                      aria-expanded={filtersOpen}
                      aria-haspopup="dialog"
                      onClick={() => setFiltersOpen((v) => !v)}
                      className={cn(
                        "min-h-9 gap-1.5 border-[var(--border)] text-[13px]",
                        activeFilterCount > 0 &&
                          "border-[var(--primary)]/40 bg-[var(--selected)] text-[var(--primary)]"
                      )}
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                      <span className="tabular-nums">Filters ({activeFilterCount})</span>
                    </Button>

                    {filtersOpen && (
                      <div
                        role="dialog"
                        aria-label="Filter and sort resources"
                        className="fixed inset-x-3 top-20 z-40 sm:absolute sm:inset-auto sm:right-0 sm:top-full sm:mt-1.5 sm:w-[320px] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3"
                        style={{ boxShadow: "var(--shadow-overlay)" }}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-semibold text-[var(--ink)]">
                            Filter &amp; sort
                          </span>
                          {activeFilterCount > 0 && (
                            <button
                              type="button"
                              onClick={clearAllFilters}
                              className="text-[13px] font-medium text-[var(--link)] hover:underline cursor-pointer"
                            >
                              Reset filters
                            </button>
                          )}
                        </div>

                        <div>
                          <label
                            htmlFor="filter-type"
                            className="block text-[13px] font-medium text-[var(--ink)]"
                          >
                            File type
                          </label>
                          <select
                            id="filter-type"
                            value={fileTypeFilter}
                            onChange={(e) => setFileTypeFilter(e.target.value)}
                            className="mt-1 h-9 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-2.5 text-sm text-[var(--ink)]"
                          >
                            <option value="all">All file types</option>
                            <option value="pdf">PDF</option>
                            <option value="slides">Slides</option>
                            <option value="lab">Lab</option>
                            <option value="code">Code</option>
                            <option value="video">Video</option>
                            <option value="reference">Reference</option>
                          </select>
                        </div>

                        <div>
                          <label
                            htmlFor="filter-mod"
                            className="block text-[13px] font-medium text-[var(--ink)]"
                          >
                            Module
                          </label>
                          <select
                            id="filter-mod"
                            value={moduleFilter}
                            onChange={(e) => setModuleFilter(e.target.value)}
                            className="mt-1 h-9 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-2.5 text-sm text-[var(--ink)]"
                          >
                            <option value="all">All modules</option>
                            {courseModules.map((m) => (
                              <option key={m.id} value={m.id}>
                                {String(m.number).padStart(2, "0")} · {m.title}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label
                            htmlFor="sort-order"
                            className="block text-[13px] font-medium text-[var(--ink)]"
                          >
                            Sort order
                          </label>
                          <select
                            id="sort-order"
                            value={sortBy}
                            onChange={(e) => setSortBy(e.target.value)}
                            className="mt-1 h-9 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-2.5 text-sm text-[var(--ink)]"
                          >
                            <option value="order">
                              {isSearching ? "Best match" : "Module order"}
                            </option>
                            <option value="updated">Recently updated</option>
                            <option value="title">Title (A–Z)</option>
                          </select>
                        </div>

                        <label className="flex items-center gap-2 pt-1 text-sm text-[var(--ink)] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={requiredOnly}
                            onChange={(e) => setRequiredOnly(e.target.checked)}
                            className="h-4 w-4 accent-[var(--primary)]"
                          />
                          <span>Required readings only</span>
                        </label>

                        <div className="flex justify-end border-t border-[var(--border)] pt-2.5">
                          <Button size="xs" onClick={() => setFiltersOpen(false)}>
                            Apply
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Active filter summary strip */}
              {hasFilterCriteria && (
                <div className="flex flex-wrap items-center gap-2 text-[13px]">
                  {fileTypeFilter !== "all" && (
                    <button
                      type="button"
                      onClick={() => setFileTypeFilter("all")}
                      className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-muted)] px-2 py-1 font-medium text-[var(--ink)] hover:bg-[var(--selected)] cursor-pointer"
                    >
                      <span>Type: {getFileTypeLabel(fileTypeFilter)}</span>
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  )}
                  {moduleFilter !== "all" && (
                    <button
                      type="button"
                      onClick={() => setModuleFilter("all")}
                      className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-muted)] px-2 py-1 font-medium text-[var(--ink)] hover:bg-[var(--selected)] cursor-pointer"
                    >
                      <span>
                        Module {String(moduleMap.get(moduleFilter)?.number || "").padStart(2, "0")}
                      </span>
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  )}
                  {requiredOnly && (
                    <button
                      type="button"
                      onClick={() => setRequiredOnly(false)}
                      className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-muted)] px-2 py-1 font-medium text-[var(--ink)] hover:bg-[var(--selected)] cursor-pointer"
                    >
                      <span>Required only</span>
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="font-medium text-[var(--link)] hover:underline cursor-pointer"
                  >
                    Reset filters
                  </button>
                </div>
              )}

              {/* Search / Filtered Results OR Unified Compact Module List */}
              {showListInsteadOfAccordions ? (
                <div className="space-y-4">
                  {activeTab === "whatsNew" && !isSearching && personalRevisionQueue.length > 0 && (
                    <section className="space-y-2.5" aria-label="Personal revision queue">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-[14px] font-semibold text-[var(--ink)]">
                          Needs review ({personalRevisionQueue.length})
                        </h3>
                        <span className="text-[12px] text-[var(--muted)]">
                          Targeted updates, clarifications, and flagged materials for review
                        </span>
                      </div>
                      <div className="divide-y divide-[var(--border)] overflow-hidden rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)]">
                        {personalRevisionQueue.map((item) => (
                          <div
                            key={item.id}
                            className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-start sm:justify-between"
                          >
                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] font-semibold">
                                <span
                                  className={cn(
                                    "rounded-[var(--radius-sm)] px-1.5 py-0.5",
                                    item.required
                                      ? "bg-[var(--correction-bg)] text-[var(--correction)]"
                                      : "bg-[var(--selected)] text-[var(--primary)]"
                                  )}
                                >
                                  {item.kindLabel}
                                </span>
                                <span className="text-[var(--muted)]">
                                  Week {String(item.module.number).padStart(2, "0")} · ~{item.estimatedMinutes} min
                                </span>
                              </div>
                              <p className="text-sm font-semibold text-[var(--ink)]">{item.title}</p>
                              <p className="text-[13px] text-[var(--ink)]">{item.detail}</p>
                              {item.changedSections?.length > 0 && (
                                <p className="text-[12px] text-[var(--muted)]">
                                  Focus: {item.changedSections.join(", ")}
                                </p>
                              )}
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                              <Button
                                size="xs"
                                variant="primary"
                                onClick={() => {
                                  if (isStudent) recordAccess(item.resource.id, "open");
                                  setPassportResource(item.resource);
                                }}
                              >
                                Review now
                              </Button>
                              <button
                                type="button"
                                onClick={() => dismissRevisionItem(item.id)}
                                className="text-[12px] font-medium text-[var(--muted)] hover:text-[var(--ink)] hover:underline cursor-pointer px-1.5 py-1"
                              >
                                Dismiss
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>
                  )}

                  {activeTab === "whatsNew" && !isSearching && changelogItems.length > 0 && (
                    <section className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-[14px] font-semibold text-[var(--ink)]">
                          Personal changelog ({changelogItems.length})
                        </h3>
                        <span className="text-[12px] text-[var(--muted)]">
                          Chronological summary of corrections, replacement files, and new uploads
                        </span>
                      </div>
                      <div className="divide-y divide-[var(--border)] overflow-hidden rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)]">
                        {changelogItems.map((item) => (
                          <div
                            key={item.id}
                            className={cn(
                              "flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-start sm:justify-between",
                              item.kind === "correction" && "bg-[var(--correction-bg)]/45"
                            )}
                          >
                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] font-semibold text-[var(--muted)]">
                                <span
                                  className={cn(
                                    "rounded-[var(--radius-sm)] px-1.5 py-0.5",
                                    item.kind === "correction"
                                      ? "bg-[var(--correction-bg)] text-[var(--correction)]"
                                      : "bg-[var(--surface-muted)] text-[var(--ink)]"
                                  )}
                                >
                                  {item.whatChanged}
                                </span>
                                <span className="tabular-nums">{formatShortDate(item.date)}</span>
                                <span>· {item.author}</span>
                              </div>
                              <p className="text-sm font-semibold text-[var(--ink)]">{item.title}</p>
                              <p className="text-[13px] text-[var(--ink)]">{item.detail}</p>
                              {item.note && (
                                <p className="text-[12px] text-[var(--muted)]">Note: {item.note}</p>
                              )}
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                              {item.threadId && (
                                <Button
                                  size="xs"
                                  variant="primary"
                                  onClick={() => {
                                    markClarificationThreadRead(item.threadId);
                                    navigate("/clarifications", {
                                      state: { threadId: item.threadId },
                                    });
                                  }}
                                >
                                  View response
                                </Button>
                              )}
                              {item.resource && !item.threadId && (
                                <Button
                                  size="xs"
                                  variant="outline"
                                  onClick={() => {
                                    if (isStudent) recordAccess(item.resource.id, "open");
                                    setPassportResource(item.resource);
                                  }}
                                >
                                  Open material
                                </Button>
                              )}
                              <button
                                type="button"
                                onClick={() => dismissChangelogItem(item.id)}
                                className="text-[12px] font-medium text-[var(--muted)] hover:text-[var(--ink)] hover:underline cursor-pointer px-1.5 py-1"
                              >
                                Dismiss
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>
                  )}

                  {filteredResources.length === 0 &&
                  !(
                    activeTab === "whatsNew" &&
                    !isSearching &&
                    (changelogItems.length > 0 || personalRevisionQueue.length > 0)
                  ) ? (
                    <EmptyState
                      title={
                        activeTab === "saved"
                          ? "No saved materials yet"
                          : activeTab === "recent"
                          ? "No recently opened materials"
                          : activeTab === "whatsNew"
                          ? "No recent updates yet"
                          : activeTab === "drafts"
                          ? "No draft materials"
                          : "No matching resources found"
                      }
                      description={
                        activeTab === "saved"
                          ? "Bookmark readings or labs using the bookmark icon to keep them here for quick review."
                          : activeTab === "recent"
                          ? "Open or download any lecture, reading, or lab to build your recent study history."
                          : activeTab === "whatsNew"
                          ? "Newly added materials, updated file versions, and corrected deadlines will appear here."
                          : activeTab === "drafts"
                          ? "All course materials are currently published to students."
                          : "Try a different keyword (like 'Lab 7', 'rotations', 'Lecture_17.pdf', 'BFS', or 'Week 8') or reset your filters."
                      }
                      action={
                        hasFilterCriteria ? (
                          <Button variant="outline" onClick={clearAllFilters}>
                            Clear search &amp; filters
                          </Button>
                        ) : null
                      }
                    />
                  ) : groupedSearchResults ? (
                    <div className="space-y-4">
                      {groupedSearchResults.map((group) => (
                        <section key={group.type} className="space-y-1.5">
                          <h3 className="text-[13px] font-semibold text-[var(--muted)] tabular-nums">
                            {group.label} ({group.items.length})
                          </h3>
                          <MotionList identity={group.items.map(r => r.id).join(":")} className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)]">
                            {group.items.map((res) => renderResourceItem(res, true))}
                          </MotionList>
                        </section>
                      ))}
                    </div>
                  ) : (
                    <MotionList identity={filteredResources.map(r => r.id).join(":")} className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)]">
                      {filteredResources.map((res) => renderResourceItem(res, true))}
                    </MotionList>
                  )}

                  {isSearching && matchingAnnouncements.length > 0 && (
                    <section className="space-y-2 pt-2">
                      <h3 className="text-[13px] font-semibold text-[var(--muted)] tabular-nums">
                        Matching announcements ({matchingAnnouncements.length})
                      </h3>
                      <div className="divide-y divide-[var(--border)] overflow-hidden rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)]">
                        {matchingAnnouncements.map((ann) => (
                          <div
                            key={ann.id}
                            className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <Megaphone
                                  className="h-4 w-4 shrink-0 text-[var(--primary)]"
                                  aria-hidden="true"
                                />
                                <span className="text-sm font-semibold text-[var(--ink)]">
                                  {ann.title}
                                </span>
                              </div>
                              <p className="mt-0.5 text-[13px] text-[var(--muted)] line-clamp-2">
                                {ann.message}
                              </p>
                            </div>
                            <Button
                              variant="outline"
                              size="xs"
                              onClick={() => navigate("/announcements")}
                            >
                              View announcement
                            </Button>
                          </div>
                        ))}
                      </div>
                    </section>
                  )}
                </div>
              ) : (
                <DndContext
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragStart={handleDragStart}
                  onDragOver={handleDragOver}
                  onDragEnd={handleDragEnd}
                  onDragCancel={handleDragCancel}
                >
                  <SortableContext
                    items={courseModules.map((m) => m.id)}
                    strategy={verticalListSortingStrategy}
                    disabled={isStudent}
                  >
                    <div className="space-y-2">
                      {courseModules.map((mod, idx) => {
                        const isExpanded = expandedModuleIds.has(mod.id);
                        const isCurrentWeek = mod.number === 14;
                        const modResources = courseResources
                          .filter((r) => r.moduleId === mod.id)
                          .sort((a, b) => (a.order || 0) - (b.order || 0));
                        const modProgress = moduleProgressMap.get(mod.id);
                        const modRequiredCount = modResources.filter(
                          (r) => r.required && r.status === "published"
                        ).length;
                        const modFacts = getLinkedFactsForEntity("module", mod.id);
                        const correctionCount = modFacts.filter((f) => f.fact.revision > 1).length;
                        const triggerId = `module-trigger-${mod.id}`;
                        const panelId = `module-panel-${mod.id}`;

                        const isModuleComplete =
                          isStudent &&
                          modProgress &&
                          !modProgress.emptyDenominator &&
                          modProgress.completedCount === modProgress.totalRequired;

                        return (
                          <SortableModuleItem
                            key={mod.id}
                            mod={mod}
                            enabled={!isStudent}
                            activeDragType={activeDragItem?.type || null}
                            activeResourceModuleId={activeDragItem?.moduleId || null}
                            isDropHighlighted={dropTargetModId === mod.id}
                            innerRef={(el) => {
                              moduleRefs.current[mod.id] = el;
                            }}
                          >
                            {({
                              setRef,
                              style,
                              isDragging,
                              isOverModule,
                              isResourceTarget,
                              isResourceDropActive,
                              dragHandleProps,
                            }) => (
                              <section
                                ref={setRef}
                                style={{ ...style, boxShadow: "var(--shadow-feature)" }}
                                className={cn(
                                  "relative scroll-mt-20 rounded-[var(--radius-md)] border bg-[var(--surface)] transition-colors duration-200",
                                  isDragging && "opacity-45 ring-2 ring-[var(--accent)]/40",
                                  isOverModule &&
                                    "border-[var(--accent)] ring-2 ring-[var(--soft-blue)] before:absolute before:inset-x-3 before:-top-1.5 before:h-[3px] before:rounded-full before:bg-[var(--accent)]",
                                  isResourceDropActive
                                    ? "border-[var(--accent)] bg-[var(--soft-blue)]/50 ring-2 ring-[var(--accent)]/30"
                                    : isResourceTarget
                                    ? "border-[var(--powder)] bg-[var(--soft-blue)]/20"
                                    : isExpanded
                                    ? "border-[var(--accent)]/40"
                                    : isCurrentWeek
                                    ? "border-[var(--accent)]/40 bg-[var(--soft-blue)]/40"
                                    : "border-[var(--border)]"
                                )}
                              >
                                <div
                                  className={cn(
                                    "flex flex-col gap-2 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:px-4 sm:py-3 transition-colors duration-150",
                                    isExpanded
                                      ? "rounded-t-[9px] border-b border-[var(--border)] bg-[var(--soft-blue)]/70"
                                      : isCurrentWeek
                                      ? "rounded-[9px] hover:bg-[var(--soft-blue)]/70"
                                      : "rounded-[9px] hover:bg-[var(--surface-expanded)]"
                                  )}
                                >
                                  <div className="flex w-full min-w-0 items-center gap-2 sm:w-auto sm:flex-1">
                                    {!isStudent && dragHandleProps && (
                                      <button
                                        type="button"
                                        {...dragHandleProps.attributes}
                                        {...dragHandleProps.listeners}
                                        aria-label={`Drag to reorder ${mod.title}`}
                                        title="Drag to reorder module"
                                        className="inline-flex h-8 w-6 shrink-0 items-center justify-center rounded-[var(--radius-sm)] text-[var(--muted)] hover:bg-white/70 hover:text-[var(--ink)] cursor-grab active:cursor-grabbing touch-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus)]"
                                      >
                                        <GripVertical className="h-4 w-4" aria-hidden="true" />
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      id={triggerId}
                                      aria-expanded={isExpanded}
                                      aria-controls={panelId}
                                      onClick={() => toggleModuleExpand(mod.id)}
                                      className="flex w-full min-w-0 flex-1 items-center justify-between gap-3 text-left cursor-pointer min-h-[40px]"
                                    >
                                      <div className="flex min-w-0 flex-1 items-center gap-3">
                                        <span
                                          className={cn(
                                            "inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[7px] border text-[12px] font-semibold tabular-nums transition-colors duration-150",
                                            isExpanded || isCurrentWeek
                                              ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                                              : isModuleComplete
                                              ? "border-[var(--success)]/30 bg-[var(--success-bg)] text-[var(--success)]"
                                              : "border-[var(--border)] bg-[var(--surface-muted)] text-[var(--ink)]"
                                          )}
                                        >
                                          {String(mod.number).padStart(2, "0")}
                                        </span>

                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                                  <span className="text-[15px] font-semibold leading-snug text-[var(--ink)]">
                                    {mod.title}
                                  </span>
                                  {mod.status === "draft" && (
                                    <span className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--muted)]">
                                      Draft
                                    </span>
                                  )}
                                </div>
                                <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12.5px] leading-snug text-[var(--muted)] tabular-nums">
                                  <span>
                                    {modResources.length}{" "}
                                    {modResources.length === 1 ? "material" : "materials"}
                                  </span>
                                  {isStudent && modProgress && !modProgress.emptyDenominator && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span
                                        className={cn(
                                          modProgress.completedCount === modProgress.totalRequired &&
                                            "font-medium text-[var(--success)]"
                                        )}
                                      >
                                        {modProgress.completedCount} of {modProgress.totalRequired} required materials complete
                                      </span>
                                    </>
                                  )}
                                  {!isStudent && modRequiredCount > 0 && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span>{modRequiredCount} required</span>
                                    </>
                                  )}
                                  {correctionCount > 0 && (
                                    <>
                                      <span className="sm:hidden" aria-hidden="true">·</span>
                                      <span className="font-medium text-[var(--correction)] sm:hidden">
                                        {correctionCount}{" "}
                                        {correctionCount === 1 ? "correction" : "corrections"}
                                      </span>
                                    </>
                                  )}
                                  {isCurrentWeek && (
                                    <>
                                      <span className="sm:hidden" aria-hidden="true">·</span>
                                      <span className="font-semibold text-[var(--primary)] sm:hidden">
                                        Current week
                                      </span>
                                    </>
                                  )}
                                </div>
                                {isStudent && modProgress && !modProgress.emptyDenominator && (
                                  <HorizontalProgressBar
                                    value={modProgress.completedCount}
                                    max={modProgress.totalRequired}
                                    label={`${mod.title} required completion`}
                                    color={
                                      modProgress.completedCount === modProgress.totalRequired
                                        ? "var(--success)"
                                        : "var(--primary)"
                                    }
                                    heightClass="mt-1 h-1 max-w-[160px]"
                                    className={isExpanded ? "bg-[var(--border)]" : undefined}
                                  />
                                )}
                              </div>
                            </div>

                            {/* Contextual Right Status (sm+) + Chevron */}
                            <div className="flex shrink-0 items-center gap-2.5">
                              {correctionCount > 0 && (
                                <span className="hidden sm:inline text-[12px] font-medium text-[var(--correction)] tabular-nums">
                                  {correctionCount}{" "}
                                  {correctionCount === 1 ? "correction" : "corrections"}
                                </span>
                              )}
                                {isCurrentWeek && (
                                <span className="hidden sm:inline rounded-full border border-[var(--powder)] bg-[var(--soft-blue)] px-2.5 py-0.5 text-[11.5px] font-semibold text-[var(--accent)]">
                                  Current Week
                                </span>
                              )}
                              <ChevronDown
                                className={cn(
                                  "h-4 w-4 text-[var(--muted)] transition-transform duration-[180ms]",
                                  isExpanded && "rotate-180 text-[var(--ink)]"
                                )}
                                aria-hidden="true"
                              />
                            </div>
                          </button>
                                  </div>

                          {!isStudent && (
                            <div
                              className={cn(
                                "flex w-full flex-wrap items-center justify-end gap-1.5 border-t pt-2 sm:w-auto sm:shrink-0 sm:border-t-0 sm:pt-0 sm:pl-2",
                                isExpanded ? "border-[var(--powder)]/70" : "border-[var(--border)]/60"
                              )}
                            >
                              <Button
                                variant="outline"
                                size="xs"
                                onClick={() =>
                                  setUploadModalState({ open: true, defaultModuleId: mod.id })
                                }
                              >
                                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Add file</span>
                              </Button>
                              <ActionDisclosure label={`More actions for ${mod.title}`}>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  disabled={idx === 0}
                                  onClick={() => reorderModule(mod.id, "up")}
                                  aria-label={`Move ${mod.title} up`}
                                  title="Move module up"
                                  className="w-full justify-start"
                                >
                                  <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Move up</span>
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  disabled={idx === courseModules.length - 1}
                                  onClick={() => reorderModule(mod.id, "down")}
                                  aria-label={`Move ${mod.title} down`}
                                  title="Move module down"
                                  className="w-full justify-start"
                                >
                                  <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Move down</span>
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() =>
                                    setModuleModalState({ open: true, mode: "edit", module: mod })
                                  }
                                  aria-label={`Edit ${mod.title}`}
                                  title="Edit module"
                                  className="w-full justify-start"
                                >
                                  <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Edit module</span>
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() =>
                                    updateModule(mod.id, {
                                      status: mod.status === "draft" ? "published" : "draft",
                                    })
                                  }
                                  aria-label={
                                    mod.status === "draft"
                                      ? `Publish ${mod.title}`
                                      : `Unpublish ${mod.title}`
                                  }
                                  title={mod.status === "draft" ? "Publish module" : "Set to draft"}
                                  className="w-full justify-start"
                                >
                                  <span>{mod.status === "draft" ? "Publish module" : "Set to draft"}</span>
                                  {mod.status === "draft" ? (
                                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                  ) : (
                                    <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                                  )}
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setDeleteConfirm({ type: "module", item: mod })}
                                  aria-label={`Delete ${mod.title}`}
                                  className="w-full justify-start text-[var(--error)] hover:bg-[var(--error-bg)]"
                                >
                                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Delete module</span>
                                </Button>
                              </ActionDisclosure>
                            </div>
                          )}
                        </div>

                        {(() => {
                            const modulePrepPack = state.prepPacks.find(
                              (p) =>
                                p.courseId === courseId &&
                                p.moduleId === mod.id &&
                                (!isStudent || p.status !== "draft")
                            );
                            const modViewMode = moduleViewModes[mod.id] || "grouped";
                            const modGroupedResources =
                              modViewMode === "grouped" ? groupResourcesForModule(modResources) : [];
                            return (
                              <AnimatedAccordion open={isExpanded}
                                id={panelId}
                                role="region"
                                aria-labelledby={triggerId}
                                className="motion-module-content rounded-b-[11px] bg-[var(--surface-expanded)] p-3 sm:p-4 lg:p-5 space-y-4"
                              >
                                {/* Lightweight Module Introduction */}
                                {(mod.objective || modulePrepPack || !isStudent) && (
                                  <div className="border-b border-[var(--border)]/70 pb-3.5">
                                    <div className="flex items-center gap-2 text-[13.5px] font-semibold text-[var(--ink)]">
                                      <Compass
                                        className="h-4 w-4 shrink-0 text-[var(--accent)]"
                                        aria-hidden="true"
                                      />
                                      <span>Start here</span>
                                    </div>
                                    {mod.objective && (
                                      <p className="mt-1 text-[14px] leading-relaxed text-[var(--body)]">
                                        {mod.objective}
                                      </p>
                                    )}
                                    {(modulePrepPack || !isStudent) && (
                                      <div className="mt-2.5 flex flex-wrap items-center gap-3">
                                        {modulePrepPack && (
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setSelectedPrepPackId(modulePrepPack.id);
                                              setPrepDrawerOpen(true);
                                            }}
                                            className="inline-flex min-h-8 items-center gap-1.5 text-[13.5px] font-semibold text-[var(--accent)] hover:underline cursor-pointer"
                                          >
                                            <BookOpen
                                              className="h-4 w-4 shrink-0"
                                              aria-hidden="true"
                                            />
                                            <span>
                                              View {mod.title} Prep Pack
                                              {modulePrepPack.status === "draft" ? " (Draft)" : ""}
                                            </span>
                                            <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                          </button>
                                        )}
                                        {!isStudent && (
                                          <Button
                                            size="xs"
                                            variant="outline"
                                            onClick={() =>
                                              setPrepEditorState({
                                                open: true,
                                                pack: modulePrepPack || null,
                                                defaultModuleId: mod.id,
                                              })
                                            }
                                          >
                                            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                                            <span>
                                              {modulePrepPack
                                                ? "Edit preparation pack"
                                                : "Create preparation pack"}
                                            </span>
                                          </Button>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                )}

                                {/* Learning Materials Section */}
                                <div className="space-y-2.5">
                                  <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
                                    <div className="flex items-baseline gap-2">
                                      <h3 className="text-[14px] font-semibold text-[var(--ink)]">
                                        Learning materials
                                      </h3>
                                      <span className="text-[13px] font-medium text-[var(--muted)] tabular-nums">
                                        {modResources.length}{" "}
                                        {modResources.length === 1 ? "resource" : "resources"}
                                      </span>
                                    </div>

                                    {modResources.length > 0 && (
                                      <div
                                        role="group"
                                        aria-label={`View mode for ${mod.title}`}
                                        className="inline-flex items-center rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface)] p-0.5 text-[12px]"
                                      >
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setModuleViewModes((prev) => ({
                                              ...prev,
                                              [mod.id]: "grouped",
                                            }))
                                          }
                                          className={cn(
                                            "rounded-[6px] px-2.5 py-1 font-medium transition-colors cursor-pointer",
                                            modViewMode === "grouped"
                                              ? "bg-[var(--mist)] text-[var(--ink)] font-semibold"
                                              : "text-[var(--muted)] hover:text-[var(--ink)]"
                                          )}
                                        >
                                          Group by type
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setModuleViewModes((prev) => ({
                                              ...prev,
                                              [mod.id]: "order",
                                            }))
                                          }
                                          className={cn(
                                            "rounded-[6px] px-2.5 py-1 font-medium transition-colors cursor-pointer",
                                            modViewMode === "order"
                                              ? "bg-[var(--mist)] text-[var(--ink)] font-semibold"
                                              : "text-[var(--muted)] hover:text-[var(--ink)]"
                                          )}
                                        >
                                          Learning order
                                        </button>
                                      </div>
                                    )}
                                  </div>

                                  {modResources.length === 0 ? (
                                    <div className="sm:ml-1.5 sm:border-l-2 sm:border-[var(--powder)] sm:pl-4">
                                      <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-5 text-center text-sm text-[var(--muted)]">
                                        {isStudent ? (
                                          "No materials have been published in this module yet."
                                        ) : (
                                          <div className="flex flex-col items-center gap-2">
                                            <span>This module has no materials yet.</span>
                                            <Button
                                              variant="outline"
                                              size="sm"
                                              onClick={() =>
                                                setUploadModalState({
                                                  open: true,
                                                  defaultModuleId: mod.id,
                                                })
                                              }
                                            >
                                              Upload first file
                                            </Button>
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  ) : modViewMode === "grouped" ? (
                                    <div className="space-y-2.5">
                                      {modGroupedResources.map((group) => (
                                        <MaterialSection key={group.key} group={group}>
                                          {group.items.map((res) => renderResourceItem(res))}
                                        </MaterialSection>
                                      ))}
                                    </div>
                                  ) : (
                                    <SortableContext
                                      items={modResources.map((r) => r.id)}
                                      strategy={verticalListSortingStrategy}
                                      disabled={isStudent}
                                    >
                                      <div className="space-y-2.5 sm:ml-1.5 sm:border-l-2 sm:border-[var(--powder)] sm:pl-4">
                                        {modResources.map((res) => (
                                          <SortableResourceItem
                                            key={res.id}
                                            resource={res}
                                            enabled={!isStudent}
                                          >
                                            {({ dragHandleProps, isDragging }) =>
                                              renderResourceItem(res, false, true, {
                                                dragHandleProps,
                                                isDragging,
                                              })
                                            }
                                          </SortableResourceItem>
                                        ))}
                                      </div>
                                    </SortableContext>
                                  )}
                                </div>

                                {modResources.length >= 3 && (
                                  <div className="flex items-center justify-end pt-1">
                                    <button
                                      type="button"
                                      onClick={() => collapseModuleFromBottom(mod.id)}
                                      className="inline-flex min-h-9 items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-[13px] font-medium text-[var(--muted)] transition-colors hover:border-[var(--border-control)] hover:text-[var(--ink)] cursor-pointer"
                                    >
                                      <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                                      <span>Collapse module</span>
                                    </button>
                                  </div>
                                )}
                              </AnimatedAccordion>
                            );
                          })()}
                      </section>
                            )}
                          </SortableModuleItem>
                        );
                      })}

                      <div className="px-1 pt-1 text-[13px] text-[var(--muted)] tabular-nums">
                        {courseModules.length} {courseModules.length === 1 ? "module" : "modules"}{" "}
                        available · Expand any week to view materials
                      </div>
                    </div>
                  </SortableContext>

                  <DragOverlay>
                    {activeDragItem?.type === "module" && activeDragItem.item ? (
                      <div
                        className="rounded-[var(--radius-md)] border border-[var(--accent)] bg-[var(--surface)] px-4 py-3"
                        style={{ boxShadow: "var(--shadow-overlay)" }}
                      >
                        <div className="flex items-center gap-3">
                          <GripVertical className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                          <span className="inline-flex h-7 w-7 items-center justify-center rounded-[7px] bg-[var(--accent)] text-[12px] font-semibold text-white tabular-nums">
                            {String(activeDragItem.item.number).padStart(2, "0")}
                          </span>
                          <span className="text-[15px] font-semibold text-[var(--ink)]">
                            {activeDragItem.item.title}
                          </span>
                        </div>
                      </div>
                    ) : activeDragItem?.type === "resource" && activeDragItem.item ? (
                      <div
                        className="rounded-[var(--radius-md)] border border-[var(--accent)] bg-[var(--surface)] px-4 py-2.5"
                        style={{ boxShadow: "var(--shadow-overlay)" }}
                      >
                        <div className="flex items-center gap-2.5">
                          <GripVertical className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                          <span className="text-[14px] font-semibold text-[var(--ink)]">
                            {activeDragItem.item.title}
                          </span>
                        </div>
                      </div>
                    ) : null}
                  </DragOverlay>
                </DndContext>
              )}
            </div>


          </div>
        </>
      )}

      <AnnouncementComposerModal open={composerOpen && !isStudent} onClose={() => setComposerOpen(false)} courseId={courseId} />

      {/* Resource Passport Drawer */}
      <ResourcePassport
        open={Boolean(passportResource)}
        onClose={() => setPassportResource(null)}
        resource={
          passportResource
            ? state.resources.find((r) => r.id === passportResource.id) || passportResource
            : null
        }
        orderedResources={filteredResources}
        onSelectResource={(r) => {
          if (isStudent) recordAccess(r.id, "open");
          setPassportResource(r);
        }}
        onOpenAnnouncement={() => navigate("/announcements")}
        onCorrectFact={!isStudent ? setCorrectionResource : undefined}
        onEditResource={!isStudent ? setEditResource : undefined}
        onReplaceFile={!isStudent ? setReplaceResource : undefined}
      />

      {/* Prep Pack Drawer */}
      <PrepPackDrawer
        open={prepDrawerOpen}
        onClose={() => setPrepDrawerOpen(false)}
        prepPack={drawerPrepPack}
        onOpenResource={(r) => {
          if (isStudent) recordAccess(r.id, "open");
          setPassportResource(r);
        }}
        onEditPrepPack={
          !isStudent
            ? (pack) => {
                setPrepDrawerOpen(false);
                setPrepEditorState({
                  open: true,
                  pack,
                  defaultModuleId: pack.moduleId,
                });
              }
            : undefined
        }
      />

      {/* Professor Create/Edit Preparation Pack Modal */}
      <PrepPackEditorModal
        open={prepEditorState.open && !isStudent}
        onClose={() =>
          setPrepEditorState({ open: false, pack: null, defaultModuleId: "" })
        }
        courseId={courseId}
        initialPack={prepEditorState.pack}
        defaultModuleId={prepEditorState.defaultModuleId}
        modules={courseModules}
        onPublished={(savedPack) => {
          setSelectedPrepPackId(savedPack.id);
          if (savedPack.moduleId) {
            setExpandedModuleIds((prev) => new Set(prev).add(savedPack.moduleId));
          }
        }}
      />

      {/* Student Full Course Progress Breakdown Drawer */}
      <StudentProgressDrawer
        open={studentProgressOpen}
        onClose={() => setStudentProgressOpen(false)}
        course={activeCourse}
        summary={courseProgressSummary}
        moduleRows={studentModuleRows}
        completedMeta={state.completedResourceMeta}
        onJumpToModule={jumpToModuleById}
        onOpenResource={(r) => {
          recordAccess(r.id, "open");
          setPassportResource(r);
        }}
      />

      {/* Professor Class Readiness, Roster, & Correction Ack Drawer */}
      <ClassReadinessDrawer
        open={readinessDrawerState.open}
        onClose={() =>
          setReadinessDrawerState((prev) => ({ ...prev, open: false }))
        }
        initialTab={readinessDrawerState.initialTab}
        initialTargetKey={readinessDrawerState.initialTargetKey || activeReadinessTargetKey}
        initialCorrectionId={readinessDrawerState.initialCorrectionId}
        course={activeCourse}
        students={courseStudents}
        modules={courseModules.filter((m) => m.status === "published")}
        resources={courseResources}
        prepPacks={(state.prepPacks || []).filter((p) => p.courseId === courseId)}
        facts={state.facts}
        factLinks={state.factLinks}
        factChanges={state.factChanges}
        announcements={publishedCourseAnnouncements}
        onOpenResource={(r) => setPassportResource(r)}
        onCorrectFact={(r) => setCorrectionResource(r)}
        onReplaceFile={(r) => setReplaceResource(r)}
      />

      {/* Professor Create/Edit Module Modal */}
      <ModuleFormModal
        open={moduleModalState.open}
        onClose={() => setModuleModalState({ open: false, mode: "create", module: null })}
        mode={moduleModalState.mode}
        initialModule={moduleModalState.module}
        suggestedNumber={
          courseModules.length > 0 ? Math.max(...courseModules.map((m) => m.number)) + 1 : 1
        }
        onSubmit={(payload) => {
          if (moduleModalState.mode === "edit" && moduleModalState.module) {
            updateModule(moduleModalState.module.id, payload);
          } else {
            const newId = createModule(courseId, payload);
            setExpandedModuleIds((prev) => new Set(prev).add(newId));
          }
        }}
      />

      {/* Professor Upload Workspace Modal */}
      <UploadWorkspaceModal
        open={uploadModalState.open}
        onClose={() => setUploadModalState({ open: false, defaultModuleId: "" })}
        courseId={courseId}
        modules={courseModules}
        defaultModuleId={uploadModalState.defaultModuleId}
        onDoneResult={(info) => {
          const targets = info?.moduleIds || [];
          if (targets.length > 0) {
            setExpandedModuleIds((prev) => {
              const next = new Set(prev);
              targets.forEach((id) => next.add(id));
              return next;
            });
            setModuleViewModes((prev) => {
              const next = { ...prev };
              targets.forEach((id) => {
                next[id] = "grouped";
              });
              return next;
            });
          }
        }}
      />

      {/* Professor Edit / Move Resource Modal */}
      <ResourceEditModal
        open={Boolean(editResource)}
        onClose={() => setEditResource(null)}
        resource={editResource}
        modules={courseModules}
        linkedFacts={editResource ? getLinkedFactsForEntity("resource", editResource.id) : []}
        onSave={updateResource}
        onOpenFactEditor={(res) => setCorrectionResource(res)}
      />

      {/* Professor Replace File Modal */}
      <ReplaceFileModal
        open={Boolean(replaceResource)}
        onClose={() => setReplaceResource(null)}
        resource={replaceResource}
        onConfirmReplace={replaceResourceFile}
      />

      {/* Freshness Layer Correction Editor Modal */}
      <CorrectionEditorModal
        open={Boolean(correctionResource)}
        onClose={() => setCorrectionResource(null)}
        resource={correctionResource}
      />

      {/* Delete Confirmation Modal */}
      <Modal
        open={Boolean(deleteConfirm)}
        onClose={() => setDeleteConfirm(null)}
        title={
          deleteConfirm?.type === "module"
            ? `Delete module "${deleteConfirm.item.title}"?`
            : `Delete resource "${deleteConfirm?.item?.title}"?`
        }
        maxWidth="max-w-md"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleteConfirm(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive-solid"
              onClick={() => {
                if (deleteConfirm.type === "module") {
                  deleteModule(deleteConfirm.item.id);
                } else {
                  deleteResource(deleteConfirm.item.id);
                }
                setDeleteConfirm(null);
              }}
            >
              Delete permanently
            </Button>
          </>
        }
      >
        <div className="space-y-2 text-sm text-[var(--ink)]">
          <p>
            {deleteConfirm?.type === "module"
              ? "Deleting this module will permanently remove all resources inside it."
              : "Deleting this resource will permanently remove it from Modules, Search, and Saved views."}
          </p>
          {deleteImpactCount > 0 && (
            <p className="rounded-[var(--radius-sm)] border border-[var(--correction-border)] bg-[var(--correction-bg)] p-2.5 text-[13px] font-medium text-[var(--correction)]">
              Impact notice: {deleteImpactCount}{" "}
              {deleteImpactCount === 1 ? "announcement references" : "announcements reference"} this
              material and will display an unavailable-material notice instead of a broken link.
            </p>
          )}
        </div>
      </Modal>

      {/* Accessible Move to Module Modal */}
      <Modal
        open={Boolean(moveResourceTarget)}
        onClose={() => setMoveResourceTarget(null)}
        title="Move to module"
        subtitle={moveResourceTarget?.title}
        maxWidth="max-w-md"
      >
        <div className="space-y-2">
          <p className="text-[13px] text-[var(--muted)]">
            Choose a destination module. All student completion records and metadata are preserved.
          </p>
          <div className="max-h-[300px] space-y-1.5 overflow-y-auto pt-1">
            {courseModules.map((mod) => {
              const isCurrent = mod.id === moveResourceTarget?.moduleId;
              return (
                <button
                  key={mod.id}
                  type="button"
                  disabled={isCurrent}
                  onClick={() => {
                    if (!moveResourceTarget) return;
                    const res = moveResourceToModule(moveResourceTarget.id, mod.id);
                    setMoveResourceTarget(null);
                    if (!res.ok) {
                      showToast(res.error || "Unable to move material.", { type: "error" });
                      return;
                    }
                    setExpandedModuleIds((prev) => new Set(prev).add(mod.id));
                    showToast(`Moved to ${mod.title}.`, {
                      undoFn: () => restoreResourcesOrder(res.previousResources),
                    });
                  }}
                  className={cn(
                    "flex w-full items-center justify-between gap-3 rounded-[var(--radius-sm)] border px-3 py-2.5 text-left text-[13.5px] transition-colors",
                    isCurrent
                      ? "border-[var(--border)] bg-[var(--surface-muted)] text-[var(--muted)] cursor-not-allowed"
                      : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--accent)] hover:bg-[var(--soft-blue)]/60 cursor-pointer"
                  )}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded bg-[var(--surface-muted)] text-[11.5px] font-semibold tabular-nums">
                      {String(mod.number).padStart(2, "0")}
                    </span>
                    <span className="truncate font-medium">{mod.title}</span>
                  </span>
                  {isCurrent && (
                    <span className="shrink-0 text-[11.5px] font-medium text-[var(--muted)]">
                      Current
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </Modal>

      {/* Minimal Organization Toast with Undo */}
      {toast && (
        <div
          role={toast.type === "error" ? "alert" : "status"}
          aria-live="polite"
          className={cn(
            "fixed bottom-20 right-4 z-50 flex items-center gap-3 rounded-[var(--radius-md)] border px-4 py-2.5 text-[13.5px] font-medium shadow-lg lg:bottom-6 lg:right-6",
            toast.type === "error"
              ? "border-[var(--error)]/30 bg-[var(--error-bg)] text-[var(--error)]"
              : "border-[var(--border)] bg-[var(--primary)] text-[var(--on-primary)]"
          )}
        >
          {toast.type !== "error" && (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#5EEAD4]" aria-hidden="true" />
          )}
          <span>{toast.message}</span>
          {toast.undoFn && (
            <button
              type="button"
              onClick={() => {
                const undo = toast.undoFn;
                setToast(null);
                const r = undo();
                if (r && r.ok === false) {
                  showToast(r.error || "Unable to undo.", { type: "error" });
                }
              }}
              className="inline-flex items-center gap-1 rounded bg-white/15 px-2 py-0.5 text-[12.5px] font-semibold text-white hover:bg-white/25 cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>Undo</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="rounded p-0.5 opacity-80 hover:opacity-100 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Learning Path Management Modal */}
      {learningPathOpen && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs p-3 sm:p-6 md:p-8 flex justify-center items-start sm:items-center"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative w-full max-w-4xl my-auto">
            <LearningPathView onClose={() => setLearningPathOpen(false)} />
          </div>
        </div>
      )}
    </div>
  );
}
