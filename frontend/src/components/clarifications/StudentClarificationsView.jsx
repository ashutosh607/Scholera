import { AnimatedNumber } from "@/components/motion/MotionSystem";
import { useMemo, useRef, useState } from "react";
import { useListMotion, usePanelMotion } from "@/components/motion/hooks";
import {
  ArrowLeft,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ExternalLink,
  History,
  MessageSquarePlus,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { EmptyState } from "@/components/common/EmptyState";
import { SearchField } from "@/components/common/SearchField";
import { Tabs } from "@/components/common/Tabs";
import { Button } from "@/components/ui/button";
import { useCourseFlow } from "@/store/useCourseFlow";
import { formatDateTime } from "@/utils/format";
import {
  FOLLOWUP_OPTIONS,
  getClarificationNavCounts,
  getClarificationThreads,
  getSharedExplanationsForCourse,
} from "@/utils/learningRepair";
import { AskQuestionModal } from "./AskQuestionModal";
import { ClarificationStatusBadge } from "./ClarificationStatusBadge";

export function StudentClarificationsView({
  courseId,
  initialThreadId = "",
  onOpenResource,
}) {
  const {
    state,
    markClarificationThreadRead,
    setClarificationThreadStatus,
    submitClarificationFollowupMessage,
    withdrawDifficultyReport,
    submitClarificationFollowup,
  } = useCourseFlow();

  const [activeTab, setActiveTab] = useState("active");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedThreadId, setSelectedThreadId] = useState(initialThreadId || "");
  const [askModalOpen, setAskModalOpen] = useState(false);
  const [followupText, setFollowupText] = useState("");
  const [followupError, setFollowupError] = useState("");
  const [statusFeedback, setStatusFeedback] = useState("");
  const [selectedAnswers, setSelectedAnswers] = useState({});

  const allThreads = useMemo(
    () => getClarificationThreads(state, courseId, { role: "student" }),
    [state, courseId]
  );

  const counts = useMemo(
    () => getClarificationNavCounts(state, courseId),
    [state, courseId]
  );

  const sharedExplanations = useMemo(
    () => getSharedExplanationsForCourse(state, courseId),
    [state, courseId]
  );

  const filteredThreads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allThreads.filter((t) => {
      if (activeTab === "active") {
        if (t.status === "resolved" || t.status === "withdrawn") return false;
      } else if (activeTab === "awaiting") {
        if (!["awaiting_response", "under_review", "followup_needed"].includes(t.status)) {
          return false;
        }
      } else if (activeTab === "answered") {
        if (t.status !== "answered") return false;
      } else if (activeTab === "resolved") {
        if (t.status !== "resolved") return false;
      }

      if (!q) return true;
      const responseText = (t.professorResponses || [])
        .map((r) => r.content)
        .join(" ")
        .toLowerCase();
      return (
        (t.title || "").toLowerCase().includes(q) ||
        (t.note || "").toLowerCase().includes(q) ||
        (t.location || "").toLowerCase().includes(q) ||
        (t.module?.title || "").toLowerCase().includes(q) ||
        (t.resource?.title || "").toLowerCase().includes(q) ||
        responseText.includes(q)
      );
    });
  }, [allThreads, activeTab, searchQuery]);

  const filteredShared = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return sharedExplanations;
    return sharedExplanations.filter(
      (c) =>
        (c.title || "").toLowerCase().includes(q) ||
        (c.explanation || "").toLowerCase().includes(q) ||
        (c.location || "").toLowerCase().includes(q) ||
        (c.resource?.title || "").toLowerCase().includes(q) ||
        (c.module?.title || "").toLowerCase().includes(q)
    );
  }, [sharedExplanations, searchQuery]);

  const selectedThread = useMemo(
    () => filteredThreads.find((t) => t.id === selectedThreadId) || null,
    [filteredThreads, selectedThreadId]
  );
  const threadListRef = useRef(null);
  useListMotion(threadListRef, `${activeTab}:${filteredThreads.map(thread => thread.id).join(":")}`);
  const detailRef = usePanelMotion(`${activeTab}:${selectedThread?.id || ""}`);


  const tabs = [
    { id: "active", label: "Active", count: counts.studentSummary.active },
    { id: "awaiting", label: "Awaiting response", count: counts.studentSummary.awaiting },
    { id: "answered", label: "Answered", count: counts.studentSummary.answered },
    { id: "resolved", label: "Resolved", count: counts.studentSummary.resolved },
    { id: "all", label: "All", count: allThreads.length },
    { id: "shared", label: "Shared explanations", count: sharedExplanations.length },
  ];

  const handleSelectThread = (thread) => {
    setSelectedThreadId(thread.id);
    setFollowupText("");
    setFollowupError("");
    setStatusFeedback("");
    if (thread.hasUnreadResponse) {
      markClarificationThreadRead(thread.id);
    }
  };

  const handleSubmitFollowup = (e) => {
    e.preventDefault();
    if (!selectedThread) return;
    setFollowupError("");
    setStatusFeedback("");
    const res = submitClarificationFollowupMessage({
      threadId: selectedThread.id,
      content: followupText,
    });
    if (!res.ok) {
      setFollowupError(res.error || "Could not send follow-up.");
      return;
    }
    setFollowupText("");
    setStatusFeedback("Follow-up sent to your professor.");
  };

  const handleToggleResolved = (thread) => {
    setStatusFeedback("");
    if (thread.status === "resolved") {
      setClarificationThreadStatus(thread.id, "answered");
      setStatusFeedback("Question reopened and moved back to your active clarifications.");
    } else {
      setClarificationThreadStatus(thread.id, "resolved");
      setStatusFeedback("Question marked as resolved. You can find it in your resolved clarifications.");
    }
  };

  const getEmptyMessage = () => {
    if (searchQuery.trim()) {
      return {
        title: "No matching clarifications",
        description: `No questions or explanations matched "${searchQuery.trim()}".`,
      };
    }
    if (activeTab === "awaiting") {
      return {
        title: "No questions awaiting a response",
        description: "None of your questions are awaiting a response.",
      };
    }
    if (activeTab === "resolved") {
      return {
        title: "No resolved questions yet",
        description: "Questions you mark as resolved will appear here.",
      };
    }
    if (activeTab === "answered") {
      return {
        title: "No answered questions awaiting review",
        description: "When your professor posts an explanation, it will appear here for your review.",
      };
    }
    return {
      title: "Need help with a learning material?",
      description: "Need help with a learning material? Ask your professor a question here.",
    };
  };

  const resourcesById = useMemo(
    () => new Map((state.resources || []).map((r) => [r.id, r])),
    [state.resources]
  );

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-[30px] sm:text-[32px] font-semibold leading-tight tracking-[-0.02em] text-[var(--ink)]">
            Clarifications
          </h1>
          <p className="mt-1 text-[14.5px] text-[var(--body)]">
            Ask questions about course concepts or materials, track professor responses, and revisit resolved explanations.
          </p>
        </div>
        <Button variant="accent" onClick={() => setAskModalOpen(true)}>
          <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
          <span>Ask question</span>
        </Button>
      </div>

      {/* Compact softly coloured status summaries */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div data-motion-summary="" className="inline-flex items-center gap-2.5 rounded-[var(--radius-md)] border border-[var(--correction-border)] bg-[var(--correction-bg)] px-3.5 py-2">
          <span className="text-[12.5px] font-medium text-[var(--correction)]">Awaiting response</span>
          <span className="text-[16px] font-bold text-[var(--correction)] tabular-nums">
            <AnimatedNumber value={counts.studentSummary.awaiting} />
          </span>
        </div>
        <div data-motion-summary="" className="inline-flex items-center gap-2.5 rounded-[var(--radius-md)] border border-[var(--powder)] bg-[var(--soft-blue)] px-3.5 py-2">
          <span className="text-[12.5px] font-medium text-[var(--accent)]">
            Answered &amp; awaiting review
          </span>
          <span className="text-[16px] font-bold text-[var(--accent)] tabular-nums">
            <AnimatedNumber value={counts.studentSummary.answered} />
          </span>
        </div>
        <div data-motion-summary="" className="inline-flex items-center gap-2.5 rounded-[var(--radius-md)] border border-[var(--success)]/25 bg-[var(--success-bg)] px-3.5 py-2">
          <span className="text-[12.5px] font-medium text-[var(--success)]">Resolved</span>
          <span className="text-[16px] font-bold text-[var(--success)] tabular-nums">
            <AnimatedNumber value={counts.studentSummary.resolved} />
          </span>
        </div>
      </div>

      {statusFeedback && (
        <div
          role="status"
          className="rounded-[var(--radius-sm)] border border-[var(--success)]/30 bg-[var(--success-bg)] px-3.5 py-2.5 text-sm font-medium text-[var(--success)]"
        >
          {statusFeedback}
        </div>
      )}

      <SearchField
        value={searchQuery}
        onChange={setSearchQuery}
        placeholder="Search questions, modules, resources, or professor explanations..."
      />

      <Tabs
        tabs={tabs}
        activeTab={activeTab}
        onChange={(nextTab) => {
          setActiveTab(nextTab);
          setSelectedThreadId("");
          setStatusFeedback("");
        }}
        ariaLabel="Clarification filters"
      />

      {activeTab === "shared" ? (
        filteredShared.length === 0 ? (
          <EmptyState
            title="No shared explanations yet"
            description="When your professor publishes an explanation for the course, you can browse and search it here."
          />
        ) : (
          <div className="space-y-3">
            {filteredShared.map((clr) => {
              const selectedAns = selectedAnswers[clr.id] ?? null;
              return (
                <article
                  key={clr.id}
                  className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-[12px] text-[var(--muted)]">
                        <span className="rounded-[var(--radius-sm)] border border-[var(--primary)]/25 bg-[var(--selected)] px-2 py-0.5 font-semibold text-[var(--primary)]">
                          Shared explanation
                        </span>
                        <span>{clr.categoryLabel}</span>
                        <span>· v{clr.resourceVersion || 1}</span>
                        <span>· {formatDateTime(clr.publishedAt)}</span>
                      </div>
                      <h2 className="text-[16px] font-semibold text-[var(--ink)]">{clr.title}</h2>
                      {(clr.resource || clr.module) && (
                        <p className="text-[13px] text-[var(--muted)]">
                          {clr.module ? `Week ${String(clr.module.number).padStart(2, "0")} · ` : ""}
                          {clr.resource ? (
                            <button
                              type="button"
                              onClick={() => onOpenResource?.(clr.resource)}
                              className="font-medium text-[var(--link)] hover:underline cursor-pointer"
                            >
                              {clr.resource.title}
                            </button>
                          ) : (
                            "Linked material unavailable"
                          )}
                          {clr.location ? ` · ${clr.location}` : ""}
                        </p>
                      )}
                    </div>
                  </div>

                  {clr.isSuperseded && (
                    <p className="rounded-[var(--radius-sm)] border border-[var(--correction-border)] bg-[var(--correction-bg)] px-3 py-1.5 text-[12px] font-medium text-[var(--correction)]">
                      Applies to Version {clr.resourceVersion}. A newer file (Version {clr.supersededByVersion}) is now available.
                    </p>
                  )}

                  <div className="max-w-[65ch] rounded-[var(--radius-sm)] bg-[var(--selected)]/60 p-3.5 text-sm leading-relaxed text-[var(--ink)] whitespace-pre-wrap">
                    {clr.explanation}
                  </div>

                  {clr.selfCheck && (
                    <div className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-muted)] p-3 space-y-2">
                      <p className="text-[12px] font-semibold uppercase tracking-wide text-[var(--muted)]">
                        Optional self-check (ungraded)
                      </p>
                      <p className="text-[13px] font-medium text-[var(--ink)]">{clr.selfCheck.question}</p>
                      <div className="space-y-1">
                        {clr.selfCheck.options.map((opt, idx) => {
                          const isPicked = selectedAns === idx;
                          const isRight = idx === clr.selfCheck.correctIndex;
                          return (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => setSelectedAnswers((prev) => ({ ...prev, [clr.id]: idx }))}
                              className={`flex w-full items-center justify-between rounded-[var(--radius-sm)] border px-2.5 py-1.5 text-left text-[13px] cursor-pointer ${
                                isPicked
                                  ? isRight
                                    ? "border-[var(--success)] bg-[var(--success-bg)] text-[var(--success)] font-medium"
                                    : "border-[var(--correction-border)] bg-[var(--correction-bg)] text-[var(--correction)]"
                                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink)]"
                              }`}
                            >
                              <span>{opt}</span>
                              {isPicked && <span>{isRight ? "Correct" : "Review hint"}</span>}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-2.5">
                    <span className="text-[12px] font-medium text-[var(--muted)]">
                      Did this explanation help you?
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {FOLLOWUP_OPTIONS.map((opt) => {
                        const active = clr.demoFollowup?.outcome === opt.key;
                        return (
                          <Button
                            key={opt.key}
                            variant={active ? "primary" : "outline"}
                            size="xs"
                            onClick={() =>
                              submitClarificationFollowup({
                                clarificationId: clr.id,
                                outcome: opt.key,
                                selfCheckAnswerIndex: selectedAns,
                              })
                            }
                          >
                            {opt.label}
                          </Button>
                        );
                      })}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )
      ) : filteredThreads.length === 0 ? (
        <EmptyState
          title={getEmptyMessage().title}
          description={getEmptyMessage().description}
          action={
            <Button onClick={() => setAskModalOpen(true)}>Ask a question</Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Thread List */}
          <div
            ref={threadListRef}
            className={`space-y-2 lg:col-span-5 ${
              selectedThread ? "hidden lg:block" : "block"
            }`}
          >
            {filteredThreads.map((thread) => {
              const isSelected = selectedThread?.id === thread.id;
              return (
                <button
                  key={thread.id} data-motion-item={thread.id}
                  type="button"
                  onClick={() => handleSelectThread(thread)}
                  className={`w-full rounded-[var(--radius-md)] border p-3.5 text-left transition-colors duration-150 cursor-pointer ${
                    isSelected
                      ? "border-[var(--accent)]/50 bg-[var(--soft-blue)]"
                      : "border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-expanded)]"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <ClarificationStatusBadge status={thread.status} />
                    <span className="text-[12px] text-[var(--muted)] tabular-nums">
                      {formatDateTime(thread.latestActivityAt)}
                    </span>
                  </div>
                  <div className="mt-2 flex items-start justify-between gap-2">
                    <h2 className="text-[15px] font-semibold leading-snug text-[var(--ink)] break-words">
                      {thread.title}
                    </h2>
                    {thread.hasUnreadResponse && (
                      <span className="shrink-0 rounded-full bg-[var(--primary)] px-2 py-0.5 text-[11px] font-semibold text-[var(--on-primary)]">
                        New response
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-[12px] text-[var(--muted)]">
                    {thread.module ? `Week ${String(thread.module.number).padStart(2, "0")}` : "General course"}
                    {thread.resource ? ` · ${thread.resource.title}` : ""}
                  </p>
                  {thread.latestProfessorResponse && (
                    <p className="mt-1.5 line-clamp-2 text-[13px] text-[var(--ink)]">
                      Prof: {thread.latestProfessorResponse.content}
                    </p>
                  )}
                </button>
              );
            })}
          </div>

          {/* Selected Thread Correspondence Detail */}
          <div
            ref={detailRef}
            className={`lg:col-span-7 ${
              selectedThread ? "block" : "hidden lg:block"
            }`}
          >
            {!selectedThread ? (
              <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-6 text-center text-sm text-[var(--muted)]">
                Select a question from the list to read your correspondence and professor explanations.
              </div>
            ) : (
              <div
                key={selectedThread.id}
                className="rounded-[var(--radius-feature)] border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4"
                style={{ boxShadow: "var(--shadow-feature)" }}
              >
                <div className="lg:hidden">
                  <Button
                    variant="outline"
                    size="xs"
                    onClick={() => setSelectedThreadId("")}
                  >
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Back to questions</span>
                  </Button>
                </div>

                <div className="space-y-2 border-b border-[var(--border)] pb-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <ClarificationStatusBadge status={selectedThread.status} />
                    <span className="text-[12px] text-[var(--muted)] tabular-nums">
                      Submitted {formatDateTime(selectedThread.createdAt)}
                    </span>
                  </div>
                  <h2 className="text-[19px] font-semibold leading-snug text-[var(--ink)] break-words">
                    {selectedThread.title}
                  </h2>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-[var(--muted)]">
                    <span>{selectedThread.categoryLabel}</span>
                    {selectedThread.module && (
                      <span>
                        · Week {String(selectedThread.module.number).padStart(2, "0")} ·{" "}
                        {selectedThread.module.title}
                      </span>
                    )}
                    {selectedThread.location && <span>· {selectedThread.location}</span>}
                  </div>

                  {selectedThread.resource ? (
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() => onOpenResource?.(selectedThread.resource)}
                        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--link)] hover:underline cursor-pointer"
                      >
                        <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          Open {selectedThread.resource.title} (asked on v
                          {selectedThread.resourceVersion || 1})
                        </span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </div>
                  ) : selectedThread.resourceUnavailable ? (
                    <p className="text-[12px] text-[var(--muted)]">
                      Note: The linked learning material is currently unavailable or unpublished.
                    </p>
                  ) : null}
                </div>

                {/* Connected Freshness corrections or Revision Deltas */}
                {(selectedThread.linkedFactChanges.length > 0 ||
                  selectedThread.linkedRevisions.length > 0) && (
                  <div className="space-y-2">
                    {selectedThread.linkedFactChanges.map((chg) => (
                      <div
                        key={chg.id}
                        className="rounded-[var(--radius-sm)] border border-[var(--correction-border)] bg-[var(--correction-bg)] px-3 py-2 text-[13px] text-[var(--correction)]"
                      >
                        <div className="flex items-center gap-1.5 font-semibold">
                          <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Course info corrected</span>
                        </div>
                        <p className="mt-0.5 text-[var(--ink)]">
                          Updated from {chg.previousValue} to {chg.newValue}
                          {chg.reason ? ` — ${chg.reason}` : ""}
                        </p>
                      </div>
                    ))}
                    {selectedThread.linkedRevisions.map((rev) => (
                      <div
                        key={rev.id}
                        className="rounded-[var(--radius-sm)] border border-[var(--success)]/30 bg-[var(--success-bg)] px-3 py-2 text-[13px] text-[var(--success)]"
                      >
                        <div className="flex items-center gap-1.5 font-semibold">
                          <History className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Document updated to Version {rev.newVersion}</span>
                        </div>
                        <p className="mt-0.5 text-[var(--ink)]">{rev.changeSummary}</p>
                      </div>
                    ))}
                  </div>
                )}

                {/* Original Question */}
                <div className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-muted)] p-3.5 space-y-1">
                  <div className="text-[12px] font-semibold text-[var(--muted)]">Your question</div>
                  <p className="max-w-[65ch] whitespace-pre-wrap text-sm leading-relaxed text-[var(--ink)]">
                    {selectedThread.note}
                  </p>
                </div>

                {/* Academic Correspondence Timeline */}
                {selectedThread.responses.length > 0 ? (
                  <div className="space-y-3">
                    {selectedThread.responses.map((msg) => {
                      const isProf = msg.authorRole === "professor";
                      return (
                        <div
                          key={msg.id} data-motion-message=""
                          className={`rounded-[var(--radius-md)] border p-4 space-y-2 ${
                            isProf
                              ? "border-[var(--powder)] bg-[var(--soft-blue)]/65"
                              : "border-[var(--border)] bg-[var(--surface-muted)]"
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
                            <span
                              className={`font-semibold ${
                                isProf ? "text-[var(--accent)]" : "text-[var(--ink)]"
                              }`}
                            >
                              {isProf
                                ? `${msg.authorId || "Professor"} · Explanation`
                                : "Your follow-up"}
                              {msg.visibility === "shared" ? " (Shared)" : ""}
                            </span>
                            <span className="text-[var(--muted)] tabular-nums">
                              {formatDateTime(msg.createdAt)}
                            </span>
                          </div>
                          <p className="max-w-[65ch] whitespace-pre-wrap text-[14.5px] leading-[1.6] text-[var(--ink)]">
                            {msg.content}
                          </p>
                          {msg.reviewInstructions && (
                            <p className="text-[13px] text-[var(--body)]">
                              <strong className="font-semibold text-[var(--ink)]">Review focus:</strong>{" "}
                              {msg.reviewInstructions}
                            </p>
                          )}
                          {msg.linkedResourceIds?.length > 0 && (
                            <div className="flex flex-wrap gap-2 pt-1">
                              {msg.linkedResourceIds.map((rid) => {
                                const linkedRes = resourcesById.get(rid);
                                if (!linkedRes || linkedRes.status === "draft") return null;
                                return (
                                  <button
                                    key={rid}
                                    type="button"
                                    onClick={() => onOpenResource?.(linkedRes)}
                                    className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[12px] font-medium text-[var(--accent)] hover:underline cursor-pointer"
                                  >
                                    <BookOpen className="h-3 w-3" aria-hidden="true" />
                                    <span>{linkedRes.title}</span>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : ["awaiting_response", "under_review"].includes(selectedThread.status) ? (
                  <div className="rounded-[var(--radius-md)] border border-[var(--correction-border)]/70 bg-[var(--correction-bg)]/50 px-4 py-3 text-[13.5px] leading-relaxed text-[var(--body)]">
                    <span className="font-semibold text-[var(--correction)]">
                      {selectedThread.status === "under_review"
                        ? "Under professor review"
                        : "Awaiting professor response"}
                    </span>
                    <p className="mt-0.5 text-[13px] text-[var(--muted)]">
                      Your question has been logged. Your professor will post an explanation here once reviewed.
                    </p>
                  </div>
                ) : null}

                {selectedThread.willAddressInClass && selectedThread.status !== "resolved" && (
                  <p className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-[13px] text-[var(--ink)]">
                    Your professor noted that this question will also be addressed during class.
                  </p>
                )}

                {/* Resolution controls & Reopen / Withdraw */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-3">
                  {selectedThread.professorResponses.length > 0 &&
                  selectedThread.status !== "withdrawn" ? (
                    <label className="inline-flex items-center gap-2 text-sm font-medium text-[var(--ink)] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedThread.status === "resolved"}
                        onChange={() => handleToggleResolved(selectedThread)}
                        className="h-4 w-4 accent-[var(--primary)]"
                      />
                      <span>My question is resolved</span>
                    </label>
                  ) : selectedThread.status === "resolved" ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleToggleResolved(selectedThread)}
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Reopen question</span>
                    </Button>
                  ) : (
                    <span className="text-[13px] text-[var(--muted)]">
                      {selectedThread.status === "withdrawn"
                        ? "You withdrew this request."
                        : "Waiting for professor explanation."}
                    </span>
                  )}

                  {selectedThread.status === "resolved" && (
                    <Button
                      variant="outline"
                      size="xs"
                      onClick={() => handleToggleResolved(selectedThread)}
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Reopen</span>
                    </Button>
                  )}

                  {["awaiting_response", "under_review"].includes(selectedThread.status) && (
                    <Button
                      variant="ghost"
                      size="xs"
                      onClick={() => {
                        withdrawDifficultyReport(selectedThread.id);
                        setStatusFeedback("Unanswered question withdrawn.");
                      }}
                      className="text-[var(--muted)] hover:bg-[var(--error-bg)] hover:text-[var(--error)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Withdraw request</span>
                    </Button>
                  )}
                </div>

                {/* Ask a follow-up form (also available to reopen resolved clarifications!) */}
                {selectedThread.status !== "withdrawn" &&
                  (selectedThread.professorResponses.length > 0 ||
                    selectedThread.status === "resolved") && (
                    <form
                      onSubmit={handleSubmitFollowup}
                      className="space-y-2.5 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-subtle)] p-3.5"
                    >
                      <label
                        htmlFor="student-followup-input"
                        className="block text-[13px] font-semibold text-[var(--ink)]"
                      >
                        Ask a follow-up
                      </label>
                      {followupError && (
                        <p role="alert" className="text-[13px] font-medium text-[var(--error)]">
                          {followupError}
                        </p>
                      )}
                      <textarea
                        id="student-followup-input"
                        rows={2}
                        value={followupText}
                        onChange={(e) => setFollowupText(e.target.value)}
                        placeholder="Ask for further clarification on this explanation..."
                        className="w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] p-2.5 text-sm text-[var(--ink)]"
                      />
                      <div className="flex justify-end">
                        <Button type="submit" size="xs">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Send follow-up</span>
                        </Button>
                      </div>
                    </form>
                  )}
              </div>
            )}
          </div>
        </div>
      )}

      <AskQuestionModal
        open={askModalOpen}
        onClose={() => setAskModalOpen(false)}
        courseId={courseId}
        onSubmitted={(report) => {
          setActiveTab("active");
          if (report?.id) setSelectedThreadId(report.id);
          setStatusFeedback("Question submitted. Your professor can now review it in Clarifications.");
        }}
      />
    </div>
  );
}
