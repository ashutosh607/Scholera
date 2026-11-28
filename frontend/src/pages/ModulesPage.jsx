import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Edit3,
  Eye,
  EyeOff,
  FolderPlus,
  Megaphone,
  Plus,
  SlidersHorizontal,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { SearchField } from "@/components/common/SearchField";
import { Tabs } from "@/components/common/Tabs";
import { EmptyState } from "@/components/common/EmptyState";
import { Modal } from "@/components/common/Modal";
import { Button } from "@/components/ui/button";
import { ResourceRow } from "@/components/resources/ResourceRow";
import { ResourcePassport } from "@/components/resources/ResourcePassport";
import { PrepPackPanel } from "@/components/modules/PrepPackPanel";
import { PrepPackDrawer } from "@/components/modules/PrepPackDrawer";
import { ModuleFormModal } from "@/components/modules/ModuleFormModal";
import { UploadWorkspaceModal } from "@/components/modules/UploadWorkspaceModal";
import { ReplaceFileModal } from "@/components/modules/ReplaceFileModal";
import { ResourceEditModal } from "@/components/modules/ResourceEditModal";
import { CorrectionEditorModal } from "@/components/freshness/CorrectionEditorModal";
import { useCourseFlow } from "@/store/useCourseFlow";
import { getFileBlob } from "@/services/fileStorage";
import { createSeededResourceBlob } from "@/utils/samplePdf";
import { formatShortDate, formatTimestamp, getFileTypeLabel } from "@/utils/format";
import { groupResourcesByType, searchCourseResources } from "@/utils/search";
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
    createModule,
    updateModule,
    reorderModule,
    deleteModule,
    updateResource,
    replaceResourceFile,
    deleteResource,
    dismissChangelogItem,
  } = useCourseFlow();

  const navigate = useNavigate();
  const isStudent = state.role === "student";
  const courseId = activeCourse?.id;

  const [searchQuery, setSearchQuery] = useState("");
  const [fileTypeFilter, setFileTypeFilter] = useState("all");
  const [moduleFilter, setModuleFilter] = useState("all");
  const [requiredOnly, setRequiredOnly] = useState(false);
  const [sortBy, setSortBy] = useState("order");
  const [groupSearchByType, setGroupSearchByType] = useState(true);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const filterPopoverRef = useRef(null);

  const [expandedModuleIds, setExpandedModuleIds] = useState(
    () => new Set(["mod-cs201-08"])
  );
  const moduleRefs = useRef({});

  const [passportResource, setPassportResource] = useState(null);
  const [prepDrawerOpen, setPrepDrawerOpen] = useState(false);
  const [selectedPrepPackId, setSelectedPrepPackId] = useState(null);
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
  const [replaceResource, setReplaceResource] = useState(null);
  const [correctionResource, setCorrectionResource] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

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

  const moduleMap = useMemo(() => {
    const map = new Map();
    courseModules.forEach((m) => map.set(m.id, m));
    return map;
  }, [courseModules]);

  const activePrepPack = useMemo(() => {
    if (!isStudent) return null;
    return state.prepPacks.find((p) => p.courseId === courseId) || null;
  }, [state.prepPacks, courseId, isStudent]);

  const drawerPrepPack = useMemo(() => {
    if (selectedPrepPackId) {
      return state.prepPacks.find((p) => p.id === selectedPrepPackId) || activePrepPack;
    }
    return activePrepPack;
  }, [state.prepPacks, selectedPrepPackId, activePrepPack]);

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
        const ts = new Date(acc.accessedAt).getTime();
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
        title: res ? `${res.title.split("—")[0].trim()} · Deadline corrected` : `${fact?.label || "Course fact"} corrected`,
        detail: `${formatShortDate(chg.oldValue)} → ${formatShortDate(chg.newValue)}`,
        date: chg.publishedAt,
        resource: res || null,
      });
    });

    const updatedRes = courseResources.filter((r) => r.version > 1 && r.status === "published");
    updatedRes.forEach((r) => {
      items.push({
        id: `ver-item-${r.id}-v${r.version}`,
        kind: "version",
        title: `${r.title} (v${r.version})`,
        detail: r.versionNote || "Corrected reading uploaded",
        date: r.updatedAt,
        resource: r,
      });
    });

    const newRes = courseResources.filter((r) => r.isNew && r.status === "published");
    if (newRes.length > 0) {
      items.push({
        id: "new-materials-group",
        kind: "new",
        title: `${newRes.length} new ${newRes.length === 1 ? "material" : "materials"}`,
        detail: newRes
          .slice(0, 2)
          .map((r) => r.title)
          .join(", "),
        date: newRes[0].updatedAt,
        resource: newRes[0],
      });
    }

    return items.filter((item) => !state.dismissedChangelogIds.includes(item.id));
  }, [
    state.factChanges,
    state.facts,
    state.factLinks,
    state.dismissedChangelogIds,
    courseResources,
    courseId,
  ]);

  const activeFilterCount =
    (fileTypeFilter !== "all" ? 1 : 0) +
    (moduleFilter !== "all" ? 1 : 0) +
    (requiredOnly ? 1 : 0) +
    (sortBy !== "order" ? 1 : 0);

  const handleDownloadResource = async (resource, actionType = "downloadRequested") => {
    recordAccess(resource.id, actionType);
    if (resource.externalUrl) return;
    const blob = resource.hasLocalBlob
      ? (await getFileBlob(resource.id)) || createSeededResourceBlob(resource)
      : createSeededResourceBlob(resource);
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
  };

  const toggleModuleExpand = (id) => {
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

  const jumpToCurrentWeek = () => {
    const week14 =
      courseModules.find((m) => m.number === 14) || courseModules[courseModules.length - 1];
    if (!week14) return;
    setExpandedModuleIds((prev) => new Set(prev).add(week14.id));
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    setTimeout(() => {
      moduleRefs.current[week14.id]?.scrollIntoView({
        behavior: prefersReduced ? "auto" : "smooth",
        block: "start",
      });
    }, 40);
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

  const renderResourceItem = (res, showModuleContext = false) => {
    const mod = moduleMap.get(res.moduleId);
    return (
      <ResourceRow
        key={res.id}
        resource={res}
        moduleName={
          showModuleContext && mod
            ? `Week ${String(mod.number).padStart(2, "0")} · ${mod.title}`
            : ""
        }
        role={state.role}
        linkedFacts={getLinkedFactsForEntity("resource", res.id)}
        isBookmarked={state.bookmarkedResourceIds.includes(res.id)}
        isCompleted={state.completedResourceIds.includes(res.id)}
        onOpen={(r) => {
          if (isStudent) recordAccess(r.id, "open");
          setPassportResource(r);
        }}
        onDownload={handleDownloadResource}
        onToggleBookmark={toggleBookmark}
        onCorrectFact={(r) => setCorrectionResource(r)}
        onEditResource={(r) => setEditResource(r)}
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
    <div className="space-y-5">
      {/* Compact Course Breadcrumb + Title Header */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--muted)]">
            <span>My courses</span>
            <span aria-hidden="true">/</span>
            <span className="font-medium text-[var(--ink)]">{activeCourse?.code}</span>
            <span aria-hidden="true">/</span>
            <span>{isStudent ? "Modules" : "Publishing studio"}</span>
          </div>

          <span className="inline-flex items-center rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 py-1 text-xs font-medium text-[var(--muted)]">
            Week 14 of 15
          </span>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-[28px] sm:text-[32px] font-semibold leading-tight tracking-[-0.02em] text-[var(--ink)]">
              {activeCourse?.title}
            </h1>
            <p className="mt-1 text-sm text-[var(--muted)] tabular-nums">
              {activeCourse?.instructor} · {semesterShort} · {courseModules.length}{" "}
              {courseModules.length === 1 ? "module" : "modules"} · {courseResources.length}{" "}
              {courseResources.length === 1 ? "material" : "materials"}
              {!isStudent ? ` · ${activeCourse?.enrolledCount || 200} demo students` : ""}
            </p>
          </div>

          {!isStudent && (
            <div className="flex flex-wrap items-center gap-2.5">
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
      <SearchField
        value={searchQuery}
        onChange={setSearchQuery}
        placeholder={
          isStudent
            ? "Find a reading, topic or lab..."
            : "Search modules, resources, drafts or filenames..."
        }
      />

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
              totalRequired={activePrepPack.requiredResourceIds?.length || 0}
              completedCount={
                (activePrepPack.requiredResourceIds || []).filter((id) =>
                  state.completedResourceIds.includes(id)
                ).length
              }
              onOpen={() => {
                setSelectedPrepPackId(null);
                setPrepDrawerOpen(true);
              }}
            />
          )}

          {/* Tabs */}
          <Tabs
            tabs={tabs}
            activeTab={activeTab}
            onChange={(tabId) => setModuleFilterPreset(tabId)}
            ariaLabel="Resource views"
          />

          {/* Main Grid: Content + Contextual Right Rail on xl (hidden while searching) */}
          <div
            className={cn(
              "grid grid-cols-1 gap-6",
              isStudent && !isSearching && "xl:grid-cols-[minmax(0,1fr)_276px]"
            )}
          >
            <div className="min-w-0 space-y-3">
              {/* Unified Section Toolbar & Accessible Filters Popover */}
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-2">
                  <h2 className="text-[16px] font-semibold text-[var(--ink)]">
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
                    <span className="text-xs font-medium text-[var(--muted)] tabular-nums">
                      · {filteredResources.length}{" "}
                      {filteredResources.length === 1 ? "result" : "results"}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {!showListInsteadOfAccordions && (
                    <>
                      {courseModules.some((m) => m.number === 14) && (
                        <button
                          type="button"
                          onClick={jumpToCurrentWeek}
                          className="text-xs font-semibold text-[var(--primary)] hover:underline cursor-pointer"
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
                        className="text-xs font-medium text-[var(--muted)] hover:text-[var(--ink)] hover:underline cursor-pointer"
                      >
                        {expandedModuleIds.size === courseModules.length
                          ? "Collapse all"
                          : "Expand all"}
                      </button>
                    </>
                  )}

                  {isSearching && (
                    <label className="inline-flex items-center gap-1.5 text-xs text-[var(--ink)] cursor-pointer">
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
                        className="fixed inset-x-3 top-24 z-40 sm:absolute sm:inset-auto sm:right-0 sm:top-full sm:mt-1.5 sm:w-[320px] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3"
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
                              className="text-xs font-medium text-[var(--primary)] hover:underline cursor-pointer"
                            >
                              Reset filters
                            </button>
                          )}
                        </div>

                        <div>
                          <label
                            htmlFor="filter-type"
                            className="block text-xs font-medium text-[var(--ink)]"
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
                            className="block text-xs font-medium text-[var(--ink)]"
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
                            className="block text-xs font-medium text-[var(--ink)]"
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
                <div className="flex flex-wrap items-center gap-2 text-xs">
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
                    className="font-medium text-[var(--primary)] hover:underline cursor-pointer"
                  >
                    Reset filters
                  </button>
                </div>
              )}

              {/* Search / Filtered Results OR Unified Compact Module List */}
              {showListInsteadOfAccordions ? (
                <div className="space-y-4">
                  {filteredResources.length === 0 ? (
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
                          <h3 className="text-xs font-semibold text-[var(--muted)] tabular-nums">
                            {group.label} ({group.items.length})
                          </h3>
                          <div className="overflow-hidden rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)]">
                            {group.items.map((res) => renderResourceItem(res, true))}
                          </div>
                        </section>
                      ))}
                    </div>
                  ) : (
                    <div className="overflow-hidden rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)]">
                      {filteredResources.map((res) => renderResourceItem(res, true))}
                    </div>
                  )}

                  {isSearching && matchingAnnouncements.length > 0 && (
                    <section className="space-y-2 pt-2">
                      <h3 className="text-xs font-semibold text-[var(--muted)] tabular-nums">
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
                              <p className="mt-0.5 text-xs text-[var(--muted)] line-clamp-2">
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
                <div className="overflow-hidden rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] divide-y divide-[var(--border)]">
                  {courseModules.map((mod, idx) => {
                    const isExpanded = expandedModuleIds.has(mod.id);
                    const modResources = courseResources
                      .filter((r) => r.moduleId === mod.id)
                      .sort((a, b) => (a.order || 0) - (b.order || 0));
                    const modFacts = getLinkedFactsForEntity("module", mod.id);
                    const correctionCount = modFacts.filter((f) => f.fact.revision > 1).length;

                    return (
                      <section
                        key={mod.id}
                        ref={(el) => {
                          moduleRefs.current[mod.id] = el;
                        }}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 transition-colors duration-120 hover:bg-[var(--surface-muted)]/60">
                          <button
                            type="button"
                            aria-expanded={isExpanded}
                            onClick={() => toggleModuleExpand(mod.id)}
                            className="flex min-w-0 flex-1 items-center gap-3 text-left cursor-pointer min-h-[44px]"
                          >
                            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px] border border-[var(--border)] bg-[var(--surface-muted)] text-xs font-semibold tabular-nums text-[var(--primary)]">
                              {String(mod.number).padStart(2, "0")}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                                <span className="text-[15px] font-semibold text-[var(--ink)]">
                                  {mod.title}
                                </span>
                                {mod.status === "draft" && (
                                  <span className="rounded-[var(--radius-sm)] border border-[var(--border-control)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--muted)]">
                                    Draft
                                  </span>
                                )}
                              </div>
                              <div className="text-xs text-[var(--muted)] tabular-nums">
                                {modResources.length}{" "}
                                {modResources.length === 1 ? "material" : "materials"}
                              </div>
                            </div>

                            {/* Contextual Right Status + Chevron */}
                            <div className="flex shrink-0 items-center gap-3">
                              {correctionCount > 0 && (
                                <span className="text-xs font-medium text-[var(--correction)] tabular-nums">
                                  {correctionCount}{" "}
                                  {correctionCount === 1 ? "correction" : "corrections"}
                                </span>
                              )}
                              {mod.number === 14 && (
                                <span className="text-xs font-semibold text-[var(--primary)]">
                                  Current week
                                </span>
                              )}
                              {isExpanded ? (
                                <ChevronDown
                                  className="h-4 w-4 text-[var(--muted)]"
                                  aria-hidden="true"
                                />
                              ) : (
                                <ChevronRight
                                  className="h-4 w-4 text-[var(--muted)]"
                                  aria-hidden="true"
                                />
                              )}
                            </div>
                          </button>

                          {!isStudent && (
                            <div className="flex flex-wrap items-center gap-1 pl-2">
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
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                disabled={idx === 0}
                                onClick={() => reorderModule(mod.id, "up")}
                                aria-label={`Move ${mod.title} up`}
                                title="Move module up"
                              >
                                <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                disabled={idx === courseModules.length - 1}
                                onClick={() => reorderModule(mod.id, "down")}
                                aria-label={`Move ${mod.title} down`}
                                title="Move module down"
                              >
                                <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                onClick={() =>
                                  setModuleModalState({ open: true, mode: "edit", module: mod })
                                }
                                aria-label={`Edit ${mod.title}`}
                                title="Edit module"
                              >
                                <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon-sm"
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
                              >
                                {mod.status === "draft" ? (
                                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                ) : (
                                  <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                                )}
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                onClick={() => setDeleteConfirm({ type: "module", item: mod })}
                                aria-label={`Delete ${mod.title}`}
                                className="text-[var(--error)] hover:bg-[var(--error-bg)]"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </Button>
                            </div>
                          )}
                        </div>

                        {isExpanded && (() => {
                          const modulePrepPack = state.prepPacks.find(
                            (p) => p.courseId === courseId && p.moduleId === mod.id
                          );
                          return (
                          <div className="border-t border-[var(--border)] bg-[var(--canvas)]">
                            {(mod.objective || modulePrepPack) && (
                              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface-muted)] px-4 py-2.5 text-xs text-[var(--muted)]">
                                {mod.objective ? (
                                  <div>
                                    <span className="font-semibold text-[var(--primary)]">
                                      Start here:
                                    </span>{" "}
                                    {mod.objective}
                                  </div>
                                ) : (
                                  <span />
                                )}
                                {modulePrepPack && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedPrepPackId(modulePrepPack.id);
                                      setPrepDrawerOpen(true);
                                    }}
                                    className="inline-flex items-center gap-1 font-semibold text-[var(--primary)] hover:underline cursor-pointer"
                                  >
                                    <span>Prep Pack: {modulePrepPack.title}</span>
                                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                                  </button>
                                )}
                              </div>
                            )}

                            {modResources.length === 0 ? (
                              <div className="p-5 text-center text-sm text-[var(--muted)]">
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
                            ) : (
                              <div>{modResources.map((res) => renderResourceItem(res, false))}</div>
                            )}
                          </div>
                          );
                        })()}
                      </section>
                    );
                  })}

                  <div className="bg-[var(--surface-muted)]/60 px-4 py-2.5 text-xs text-[var(--muted)] tabular-nums">
                    {courseModules.length} {courseModules.length === 1 ? "module" : "modules"}{" "}
                    available · Expand any week to view materials
                  </div>
                </div>
              )}
            </div>

            {/* Contextual Student Right Rail (xl screens; collapses below on narrower screens; hidden during search) */}
            {isStudent && !isSearching && (
              <aside aria-label="Course progress and recent changes" className="space-y-4">
                {activePrepPack && (
                  <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-4">
                    <h3 className="text-sm font-semibold text-[var(--ink)]">Your preparation</h3>
                    {(() => {
                      const reqIds = activePrepPack.requiredResourceIds || [];
                      const doneCount = reqIds.filter((id) =>
                        state.completedResourceIds.includes(id)
                      ).length;
                      const pct =
                        reqIds.length > 0 ? Math.round((doneCount / reqIds.length) * 100) : 0;
                      return (
                        <div className="mt-2">
                          <div className="flex items-baseline gap-2">
                            <span className="text-[22px] font-semibold tracking-tight text-[var(--ink)] tabular-nums">
                              {doneCount} of {reqIds.length}
                            </span>
                            <span className="text-xs text-[var(--muted)]">readings complete</span>
                          </div>
                          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
                            <div
                              className="h-full bg-[var(--primary)] transition-all duration-200"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedPrepPackId(null);
                              setPrepDrawerOpen(true);
                            }}
                            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[var(--primary)] hover:underline cursor-pointer"
                          >
                            <span>Open checklist</span>
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      );
                    })()}
                  </div>
                )}

                <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-4">
                  <h3 className="text-sm font-semibold text-[var(--ink)]">Recent changes</h3>

                  {changelogItems.length === 0 ? (
                    <p className="mt-2 text-xs text-[var(--muted)]">
                      You are caught up on recent updates.
                    </p>
                  ) : (
                    <ul className="mt-3 space-y-3">
                      {changelogItems.slice(0, 3).map((item) => (
                        <li
                          key={item.id}
                          className={cn(
                            "text-xs",
                            item.kind === "correction" &&
                              "rounded-[var(--radius-sm)] border border-[var(--correction-border)] bg-[var(--correction-bg)] p-2.5"
                          )}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                if (item.resource) {
                                  recordAccess(item.resource.id, "open");
                                  setPassportResource(item.resource);
                                }
                              }}
                              className={cn(
                                "text-left font-semibold hover:underline cursor-pointer",
                                item.kind === "correction"
                                  ? "text-[var(--correction)]"
                                  : "text-[var(--ink)] hover:text-[var(--primary)]"
                              )}
                            >
                              {item.title}
                            </button>
                            <button
                              type="button"
                              onClick={() => dismissChangelogItem(item.id)}
                              aria-label={`Dismiss ${item.title} from changelog`}
                              className="shrink-0 text-[11px] text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
                            >
                              Dismiss
                            </button>
                          </div>
                          <p className="mt-0.5 text-[var(--muted)] tabular-nums">
                            {item.detail}
                            {item.date ? ` · ${formatTimestamp(item.date)}` : ""}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}

                  <button
                    type="button"
                    onClick={() => setModuleFilterPreset("whatsNew")}
                    className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[var(--primary)] hover:underline cursor-pointer"
                  >
                    <span>View all changes</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </aside>
            )}
          </div>
        </>
      )}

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
      />

      {/* Prep Pack Drawer */}
      <PrepPackDrawer
        open={prepDrawerOpen}
        onClose={() => setPrepDrawerOpen(false)}
        prepPack={drawerPrepPack}
        onOpenResource={(r) => {
          recordAccess(r.id, "open");
          setPassportResource(r);
        }}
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
      />

      {/* Professor Edit / Move Resource Modal */}
      <ResourceEditModal
        open={Boolean(editResource)}
        onClose={() => setEditResource(null)}
        resource={editResource}
        modules={courseModules}
        onSave={updateResource}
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
            <p className="rounded-[var(--radius-sm)] border border-[var(--correction-border)] bg-[var(--correction-bg)] p-2.5 text-xs font-medium text-[var(--correction)]">
              Impact notice: {deleteImpactCount}{" "}
              {deleteImpactCount === 1 ? "announcement references" : "announcements reference"} this
              material and will display an unavailable-material notice instead of a broken link.
            </p>
          )}
        </div>
      </Modal>
    </div>
  );
}
