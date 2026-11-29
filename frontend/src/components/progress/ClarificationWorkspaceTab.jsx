import { useMemo, useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Edit3,
  Eye,
  GitMerge,
  HelpCircle,
  RefreshCw,
  Scissors,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCourseFlow } from "@/store/useCourseFlow";
import { formatDateTime } from "@/utils/format";
import { DIFFICULTY_CATEGORIES, groupDifficultyReports } from "@/utils/learningRepair";

export function ClarificationWorkspaceTab({
  course,
  resources = [],
  onOpenResource,
  onCorrectFact,
  onReplaceFile,
}) {
  const {
    state,
    updateIssueGroup,
    mergeIssueGroups,
    separateIssueReport,
    publishClarification,
  } = useCourseFlow();

  const [showAddressed, setShowAddressed] = useState(true);
  const [expandedGroupIds, setExpandedGroupIds] = useState({});
  const [editingGroupId, setEditingGroupId] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [editCategory, setEditCategory] = useState("concept");
  const [editPriority, setEditPriority] = useState("medium");
  const [mergeTargetByGroup, setMergeTargetByGroup] = useState({});

  // Clarification composer state (preserved on error for failure recovery)
  const [composerGroupId, setComposerGroupId] = useState(null);
  const [clrTitle, setClrTitle] = useState("");
  const [clrLocation, setClrLocation] = useState("");
  const [clrCategory, setClrCategory] = useState("concept");
  const [clrExplanation, setClrExplanation] = useState("");
  const [clrLinkedResourceId, setClrLinkedResourceId] = useState("");
  const [clrAnnounce, setClrAnnounce] = useState(false);
  const [clrSelfCheckOpen, setClrSelfCheckOpen] = useState(false);
  const [scQuestion, setScQuestion] = useState("");
  const [scOptA, setScOptA] = useState("");
  const [scOptB, setScOptB] = useState("");
  const [scCorrect, setScCorrect] = useState(0);
  const [scHint, setScHint] = useState("");
  const [previewOpen, setPreviewOpen] = useState(false);
  const [composerError, setComposerError] = useState("");
  const [composerSuccess, setComposerSuccess] = useState("");

  const groups = useMemo(
    () => groupDifficultyReports(state, course.id, { includeResolved: showAddressed }),
    [state, course.id, showAddressed]
  );

  const openGroupsCount = groups.filter((g) => g.status === "open").length;
  const totalUniqueStudents = useMemo(() => {
    const ids = new Set();
    groups.forEach((g) => g.studentIds.forEach((id) => ids.add(id)));
    return ids.size;
  }, [groups]);

  const toggleExpand = (groupId) => {
    setExpandedGroupIds((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
  };

  const openComposerForGroup = (grp) => {
    setComposerGroupId(grp.id);
    setClrTitle(grp.linkedClarification?.title || grp.title);
    setClrLocation(grp.location || "General");
    setClrCategory(grp.category || "concept");
    setClrExplanation(grp.linkedClarification?.explanation || "");
    setClrLinkedResourceId(grp.linkedClarification?.linkedResourceIds?.[0] || "");
    setClrAnnounce(false);
    setClrSelfCheckOpen(Boolean(grp.linkedClarification?.selfCheck));
    setScQuestion(grp.linkedClarification?.selfCheck?.question || "");
    setScOptA(grp.linkedClarification?.selfCheck?.options?.[0] || "");
    setScOptB(grp.linkedClarification?.selfCheck?.options?.[1] || "");
    setScCorrect(grp.linkedClarification?.selfCheck?.correctIndex || 0);
    setScHint(grp.linkedClarification?.selfCheck?.explanation || "");
    setPreviewOpen(false);
    setComposerError("");
    setComposerSuccess("");
  };

  const handlePublish = (grp) => {
    setComposerError("");
    setComposerSuccess("");
    if (!clrExplanation.trim()) {
      setComposerError("Please enter a clear explanation before publishing.");
      return;
    }

    try {
      const selfCheckPayload =
        clrSelfCheckOpen && scQuestion.trim() && scOptA.trim() && scOptB.trim()
          ? {
              question: scQuestion.trim(),
              options: [scOptA.trim(), scOptB.trim()],
              correctIndex: Number(scCorrect),
              explanation: scHint.trim(),
            }
          : null;

      const res = publishClarification({
        issueGroupId: grp.id,
        resourceId: grp.resourceId,
        title: clrTitle.trim() || grp.title,
        location: clrLocation.trim() || grp.location,
        category: clrCategory,
        explanation: clrExplanation.trim(),
        linkedResourceIds: clrLinkedResourceId ? [clrLinkedResourceId] : [],
        publishAnnouncement: clrAnnounce,
        selfCheck: selfCheckPayload,
      });

      if (!res.ok) {
        setComposerError(res.error || "Unable to publish clarification. Draft preserved.");
        return;
      }

      setComposerGroupId(null);
      setPreviewOpen(false);
      setComposerSuccess(`Published clarification for "${grp.title}".`);
    } catch (err) {
      setComposerError(err.message || "Failed to save clarification. Your draft text is preserved.");
    }
  };

  const publishedCourseResources = resources.filter(
    (r) => r.courseId === course.id && r.status === "published"
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)] p-3.5 text-sm">
        <div>
          <p className="font-semibold text-[var(--ink)]">
            {openGroupsCount} open {openGroupsCount === 1 ? "difficulty group" : "difficulty groups"} ·{" "}
            {totalUniqueStudents} {totalUniqueStudents === 1 ? "student" : "students"}
          </p>
          <p className="text-[12px] text-[var(--muted)]">
            Grouped deterministically by resource, version, section, and difficulty type. Individual student messages stay private to instructors.
          </p>
        </div>
        <label className="flex items-center gap-2 text-[13px] text-[var(--ink)] cursor-pointer">
          <input
            type="checkbox"
            checked={showAddressed}
            onChange={(e) => setShowAddressed(e.target.checked)}
            className="h-4 w-4 accent-[var(--primary)]"
          />
          <span>Show addressed groups</span>
        </label>
      </div>

      {composerSuccess && (
        <div
          role="status"
          className="rounded-[var(--radius-sm)] border border-[var(--success)]/30 bg-[var(--success-bg)] px-3.5 py-2 text-sm font-medium text-[var(--success)]"
        >
          {composerSuccess}
        </div>
      )}

      {groups.length === 0 ? (
        <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-5 text-sm text-[var(--muted)]">
          No learning difficulty reports recorded for {course.code} yet.
        </div>
      ) : (
        <div className="space-y-3">
          {groups.map((grp) => {
            const isExpanded = Boolean(expandedGroupIds[grp.id]);
            const isEditing = editingGroupId === grp.id;
            const isComposing = composerGroupId === grp.id;
            const otherGroups = groups.filter((other) => other.id !== grp.id);

            return (
              <div
                key={grp.id}
                className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-[var(--radius-sm)] px-2 py-0.5 text-[11px] font-semibold ${
                          grp.status === "addressed"
                            ? "bg-[var(--success-bg)] text-[var(--success)]"
                            : grp.priority === "high"
                            ? "bg-[var(--correction-bg)] text-[var(--correction)]"
                            : "bg-[var(--selected)] text-[var(--primary)]"
                        }`}
                      >
                        {grp.status === "addressed"
                          ? "Clarification published"
                          : `${grp.priority} priority`}
                      </span>
                      <span className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-muted)] px-2 py-0.5 text-[11px] font-medium text-[var(--ink)]">
                        {grp.categoryLabel}
                      </span>
                      <span className="text-[12px] text-[var(--muted)] tabular-nums">
                        v{grp.resourceVersion}
                        {!grp.isCurrentVersion ? " (older version)" : ""}
                      </span>
                    </div>

                    <h4 className="text-[15px] font-semibold text-[var(--ink)]">{grp.title}</h4>
                    <p className="text-[13px] text-[var(--muted)]">
                      <strong className="font-semibold text-[var(--ink)] tabular-nums">
                        {grp.uniqueStudentCount} unique {grp.uniqueStudentCount === 1 ? "student" : "students"}
                      </strong>{" "}
                      ({grp.reportCount} {grp.reportCount === 1 ? "request" : "requests"}) ·{" "}
                      {grp.module ? `Week ${String(grp.module.number).padStart(2, "0")} · ` : ""}
                      {grp.resource ? (
                        <button
                          type="button"
                          onClick={() => onOpenResource?.(grp.resource)}
                          className="font-medium text-[var(--link)] hover:underline cursor-pointer"
                        >
                          {grp.resource.title}
                        </button>
                      ) : (
                        "Resource"
                      )}{" "}
                      · Latest {formatDateTime(grp.latestAt)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <Button
                      variant="outline"
                      size="xs"
                      onClick={() => toggleExpand(grp.id)}
                      aria-expanded={isExpanded}
                    >
                      {isExpanded ? (
                        <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>Inspect ({grp.reportCount})</span>
                    </Button>
                    <Button
                      variant="outline"
                      size="xs"
                      onClick={() => {
                        setEditingGroupId(isEditing ? null : grp.id);
                        setEditTitle(grp.title);
                        setEditCategory(grp.category);
                        setEditPriority(grp.priority);
                      }}
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Edit group</span>
                    </Button>
                  </div>
                </div>

                {/* Group follow-up stats */}
                {grp.linkedClarification && (
                  <div className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2 text-[12px] text-[var(--ink)] flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-medium text-[var(--success)]">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Published: {grp.linkedClarification.title}</span>
                    </span>
                    <span className="text-[var(--muted)] tabular-nums">
                      Follow-up: {grp.followupStats.resolved} resolved · {grp.followupStats.partial} partial ·{" "}
                      {grp.followupStats.stillNeedsHelp} still need help
                    </span>
                  </div>
                )}

                {/* Edit group metadata */}
                {isEditing && (
                  <div className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-muted)] p-3 space-y-2.5">
                    <div className="grid gap-2 sm:grid-cols-3">
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        aria-label="Issue group title"
                        className="sm:col-span-1 h-9 rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-2.5 text-sm"
                      />
                      <select
                        value={editCategory}
                        onChange={(e) => setEditCategory(e.target.value)}
                        aria-label="Issue category"
                        className="h-9 rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-2.5 text-sm"
                      >
                        {DIFFICULTY_CATEGORIES.map((c) => (
                          <option key={c.key} value={c.key}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                      <select
                        value={editPriority}
                        onChange={(e) => setEditPriority(e.target.value)}
                        aria-label="Issue priority"
                        className="h-9 rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-2.5 text-sm"
                      >
                        <option value="high">High priority</option>
                        <option value="medium">Medium priority</option>
                        <option value="low">Low priority</option>
                      </select>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {otherGroups.length > 0 && (
                        <div className="flex items-center gap-1.5">
                          <select
                            value={mergeTargetByGroup[grp.id] || ""}
                            onChange={(e) =>
                              setMergeTargetByGroup((prev) => ({ ...prev, [grp.id]: e.target.value }))
                            }
                            aria-label="Select target group to merge into"
                            className="h-8 rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-2 text-xs"
                          >
                            <option value="">Merge into another group...</option>
                            {otherGroups.map((og) => (
                              <option key={og.id} value={og.id}>
                                {og.title}
                              </option>
                            ))}
                          </select>
                          <Button
                            variant="outline"
                            size="xs"
                            disabled={!mergeTargetByGroup[grp.id]}
                            onClick={() => {
                              mergeIssueGroups([grp.id], mergeTargetByGroup[grp.id]);
                              setEditingGroupId(null);
                            }}
                          >
                            <GitMerge className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Merge</span>
                          </Button>
                        </div>
                      )}
                      <div className="flex items-center gap-2">
                        <Button variant="outline" size="xs" onClick={() => setEditingGroupId(null)}>
                          Cancel
                        </Button>
                        <Button
                          size="xs"
                          onClick={() => {
                            updateIssueGroup(grp.id, {
                              title: editTitle.trim() || grp.title,
                              category: editCategory,
                              priority: editPriority,
                            });
                            setEditingGroupId(null);
                          }}
                        >
                          Save group
                        </Button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Expanded private student requests */}
                {isExpanded && (
                  <div className="space-y-2 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-subtle)] p-3">
                    <p className="text-[12px] font-semibold text-[var(--muted)]">
                      Student clarification requests (instructor-only view)
                    </p>
                    {grp.reports.map((rep) => (
                      <div
                        key={rep.id}
                        className="flex flex-wrap items-start justify-between gap-2 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface)] p-2.5 text-[13px]"
                      >
                        <div className="space-y-0.5">
                          <p className="font-medium text-[var(--ink)]">
                            {rep.studentId === "demo-student" ? "Aarav Sharma (Demo Student)" : rep.studentId} ·{" "}
                            <span className="text-[var(--muted)]">{rep.location}</span>
                          </p>
                          <p className="text-[var(--ink)]">{rep.note}</p>
                        </div>
                        {grp.reports.length > 1 && (
                          <Button
                            variant="outline"
                            size="xs"
                            onClick={() => separateIssueReport(rep.id)}
                          >
                            <Scissors className="h-3 w-3" aria-hidden="true" />
                            <span>Separate</span>
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Resolution action bar */}
                <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border)] pt-2.5">
                  <Button
                    variant={isComposing ? "secondary" : "primary"}
                    size="xs"
                    onClick={() =>
                      isComposing ? setComposerGroupId(null) : openComposerForGroup(grp)
                    }
                  >
                    <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{grp.linkedClarification ? "Update clarification" : "Publish clarification"}</span>
                  </Button>
                  {grp.resource && onCorrectFact && (
                    <Button variant="outline" size="xs" onClick={() => onCorrectFact(grp.resource)}>
                      <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Correct course info</span>
                    </Button>
                  )}
                  {grp.resource && onReplaceFile && (
                    <Button variant="outline" size="xs" onClick={() => onReplaceFile(grp.resource)}>
                      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Replace file</span>
                    </Button>
                  )}
                </div>

                {/* Clarification Composer */}
                {isComposing && (
                  <div className="rounded-[var(--radius-md)] border border-[var(--primary)]/30 bg-[var(--surface-subtle)] p-3.5 space-y-3">
                    {composerError && (
                      <p role="alert" className="flex items-center gap-1.5 text-sm font-medium text-[var(--error)]">
                        <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{composerError}</span>
                      </p>
                    )}

                    <div className="grid gap-2.5 sm:grid-cols-2">
                      <div>
                        <label htmlFor={`clr-title-${grp.id}`} className="block text-[12px] font-medium text-[var(--ink)]">
                          Clarification title
                        </label>
                        <input
                          id={`clr-title-${grp.id}`}
                          type="text"
                          value={clrTitle}
                          onChange={(e) => setClrTitle(e.target.value)}
                          className="mt-1 h-9 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-2.5 text-sm"
                        />
                      </div>
                      <div>
                        <label htmlFor={`clr-loc-${grp.id}`} className="block text-[12px] font-medium text-[var(--ink)]">
                          Target section / page / timestamp
                        </label>
                        <input
                          id={`clr-loc-${grp.id}`}
                          type="text"
                          value={clrLocation}
                          onChange={(e) => setClrLocation(e.target.value)}
                          className="mt-1 h-9 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-2.5 text-sm"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor={`clr-exp-${grp.id}`} className="block text-[12px] font-medium text-[var(--ink)]">
                        Explanation for students
                      </label>
                      <textarea
                        id={`clr-exp-${grp.id}`}
                        rows={3}
                        value={clrExplanation}
                        onChange={(e) => setClrExplanation(e.target.value)}
                        placeholder="Provide a clear step-by-step explanation, worked counterexample, or prerequisite reminder..."
                        className="mt-1 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] p-2.5 text-sm"
                      />
                    </div>

                    <div className="grid gap-2.5 sm:grid-cols-2">
                      <div>
                        <label htmlFor={`clr-alt-${grp.id}`} className="block text-[12px] font-medium text-[var(--ink)]">
                          Link alternative or supporting material (optional)
                        </label>
                        <select
                          id={`clr-alt-${grp.id}`}
                          value={clrLinkedResourceId}
                          onChange={(e) => setClrLinkedResourceId(e.target.value)}
                          className="mt-1 h-9 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-2.5 text-sm"
                        >
                          <option value="">None</option>
                          {publishedCourseResources
                            .filter((r) => r.id !== grp.resourceId)
                            .map((r) => (
                              <option key={r.id} value={r.id}>
                                {r.title}
                              </option>
                            ))}
                        </select>
                      </div>
                      <div className="flex flex-col justify-end gap-1.5">
                        <label className="flex items-center gap-2 text-[13px] text-[var(--ink)] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={clrAnnounce}
                            onChange={(e) => setClrAnnounce(e.target.checked)}
                            className="h-4 w-4 accent-[var(--primary)]"
                          />
                          <span>Also publish a course announcement</span>
                        </label>
                        <label className="flex items-center gap-2 text-[13px] text-[var(--ink)] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={clrSelfCheckOpen}
                            onChange={(e) => setClrSelfCheckOpen(e.target.checked)}
                            className="h-4 w-4 accent-[var(--primary)]"
                          />
                          <span>Add optional 1-question self-check</span>
                        </label>
                      </div>
                    </div>

                    {clrSelfCheckOpen && (
                      <div className="space-y-2 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface)] p-3">
                        <input
                          type="text"
                          value={scQuestion}
                          onChange={(e) => setScQuestion(e.target.value)}
                          placeholder="Self-check question (ungraded)"
                          className="h-9 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] px-2.5 text-sm"
                        />
                        <div className="grid gap-2 sm:grid-cols-2">
                          <input
                            type="text"
                            value={scOptA}
                            onChange={(e) => setScOptA(e.target.value)}
                            placeholder="Option A"
                            className="h-8 rounded-[var(--radius-sm)] border border-[var(--border-control)] px-2.5 text-sm"
                          />
                          <input
                            type="text"
                            value={scOptB}
                            onChange={(e) => setScOptB(e.target.value)}
                            placeholder="Option B"
                            className="h-8 rounded-[var(--radius-sm)] border border-[var(--border-control)] px-2.5 text-sm"
                          />
                        </div>
                        <div className="grid gap-2 sm:grid-cols-2">
                          <select
                            value={scCorrect}
                            onChange={(e) => setScCorrect(Number(e.target.value))}
                            className="h-8 rounded-[var(--radius-sm)] border border-[var(--border-control)] px-2.5 text-sm"
                          >
                            <option value={0}>Correct answer: Option A</option>
                            <option value={1}>Correct answer: Option B</option>
                          </select>
                          <input
                            type="text"
                            value={scHint}
                            onChange={(e) => setScHint(e.target.value)}
                            placeholder="Short explanation after attempt (optional)"
                            className="h-8 rounded-[var(--radius-sm)] border border-[var(--border-control)] px-2.5 text-sm"
                          />
                        </div>
                      </div>
                    )}

                    {previewOpen && (
                      <div className="rounded-[var(--radius-sm)] border border-[var(--primary)]/40 bg-[var(--surface)] p-3 text-sm space-y-1">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--primary)]">
                          Student view preview
                        </p>
                        <p className="font-semibold text-[var(--ink)]">{clrTitle || grp.title}</p>
                        <p className="text-[12px] text-[var(--muted)]">Applies to: {clrLocation}</p>
                        <p className="whitespace-pre-wrap text-[var(--ink)]">
                          {clrExplanation || "(No explanation entered yet)"}
                        </p>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Button
                        variant="outline"
                        size="xs"
                        onClick={() => setPreviewOpen((p) => !p)}
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{previewOpen ? "Hide preview" : "Preview student view"}</span>
                      </Button>
                      <div className="flex items-center gap-2">
                        <Button variant="outline" size="xs" onClick={() => setComposerGroupId(null)}>
                          Cancel
                        </Button>
                        <Button size="xs" onClick={() => handlePublish(grp)}>
                          Save &amp; publish clarification
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
