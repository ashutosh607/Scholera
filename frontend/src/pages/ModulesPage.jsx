import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Edit3,
  Eye,
  EyeOff,
  FilePenLine,
  FolderPlus,
  Plus,
  Trash2,
  Upload,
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
import { CorrectionEditorModal } from "@/components/freshness/CorrectionEditorModal";
import { useCourseFlow } from "@/store/CourseFlowContext";
import { getFileBlob } from "@/services/fileStorage";
import { createSeededResourceBlob } from "@/utils/samplePdf";
import { formatShortDate } from "@/utils/format";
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

  // Search & filters
  const [searchQuery, setSearchQuery] = useState("");
  const [fileTypeFilter, setFileTypeFilter] = useState("all");
  const [moduleFilter, setModuleFilter] = useState("all");
  const [requiredOnly, setRequiredOnly] = useState(false);
  const [sortBy, setSortBy] = useState("order");

  // Expanded modules (Week 8 expanded by default so Freshness Layer & v2 are immediately visible)
  const [expandedModuleIds, setExpandedModuleIds] = useState(() => new Set(["mod-cs201-08"]));

  // Drawers & Modals
  const [passportResource, setPassportResource] = useState(null);
  const [prepDrawerOpen, setPrepDrawerOpen] = useState(false);
  const [moduleModalState, setModuleModalState] = useState({ open: false, mode: "create", module: null });
  const [uploadModalState, setUploadModalState] = useState({ open: false, defaultModuleId: "" });
  const [replaceResource, setReplaceResource] = useState(null);
  const [correctionResource, setCorrectionResource] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null); // { type: 'module'|'resource', item }

  // Course modules & resources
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

  // Active Prep Pack for student view
  const activePrepPack = useMemo(() => {
    if (!isStudent) return null;
    return state.prepPacks.find((p) => p.courseId === courseId) || null;
  }, [state.prepPacks, courseId, isStudent]);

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

  // Search & filter logic
  const isSearching = searchQuery.trim().length > 0;
  const activeTab =
    !isStudent && (moduleFilterPreset === "saved" || moduleFilterPreset === "recent")
      ? "byModule"
      : isStudent && moduleFilterPreset === "drafts"
      ? "byModule"
      : moduleFilterPreset;

  const filteredResources = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    let list = courseResources.filter((r) => {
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

      if (q) {
        const mod = moduleMap.get(r.moduleId);
        const modText = mod ? `week ${mod.number} ${mod.title}`.toLowerCase() : "";
        const linkedAnnText = state.announcements
          .filter((a) => a.status === "published" && a.linkedResourceIds?.includes(r.id))
          .map((a) => `${a.title} ${a.message}`)
          .join(" ")
          .toLowerCase();
        const haystack = [
          r.title,
          r.originalFilename,
          r.description,
          r.whyItMatters,
          ...(r.tags || []),
          modText,
          linkedAnnText,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });

    if (sortBy === "title") {
      list = [...list].sort((a, b) => a.title.localeCompare(b.title));
    } else if (sortBy === "updated") {
      list = [...list].sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
    } else {
      list = [...list].sort((a, b) => {
        const modA = moduleMap.get(a.moduleId)?.number ?? 999;
        const modB = moduleMap.get(b.moduleId)?.number ?? 999;
        if (modA !== modB) return modA - modB;
        return (a.order || 0) - (b.order || 0);
      });
    }

    return list;
  }, [
    courseResources,
    activeTab,
    state.bookmarkedResourceIds,
    state.accessRecords,
    state.announcements,
    fileTypeFilter,
    moduleFilter,
    requiredOnly,
    searchQuery,
    sortBy,
    moduleMap,
    getLinkedFactsForEntity,
  ]);

  // Grouped changelog items for Student rail & What's new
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
        title: `${fact?.label || "Course fact"} updated`,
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
  }, [state.factChanges, state.facts, state.factLinks, state.dismissedChangelogIds, courseResources, courseId]);

  const handleDownloadResource = async (resource, actionType = "downloadRequested") => {
    recordAccess(resource.id, actionType);
    if (resource.externalUrl) return;
    const blob = resource.hasLocalBlob
      ? (await getFileBlob(resource.id)) || createSeededResourceBlob(resource)
      : createSeededResourceBlob(resource);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = resource.originalFilename || `${resource.title}.pdf`;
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

  const clearAllFilters = () => {
    setSearchQuery("");
    setFileTypeFilter("all");
    setModuleFilter("all");
    setRequiredOnly(false);
    setSortBy("order");
  };

  const tabs = isStudent
    ? [
        { id: "byModule", label: "By module", count: courseModules.length },
        { id: "all", label: "All resources", count: courseResources.length },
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

  const hasActiveFilters =
    isSearching || fileTypeFilter !== "all" || moduleFilter !== "all" || requiredOnly;

  const showListInsteadOfAccordions =
    activeTab !== "byModule" || hasActiveFilters;

  return (
    <div className="space-y-5">
      {/* Course Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--muted)]">
            <span className="font-code font-semibold text-[var(--primary)]">
              {activeCourse?.code}
            </span>
            <span aria-hidden="true">/</span>
            <span>{isStudent ? "Course content" : "Publishing studio"}</span>
          </div>
          <h1 className="mt-1 font-editorial text-[28px] sm:text-[32px] font-semibold leading-tight text-[var(--ink)]">
            {activeCourse?.title}
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            {activeCourse?.instructor} · {activeCourse?.semester} · {courseModules.length}{" "}
            {courseModules.length === 1 ? "module" : "modules"} · {courseResources.length}{" "}
            {courseResources.length === 1 ? "material" : "materials"}
            {!isStudent ? ` · ${activeCourse?.enrolledCount || 200} students` : ""}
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

      {/* Search Bar (always above decorative/prep content) */}
      <SearchField
        value={searchQuery}
        onChange={setSearchQuery}
        placeholder={
          isStudent
            ? "Search readings, topics, labs, filenames (e.g., Lab 7, Lecture_17.pdf)..."
            : "Search modules, resources, drafts, or filenames..."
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
          {/* Student Prep Pack Hero (collapsed while actively searching) */}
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
              onOpen={() => setPrepDrawerOpen(true)}
            />
          )}

          {/* Tabs */}
          <Tabs
            tabs={tabs}
            activeTab={activeTab}
            onChange={(tabId) => setModuleFilterPreset(tabId)}
            ariaLabel="Resource views"
          />

          {/* Main Grid: Content + Optional Student Right Rail on xl screens */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_280px]">
            <div className="min-w-0 space-y-4">
              {/* Filter Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <label htmlFor="filter-type" className="sr-only">
                    Filter by file type
                  </label>
                  <select
                    id="filter-type"
                    value={fileTypeFilter}
                    onChange={(e) => setFileTypeFilter(e.target.value)}
                    className="h-9 rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-2.5 text-sm text-[var(--ink)]"
                  >
                    <option value="all">All file types</option>
                    <option value="pdf">PDF</option>
                    <option value="slides">Slides</option>
                    <option value="lab">Lab</option>
                    <option value="code">Code</option>
                    <option value="video">Video</option>
                    <option value="reference">Reference</option>
                  </select>

                  <label htmlFor="filter-mod" className="sr-only">
                    Filter by module
                  </label>
                  <select
                    id="filter-mod"
                    value={moduleFilter}
                    onChange={(e) => setModuleFilter(e.target.value)}
                    className="h-9 max-w-[200px] rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-2.5 text-sm text-[var(--ink)]"
                  >
                    <option value="all">All modules</option>
                    {courseModules.map((m) => (
                      <option key={m.id} value={m.id}>
                        {String(m.number).padStart(2, "0")} · {m.title}
                      </option>
                    ))}
                  </select>

                  <label className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-sm text-[var(--ink)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={requiredOnly}
                      onChange={(e) => setRequiredOnly(e.target.checked)}
                      className="h-4 w-4 accent-[var(--primary)]"
                    />
                    <span>Required only</span>
                  </label>

                  {hasActiveFilters && (
                    <Button variant="ghost" size="sm" onClick={clearAllFilters}>
                      Clear filters
                    </Button>
                  )}
                </div>

                {!showListInsteadOfAccordions ? (
                  <div className="flex items-center gap-2 text-xs">
                    <button
                      type="button"
                      onClick={expandAllModules}
                      className="font-medium text-[var(--primary)] hover:underline cursor-pointer"
                    >
                      Expand all
                    </button>
                    <span className="text-[var(--border-control)]" aria-hidden="true">
                      ·
                    </span>
                    <button
                      type="button"
                      onClick={collapseAllModules}
                      className="font-medium text-[var(--muted)] hover:text-[var(--ink)] hover:underline cursor-pointer"
                    >
                      Collapse all
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-[var(--muted)]">
                      {filteredResources.length}{" "}
                      {filteredResources.length === 1 ? "result" : "results"}
                    </span>
                    <select
                      aria-label="Sort resources"
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value)}
                      className="h-9 rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-2.5 text-sm text-[var(--ink)]"
                    >
                      <option value="order">Sort: Module order</option>
                      <option value="updated">Sort: Recently updated</option>
                      <option value="title">Sort: Title (A–Z)</option>
                    </select>
                  </div>
                )}
              </div>

              {/* Content Area: Flat Filtered List OR Compact Module Accordions */}
              {showListInsteadOfAccordions ? (
                filteredResources.length === 0 ? (
                  <EmptyState
                    title={
                      activeTab === "saved"
                        ? "No saved materials yet"
                        : activeTab === "drafts"
                        ? "No draft materials"
                        : "No matching resources found"
                    }
                    description={
                      activeTab === "saved"
                        ? "Bookmark readings or labs using the bookmark icon to keep them here for quick review."
                        : activeTab === "drafts"
                        ? "All course materials are currently published to students."
                        : "Try a different keyword (like 'Lab 7', 'rotations', or 'Lecture_17.pdf') or clear active filters."
                    }
                    action={
                      hasActiveFilters ? (
                        <Button variant="outline" onClick={clearAllFilters}>
                          Clear search &amp; filters
                        </Button>
                      ) : null
                    }
                  />
                ) : (
                  <div className="overflow-hidden rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)]">
                    {filteredResources.map((res) => {
                      const mod = moduleMap.get(res.moduleId);
                      return (
                        <ResourceRow
                          key={res.id}
                          resource={res}
                          moduleName={
                            mod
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
                          onReplaceFile={(r) => setReplaceResource(r)}
                          onTogglePublish={(r) =>
                            updateResource(r.id, {
                              status: r.status === "draft" ? "published" : "draft",
                            })
                          }
                          onToggleRequired={(r) =>
                            updateResource(r.id, { required: !r.required })
                          }
                          onDelete={(r) => setDeleteConfirm({ type: "resource", item: r })}
                        />
                      );
                    })}
                  </div>
                )
              ) : (
                <div className="space-y-2.5">
                  {courseModules.map((mod, idx) => {
                    const isExpanded = expandedModuleIds.has(mod.id);
                    const modResources = courseResources
                      .filter((r) => r.moduleId === mod.id)
                      .sort((a, b) => (a.order || 0) - (b.order || 0));
                    const modFacts = getLinkedFactsForEntity("module", mod.id);
                    const hasCorrectedFact = modFacts.some((f) => f.fact.revision > 1);

                    return (
                      <section
                        key={mod.id}
                        className="overflow-hidden rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)]"
                      >
                        {/* Module Header (no nested interactive buttons inside toggle button!) */}
                        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 hover:bg-[var(--canvas)]/60">
                          <button
                            type="button"
                            aria-expanded={isExpanded}
                            onClick={() => toggleModuleExpand(mod.id)}
                            className="flex min-w-0 flex-1 items-center gap-3 text-left cursor-pointer"
                          >
                            {isExpanded ? (
                              <ChevronDown
                                className="h-4 w-4 shrink-0 text-[var(--muted)]"
                                aria-hidden="true"
                              />
                            ) : (
                              <ChevronRight
                                className="h-4 w-4 shrink-0 text-[var(--muted)]"
                                aria-hidden="true"
                              />
                            )}
                            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--surface-muted)] font-code text-xs font-semibold text-[var(--ink)]">
                              {String(mod.number).padStart(2, "0")}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[16px] font-semibold text-[var(--ink)]">
                                  {mod.title}
                                </span>
                                {mod.status === "draft" && (
                                  <span className="rounded-[var(--radius-sm)] border border-[var(--border-control)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--muted)]">
                                    Draft
                                  </span>
                                )}
                                {hasCorrectedFact && (
                                  <span className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] border border-[var(--correction-border)] bg-[var(--correction-bg)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--correction)]">
                                    <FilePenLine className="h-3 w-3" aria-hidden="true" />
                                    <span>Deadline corrected</span>
                                  </span>
                                )}
                              </div>
                              <div className="text-xs text-[var(--muted)]">
                                {modResources.length}{" "}
                                {modResources.length === 1 ? "material" : "materials"}
                              </div>
                            </div>
                          </button>

                          {!isStudent && (
                            <div className="flex flex-wrap items-center gap-1">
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

                        {/* Expanded Module Body */}
                        {isExpanded && (
                          <div className="border-t border-[var(--border)]">
                            {mod.objective && (
                              <div className="border-b border-[var(--border)] bg-[var(--canvas)]/70 px-4 py-2.5 text-xs text-[var(--muted)]">
                                <span className="font-semibold text-[var(--teal)]">
                                  Start here:
                                </span>{" "}
                                {mod.objective}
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
                              <div>
                                {modResources.map((res) => (
                                  <ResourceRow
                                    key={res.id}
                                    resource={res}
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
                                    onReplaceFile={(r) => setReplaceResource(r)}
                                    onTogglePublish={(r) =>
                                      updateResource(r.id, {
                                        status: r.status === "draft" ? "published" : "draft",
                                      })
                                    }
                                    onToggleRequired={(r) =>
                                      updateResource(r.id, { required: !r.required })
                                    }
                                    onDelete={(r) =>
                                      setDeleteConfirm({ type: "resource", item: r })
                                    }
                                  />
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </section>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Optional Student Right Rail (1200px+ xl, collapses below on medium) */}
            {isStudent && !isSearching && (
              <aside aria-label="Course progress and recent changes" className="space-y-4">
                {activePrepPack && (
                  <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-4">
                    <h2 className="text-sm font-semibold text-[var(--ink)]">Your preparation</h2>
                    {(() => {
                      const reqIds = activePrepPack.requiredResourceIds || [];
                      const doneCount = reqIds.filter((id) =>
                        state.completedResourceIds.includes(id)
                      ).length;
                      const pct = reqIds.length > 0 ? Math.round((doneCount / reqIds.length) * 100) : 0;
                      return (
                        <div className="mt-2">
                          <div className="flex items-center justify-between text-xs text-[var(--muted)]">
                            <span>{activePrepPack.title}</span>
                            <span className="font-semibold text-[var(--teal)]">
                              {doneCount} of {reqIds.length}
                            </span>
                          </div>
                          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
                            <div
                              className="h-full bg-[var(--teal)] transition-all duration-200"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                )}

                <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-[var(--ink)]">
                      Since your last visit
                    </h2>
                    <button
                      type="button"
                      onClick={() => setModuleFilterPreset("whatsNew")}
                      className="text-xs font-medium text-[var(--primary)] hover:underline cursor-pointer"
                    >
                      View all
                    </button>
                  </div>

                  {changelogItems.length === 0 ? (
                    <p className="mt-2 text-xs text-[var(--muted)]">
                      You are caught up on recent updates.
                    </p>
                  ) : (
                    <ul className="mt-3 space-y-2.5">
                      {changelogItems.slice(0, 4).map((item) => (
                        <li
                          key={item.id}
                          className={cn(
                            "rounded-[var(--radius-sm)] border p-2.5 text-xs",
                            item.kind === "correction"
                              ? "border-[var(--correction-border)] bg-[var(--correction-bg)]"
                              : "border-[var(--border)] bg-[var(--canvas)]/60"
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
                              className="text-left font-semibold text-[var(--ink)] hover:text-[var(--primary)] hover:underline cursor-pointer"
                            >
                              {item.title}
                            </button>
                            <button
                              type="button"
                              onClick={() => dismissChangelogItem(item.id)}
                              aria-label={`Dismiss ${item.title} from changelog`}
                              className="text-[11px] text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
                            >
                              Dismiss
                            </button>
                          </div>
                          <p className="mt-0.5 text-[var(--muted)]">{item.detail}</p>
                        </li>
                      ))}
                    </ul>
                  )}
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
        prepPack={activePrepPack}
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
        <p className="text-sm text-[var(--ink)]">
          {deleteConfirm?.type === "module"
            ? "Deleting this module will permanently remove all resources inside it. Existing announcements referencing these resources will show them as unavailable."
            : "Deleting this resource will remove it from Modules, Search, and any linked Prep Packs or announcements."}
        </p>
      </Modal>
    </div>
  );
}
