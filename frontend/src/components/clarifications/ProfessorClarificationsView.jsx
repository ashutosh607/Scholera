import { AnimatedNumber } from "@/components/motion/MotionSystem";
import { useMemo, useRef, useState } from "react";
import { useListMotion, usePanelMotion } from "@/components/motion/hooks";
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  CalendarDays,
  ExternalLink,
  Eye,
  History,
  RefreshCw,
} from "lucide-react";
import { EmptyState } from "@/components/common/EmptyState";
import { SearchField } from "@/components/common/SearchField";
import { Tabs } from "@/components/common/Tabs";
import { ClarificationWorkspaceTab } from "@/components/progress/ClarificationWorkspaceTab";
import { Button } from "@/components/ui/button";
import { useCourseFlow } from "@/store/useCourseFlow";
import { formatDateTime } from "@/utils/format";
import {
  DIFFICULTY_CATEGORIES,
  getClarificationNavCounts,
  getClarificationThreads,
  groupDifficultyReports,
} from "@/utils/learningRepair";
import { ClarificationStatusBadge } from "./ClarificationStatusBadge";

export function ProfessorClarificationsView({
  course,
  onOpenResource,
  onCorrectFactForThread,
  onReplaceFileForThread,
}) {
  const {
    state,
    setClarificationThreadStatus,
    publishThreadResponse,
    saveClarificationDraft,
    clearClarificationDraft,
  } = useCourseFlow();

  const courseId = course.id;
  const [activeTab, setActiveTab] = useState("inbox");
  const [statusFilter, setStatusFilter] = useState("all");
  const [moduleFilter, setModuleFilter] = useState("all");
  const [resourceFilter, setResourceFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [sortBy, setSortBy] = useState("oldest_unanswered");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedThreadId, setSelectedThreadId] = useState("");

  // Composer state
  const [composerContent, setComposerContent] = useState("");
  const [sectionRef, setSectionRef] = useState("");
  const [reviewInstructions, setReviewInstructions] = useState("");
  const [linkedResourceIds, setLinkedResourceIds] = useState([]);
  const [linkedPrepPackId, setLinkedPrepPackId] = useState("");
  const [willAddressInClass, setWillAddressInClass] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [composerError, setComposerError] = useState("");
  const [composerStatus, setComposerStatus] = useState("");

  const allThreads = useMemo(
    () => getClarificationThreads(state, courseId, { role: "professor" }),
    [state, courseId]
  );

  const counts = useMemo(
    () => getClarificationNavCounts(state, courseId),
    [state, courseId]
  );

  const issueGroups = useMemo(
    () => groupDifficultyReports(state, courseId, { includeResolved: true }),
    [state, courseId]
  );

  const reportCountByResource = useMemo(() => {
    const map = new Map();
    for (const t of allThreads) {
      if (t.resourceId) {
        map.set(t.resourceId, (map.get(t.resourceId) || 0) + 1);
      }
    }
    return map;
  }, [allThreads]);

  const publishedModules = useMemo(
    () =>
      (state.modules || [])
        .filter((m) => m.courseId === courseId && m.status === "published")
        .sort((a, b) => a.number - b.number),
    [state.modules, courseId]
  );

  const publishedResources = useMemo(
    () =>
      (state.resources || []).filter(
        (r) => r.courseId === courseId && r.status === "published"
      ),
    [state.resources, courseId]
  );

  const resourcesById = useMemo(
    () => new Map(publishedResources.map((r) => [r.id, r])),
    [publishedResources]
  );

  const coursePrepPacks = useMemo(
    () => (state.prepPacks || []).filter((p) => p.courseId === courseId),
    [state.prepPacks, courseId]
  );

  const filteredThreads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = allThreads.filter((t) => {
      if (statusFilter !== "all" && t.status !== statusFilter) return false;
      if (moduleFilter !== "all" && t.module?.id !== moduleFilter) return false;
      if (resourceFilter !== "all" && t.resourceId !== resourceFilter) return false;
      if (categoryFilter !== "all" && t.category !== categoryFilter) return false;

      if (!q) return true;
      return (
        (t.title || "").toLowerCase().includes(q) ||
        (t.note || "").toLowerCase().includes(q) ||
        (t.studentDisplayName || "").toLowerCase().includes(q) ||
        (t.studentDisplayId || "").toLowerCase().includes(q) ||
        (t.resource?.title || "").toLowerCase().includes(q) ||
        (t.module?.title || "").toLowerCase().includes(q)
      );
    });

    const isPending = (s) => s === "awaiting_response" || s === "followup_needed" || s === "under_review";

    return [...list].sort((a, b) => {
      if (sortBy === "oldest_unanswered") {
        const ap = isPending(a.status);
        const bp = isPending(b.status);
        if (ap !== bp) return ap ? -1 : 1;
        return new Date(a.createdAt) - new Date(b.createdAt);
      }
      if (sortBy === "most_reported") {
        const ac = a.resourceId ? reportCountByResource.get(a.resourceId) || 0 : 0;
        const bc = b.resourceId ? reportCountByResource.get(b.resourceId) || 0 : 0;
        if (bc !== ac) return bc - ac;
      }
      return new Date(b.latestActivityAt) - new Date(a.latestActivityAt);
    });
  }, [
    allThreads,
    statusFilter,
    moduleFilter,
    resourceFilter,
    categoryFilter,
    searchQuery,
    sortBy,
    reportCountByResource,
  ]);

  const selectedThread = useMemo(
    () => filteredThreads.find((t) => t.id === selectedThreadId) || null,
    [filteredThreads, selectedThreadId]
  );
  const threadListRef = useRef(null);
  useListMotion(threadListRef, `${activeTab}:${filteredThreads.map(thread => thread.id).join(":")}`);
  const detailRef = usePanelMotion(`${activeTab}:${selectedThread?.id || ""}`);


  const loadComposerFromDraft = (thread) => {
    const draft = state.clarificationDrafts?.[thread.id];
    setComposerContent(draft?.content || "");
    setSectionRef(draft?.sectionReference || thread.location || "");
    setReviewInstructions(draft?.reviewInstructions || "");
    setLinkedResourceIds(draft?.linkedResourceIds || []);
    setLinkedPrepPackId(draft?.linkedPrepPackId || "");
    setWillAddressInClass(Boolean(draft?.willAddressInClass ?? thread.willAddressInClass));
    setPreviewOpen(false);
    setComposerError("");
    setComposerStatus("");
  };

  const handleSelectThread = (thread) => {
    setSelectedThreadId(thread.id);
    loadComposerFromDraft(thread);
  };

  const handleSaveDraft = () => {
    if (!selectedThread) return;
    saveClarificationDraft(selectedThread.id, {
      content: composerContent,
      sectionReference: sectionRef,
      reviewInstructions,
      linkedResourceIds,
      linkedPrepPackId,
      willAddressInClass,
    });
    setComposerStatus("Response draft saved locally.");
    setComposerError("");
  };

  const handlePublishResponse = (e) => {
    e.preventDefault();
    if (!selectedThread) return;
    setComposerError("");
    setComposerStatus("");
    try {
      const res = publishThreadResponse({
        threadId: selectedThread.id,
        content: composerContent,
        linkedResourceIds,
        linkedPrepPackId,
        reviewInstructions,
        sectionReference: sectionRef,
        willAddressInClass,
      });
      if (!res.ok) {
        setComposerError(res.error || "Unable to publish response. Your draft is preserved.");
        return;
      }
      setComposerContent("");
      setReviewInstructions("");
      setLinkedResourceIds([]);
      setLinkedPrepPackId("");
      setPreviewOpen(false);
      setComposerStatus(
        "Response published. The student will see it in their Clarifications inbox (not automatically marked resolved)."
      );
    } catch (err) {
      setComposerError(err.message || "Failed to publish response. Your draft is preserved.");
    }
  };

  const handleCancelComposer = () => {
    if (selectedThread) clearClarificationDraft(selectedThread.id);
    setComposerContent("");
    setReviewInstructions("");
    setLinkedResourceIds([]);
    setLinkedPrepPackId("");
    setPreviewOpen(false);
    setComposerError("");
    setComposerStatus("");
  };

  const toggleLinkedResource = (resId) => {
    setLinkedResourceIds((prev) =>
      prev.includes(resId) ? prev.filter((id) => id !== resId) : [...prev, resId]
    );
  };

  const mainTabs = [
    { id: "inbox", label: "Question inbox", count: allThreads.length },
    {
      id: "groups",
      label: "Related & shared clarifications",
      count: issueGroups.filter((g) => g.status === "open").length,
    },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[30px] sm:text-[32px] font-semibold leading-tight tracking-[-0.02em] text-[var(--ink)]">
          Clarifications
        </h1>
        <p className="mt-1 text-[14.5px] text-[var(--body)]">
          Review student questions, respond individually or publish shared course explanations, and connect updates to Freshness Layer or Revision Delta.
        </p>
      </div>

      {/* Compact softly coloured status summaries */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div data-motion-summary="" className="inline-flex items-center gap-2.5 rounded-[var(--radius-md)] border border-[var(--correction-border)] bg-[var(--correction-bg)] px-3.5 py-2">
          <span className="text-[12.5px] font-medium text-[var(--correction)]">Awaiting response</span>
          <span className="text-[16px] font-bold text-[var(--correction)] tabular-nums">
            <AnimatedNumber value={counts.professorSummary.awaiting} />
          </span>
        </div>
        <div data-motion-summary="" className="inline-flex items-center gap-2.5 rounded-[var(--radius-md)] border border-[var(--correction-border)] bg-[var(--correction-bg)] px-3.5 py-2">
          <span className="text-[12.5px] font-medium text-[var(--correction)]">Follow-up needed</span>
          <span className="text-[16px] font-bold text-[var(--correction)] tabular-nums">
            <AnimatedNumber value={counts.professorSummary.followupNeeded} />
          </span>
        </div>
        <div data-motion-summary="" className="inline-flex items-center gap-2.5 rounded-[var(--radius-md)] border border-[var(--powder)] bg-[var(--soft-blue)] px-3.5 py-2">
          <span className="text-[12.5px] font-medium text-[var(--accent)]">Answered</span>
          <span className="text-[16px] font-bold text-[var(--accent)] tabular-nums">
            <AnimatedNumber value={counts.professorSummary.answered} />
          </span>
        </div>
        <div data-motion-summary="" className="inline-flex items-center gap-2.5 rounded-[var(--radius-md)] border border-[var(--success)]/25 bg-[var(--success-bg)] px-3.5 py-2">
          <span className="text-[12.5px] font-medium text-[var(--success)]">Student resolved</span>
          <span className="text-[16px] font-bold text-[var(--success)] tabular-nums">
            <AnimatedNumber value={counts.professorSummary.resolved} />
          </span>
        </div>
      </div>

      <p className="text-[12px] text-[var(--muted)]">
        Simulated cohort demo: peer student names/IDs are locally generated for 200-student scale testing; live demo-student actions synchronize immediately.
      </p>

      <Tabs
        tabs={mainTabs}
        activeTab={activeTab}
        onChange={setActiveTab}
        ariaLabel="Professor clarification views"
      />

      {activeTab === "groups" ? (
        <ClarificationWorkspaceTab
          course={course}
          resources={publishedResources}
          onOpenResource={onOpenResource}
          onCorrectFact={(res) => onCorrectFactForThread?.(res, null)}
          onReplaceFile={(res) => onReplaceFileForThread?.(res, null)}
        />
      ) : (
        <div className="space-y-4">
          {/* Search & Filters */}
          <div className="space-y-3 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-3.5">
            <SearchField
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder="Search by student name/ID, question, module, or resource..."
            />
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
              <select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-9 rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-2.5 text-[13px] text-[var(--ink)]"
              >
                <option value="all">All statuses</option>
                <option value="awaiting_response">Awaiting response</option>
                <option value="under_review">Under review</option>
                <option value="followup_needed">Follow-up needed</option>
                <option value="answered">Answered</option>
                <option value="resolved">Resolved</option>
              </select>

              <select
                aria-label="Filter by module"
                value={moduleFilter}
                onChange={(e) => setModuleFilter(e.target.value)}
                className="h-9 rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-2.5 text-[13px] text-[var(--ink)]"
              >
                <option value="all">All modules</option>
                {publishedModules.map((m) => (
                  <option key={m.id} value={m.id}>
                    Week {String(m.number).padStart(2, "0")} · {m.title}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by resource"
                value={resourceFilter}
                onChange={(e) => setResourceFilter(e.target.value)}
                className="h-9 rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-2.5 text-[13px] text-[var(--ink)]"
              >
                <option value="all">All resources</option>
                {publishedResources.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.title}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by category"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="h-9 rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-2.5 text-[13px] text-[var(--ink)]"
              >
                <option value="all">All categories</option>
                {DIFFICULTY_CATEGORIES.map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.label}
                  </option>
                ))}
              </select>

              <select
                aria-label="Sort questions"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="h-9 rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-2.5 text-[13px] text-[var(--ink)]"
              >
                <option value="oldest_unanswered">Oldest unanswered first</option>
                <option value="newest">Newest activity</option>
                <option value="most_reported">Most reported material</option>
              </select>
            </div>
          </div>

          {filteredThreads.length === 0 ? (
            <EmptyState
              title={
                statusFilter === "awaiting_response" && !searchQuery.trim()
                  ? "You're up to date with student questions."
                  : "No matching student questions"
              }
              description={
                statusFilter === "awaiting_response" && !searchQuery.trim()
                  ? "All incoming clarification requests in this view have been addressed."
                  : "Try clearing one or more filters or search terms."
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Inbox list */}
              <div
                ref={threadListRef}
                className={`space-y-2 lg:col-span-5 ${
                  selectedThread ? "hidden lg:block" : "block"
                }`}
              >
                {filteredThreads.map((thread) => {
                  const isSelected = selectedThread?.id === thread.id;
                  const relatedCount = thread.resourceId
                    ? reportCountByResource.get(thread.resourceId) || 0
                    : 0;
                  return (
                    <button
                      key={thread.id} data-motion-item={thread.id}
                      type="button"
                      onClick={() => handleSelectThread(thread)}
                      className={`w-full rounded-[var(--radius-md)] border p-3 text-left transition-colors cursor-pointer ${
                        isSelected
                          ? "border-[var(--primary)] bg-[var(--selected)]"
                          : "border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-muted)]"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <ClarificationStatusBadge status={thread.status} />
                        <span className="text-[12px] text-[var(--muted)] tabular-nums">
                          {formatDateTime(thread.latestActivityAt)}
                        </span>
                      </div>
                      <h2 className="mt-1.5 text-[14.5px] font-semibold leading-snug text-[var(--ink)] break-words">
                        {thread.title}
                      </h2>
                      <p className="mt-0.5 text-[12px] text-[var(--muted)]">
                        {thread.studentDisplayName} ({thread.studentDisplayId})
                      </p>
                      <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-[12px] text-[var(--muted)]">
                        <span className="truncate">
                          {thread.resource?.title || "General course question"}
                        </span>
                        {relatedCount > 1 && (
                          <span className="shrink-0 font-medium text-[var(--primary)]">
                            {relatedCount} on this material
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Selected Question & Response Composer */}
              <div
                ref={detailRef}
                className={`lg:col-span-7 ${
                  selectedThread ? "block" : "hidden lg:block"
                }`}
              >
                {!selectedThread ? (
                  <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-6 text-center text-sm text-[var(--muted)]">
                    Select a student question on the left to inspect its context and compose an explanation.
                  </div>
                ) : (
                  <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
                    <div className="lg:hidden">
                      <Button
                        variant="outline"
                        size="xs"
                        onClick={() => setSelectedThreadId("")}
                      >
                        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Back to inbox</span>
                      </Button>
                    </div>

                    <div className="space-y-2 border-b border-[var(--border)] pb-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <ClarificationStatusBadge status={selectedThread.status} />
                        <span className="text-[12px] text-[var(--muted)] tabular-nums">
                          {selectedThread.studentDisplayName} · {selectedThread.studentDisplayId}
                        </span>
                      </div>
                      <h2 className="text-[19px] font-semibold text-[var(--ink)] break-words">
                        {selectedThread.title}
                      </h2>
                      <p className="text-[13px] text-[var(--muted)]">
                        {course.code} · {selectedThread.categoryLabel}
                        {selectedThread.module
                          ? ` · Week ${String(selectedThread.module.number).padStart(2, "0")}`
                          : ""}
                        {selectedThread.location ? ` · ${selectedThread.location}` : ""}
                      </p>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {selectedThread.resource && (
                          <Button
                            variant="outline"
                            size="xs"
                            onClick={() => onOpenResource?.(selectedThread.resource)}
                          >
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>
                              Open {selectedThread.resource.title} (v
                              {selectedThread.resourceVersion || 1})
                            </span>
                          </Button>
                        )}

                        {selectedThread.status === "awaiting_response" && (
                          <Button
                            variant="outline"
                            size="xs"
                            onClick={() =>
                              setClarificationThreadStatus(selectedThread.id, "under_review")
                            }
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Mark under review</span>
                          </Button>
                        )}

                        {selectedThread.resource && (
                          <>
                            <Button
                              variant="outline"
                              size="xs"
                              onClick={() =>
                                onCorrectFactForThread?.(selectedThread.resource, selectedThread.id)
                              }
                            >
                              <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Correct course info</span>
                            </Button>
                            <Button
                              variant="outline"
                              size="xs"
                              onClick={() =>
                                onReplaceFileForThread?.(selectedThread.resource, selectedThread.id)
                              }
                            >
                              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Replace file</span>
                            </Button>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Linked Corrections & Revisions */}
                    {(selectedThread.linkedFactChanges.length > 0 ||
                      selectedThread.linkedRevisions.length > 0) && (
                      <div className="space-y-2">
                        {selectedThread.linkedFactChanges.map((chg) => (
                          <div
                            key={chg.id}
                            className="rounded-[var(--radius-sm)] border border-[var(--correction-border)] bg-[var(--correction-bg)] px-3 py-2 text-[13px] text-[var(--correction)]"
                          >
                            <span className="font-semibold">Connected Freshness correction:</span>{" "}
                            {chg.previousValue} → {chg.newValue}
                          </div>
                        ))}
                        {selectedThread.linkedRevisions.map((rev) => (
                          <div
                            key={rev.id}
                            className="rounded-[var(--radius-sm)] border border-[var(--success)]/30 bg-[var(--success-bg)] px-3 py-2 text-[13px] text-[var(--success)]"
                          >
                            <span className="inline-flex items-center gap-1 font-semibold">
                              <History className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Connected Revision v{rev.newVersion}:</span>
                            </span>{" "}
                            {rev.changeSummary}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Original Question + Correspondence */}
                    <div className="space-y-2.5">
                      <div className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-muted)] p-3.5">
                        <div className="flex items-center justify-between text-[12px] text-[var(--muted)]">
                          <span className="font-semibold text-[var(--ink)]">Student question</span>
                          <span className="tabular-nums">{formatDateTime(selectedThread.createdAt)}</span>
                        </div>
                        <p className="mt-1 whitespace-pre-wrap text-sm text-[var(--ink)]">
                          {selectedThread.note}
                        </p>
                      </div>

                      {selectedThread.responses.map((msg) => {
                        const isProf = msg.authorRole === "professor";
                        return (
                          <div
                            key={msg.id} data-motion-message=""
                            className={`rounded-[var(--radius-sm)] border p-3.5 space-y-1.5 ${
                              isProf
                                ? "border-[var(--primary)]/25 bg-[var(--selected)]/60"
                                : "border-[var(--border)] bg-[var(--surface-muted)]"
                            }`}
                          >
                            <div className="flex items-center justify-between text-[12px] text-[var(--muted)]">
                              <span className="font-semibold text-[var(--ink)]">
                                {isProf ? `${msg.authorId || "Professor"} (Published)` : "Student follow-up"}
                              </span>
                              <span className="tabular-nums">{formatDateTime(msg.createdAt)}</span>
                            </div>
                            <p className="whitespace-pre-wrap text-sm text-[var(--ink)]">{msg.content}</p>
                            {msg.linkedResourceIds?.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 pt-1">
                                {msg.linkedResourceIds.map((rid) => {
                                  const r = resourcesById.get(rid);
                                  if (!r) return null;
                                  return (
                                    <span
                                      key={rid}
                                      className="inline-flex items-center gap-1 rounded bg-[var(--surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--link)] border border-[var(--border)]"
                                    >
                                      <BookOpen className="h-3 w-3" aria-hidden="true" />
                                      {r.title}
                                    </span>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* Response Composer */}
                    <form
                      onSubmit={handlePublishResponse}
                      className="space-y-3 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-subtle)] p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-[15px] font-semibold text-[var(--ink)]">
                          {selectedThread.professorResponses.length > 0
                            ? "Publish another response"
                            : "Compose professor response"}
                        </h3>
                        {state.clarificationDrafts?.[selectedThread.id] && (
                          <span className="text-[12px] text-[var(--muted)]">Draft saved</span>
                        )}
                      </div>

                      {composerError && (
                        <p role="alert" className="flex items-center gap-1.5 text-sm font-medium text-[var(--error)]">
                          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{composerError}</span>
                        </p>
                      )}
                      {composerStatus && (
                        <p role="status" className="text-sm font-medium text-[var(--success)]">
                          {composerStatus}
                        </p>
                      )}

                      <div>
                        <label htmlFor="prof-resp-content" className="block text-[12px] font-medium text-[var(--ink)]">
                          Explanation
                        </label>
                        <textarea
                          id="prof-resp-content"
                          rows={4}
                          value={composerContent}
                          onChange={(e) => setComposerContent(e.target.value)}
                          placeholder="Write a clear explanation addressing the student's question..."
                          className="mt-1 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] p-2.5 text-sm text-[var(--ink)]"
                        />
                      </div>

                      <div className="grid gap-2.5 sm:grid-cols-2">
                        <div>
                          <label htmlFor="prof-resp-section" className="block text-[12px] font-medium text-[var(--ink)]">
                            Referenced page or section (optional)
                          </label>
                          <input
                            id="prof-resp-section"
                            type="text"
                            value={sectionRef}
                            onChange={(e) => setSectionRef(e.target.value)}
                            placeholder="e.g., Page 6, Figure 3.2"
                            className="mt-1 h-9 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-2.5 text-sm"
                          />
                        </div>
                        <div>
                          <label htmlFor="prof-resp-pack" className="block text-[12px] font-medium text-[var(--ink)]">
                            Link preparation pack (optional)
                          </label>
                          <select
                            id="prof-resp-pack"
                            value={linkedPrepPackId}
                            onChange={(e) => setLinkedPrepPackId(e.target.value)}
                            className="mt-1 h-9 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-2.5 text-sm"
                          >
                            <option value="">None</option>
                            {coursePrepPacks.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.title}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div>
                        <label htmlFor="prof-resp-instructions" className="block text-[12px] font-medium text-[var(--ink)]">
                          Review instructions (optional)
                        </label>
                        <input
                          id="prof-resp-instructions"
                          type="text"
                          value={reviewInstructions}
                          onChange={(e) => setReviewInstructions(e.target.value)}
                          placeholder="e.g., Re-work Example 2 before attempting Lab 7."
                          className="mt-1 h-9 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-2.5 text-sm"
                        />
                      </div>

                      {publishedResources.length > 0 && (
                        <div>
                          <p className="text-[12px] font-medium text-[var(--ink)]">
                            Link published learning materials (optional)
                          </p>
                          <div className="mt-1.5 flex max-h-28 flex-wrap gap-1.5 overflow-y-auto rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface)] p-2">
                            {publishedResources.slice(0, 14).map((r) => {
                              const checked = linkedResourceIds.includes(r.id);
                              return (
                                <button
                                  key={r.id}
                                  type="button"
                                  onClick={() => toggleLinkedResource(r.id)}
                                  aria-pressed={checked}
                                  className={`rounded-[var(--radius-sm)] border px-2 py-1 text-[12px] cursor-pointer ${
                                    checked
                                      ? "border-[var(--primary)] bg-[var(--selected)] font-semibold text-[var(--primary)]"
                                      : "border-[var(--border)] bg-[var(--surface-muted)] text-[var(--ink)]"
                                  }`}
                                >
                                  {r.title}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      <label className="flex items-center gap-2 text-[13px] text-[var(--ink)] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={willAddressInClass}
                          onChange={(e) => setWillAddressInClass(e.target.checked)}
                          className="h-4 w-4 accent-[var(--primary)]"
                        />
                        <span>Note that this will also be addressed during class</span>
                      </label>

                      {previewOpen && (
                        <div className="rounded-[var(--radius-sm)] border border-[var(--primary)]/40 bg-[var(--surface)] p-3 text-sm space-y-1">
                          <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--primary)]">
                            Preview (Student correspondence view)
                          </p>
                          <p className="whitespace-pre-wrap text-[var(--ink)]">
                            {composerContent || "(No explanation entered yet)"}
                          </p>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <Button type="button" variant="outline" size="xs" onClick={handleSaveDraft}>
                            Save draft
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="xs"
                            onClick={() => setPreviewOpen((p) => !p)}
                          >
                            {previewOpen ? "Hide preview" : "Preview response"}
                          </Button>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button type="button" variant="outline" size="xs" onClick={handleCancelComposer}>
                            Cancel
                          </Button>
                          <Button type="submit" size="xs">
                            Publish response
                          </Button>
                        </div>
                      </div>
                    </form>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
