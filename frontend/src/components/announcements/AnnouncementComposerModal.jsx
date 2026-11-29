import { useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, Eye, Search, Users } from "lucide-react";
import { Modal } from "@/components/common/Modal";
import { Button } from "@/components/ui/button";
import { useCourseFlow } from "@/store/useCourseFlow";
import { evaluatePublishingHealth } from "@/utils/learningRepair";

function AnnouncementComposerBody({ courseId, initialDraft, onClose }) {
  const { state, activeCourse, saveOrPublishAnnouncement, setRole } = useCourseFlow();

  const [title, setTitle] = useState(initialDraft?.title || "");
  const [message, setMessage] = useState(initialDraft?.message || "");
  const [category, setCategory] = useState(initialDraft?.category || "general");
  const [priority, setPriority] = useState(initialDraft?.priority || "normal");
  const [pinned, setPinned] = useState(Boolean(initialDraft?.pinned));
  const [requiresAcknowledgement, setRequiresAcknowledgement] = useState(
    Boolean(initialDraft?.requiresAcknowledgement)
  );
  const [linkedResourceIds, setLinkedResourceIds] = useState(
    initialDraft?.linkedResourceIds || []
  );
  const [prepPackId, setPrepPackId] = useState(initialDraft?.prepPackId || "");
  const [resourceSearch, setResourceSearch] = useState("");
  const [resourceModuleFilter, setResourceModuleFilter] = useState("all");
  const [previewMode, setPreviewMode] = useState(false);
  const [simulateFailure, setSimulateFailure] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const publicationTimer = useRef(null);
  useEffect(() => () => clearTimeout(publicationTimer.current), []);
  const [error, setError] = useState("");
  const [publishedSuccess, setPublishedSuccess] = useState(null);
  const [operationId] = useState(() => `op-ann-${Date.now()}`);

  const courseModules = useMemo(
    () =>
      state.modules
        .filter((m) => m.courseId === courseId)
        .sort((a, b) => (a.order || 0) - (b.order || 0)),
    [state.modules, courseId]
  );

  const moduleMap = useMemo(
    () => new Map(courseModules.map((m) => [m.id, m])),
    [courseModules]
  );

  const publishedResources = useMemo(
    () =>
      state.resources
        .filter((r) => r.courseId === courseId && r.status === "published")
        .sort((a, b) => (a.order || 0) - (b.order || 0)),
    [state.resources, courseId]
  );

  const publishedPrepPacks = useMemo(
    () =>
      (state.prepPacks || []).filter(
        (p) => p.courseId === courseId && p.status !== "draft"
      ),
    [state.prepPacks, courseId]
  );

  const filteredPublishedResources = useMemo(() => {
    const q = resourceSearch.trim().toLowerCase();
    return publishedResources.filter((r) => {
      if (resourceModuleFilter !== "all" && r.moduleId !== resourceModuleFilter) {
        return false;
      }
      if (!q) return true;
      const mod = moduleMap.get(r.moduleId);
      const hay = `${r.title} ${r.originalFilename || ""} ${mod?.title || ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [publishedResources, resourceSearch, resourceModuleFilter, moduleMap]);

  const toggleResource = (id) => {
    setLinkedResourceIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleAction = (status) => {
    if (submitting) return;
    if (!title.trim() || !message.trim()) {
      setError("Both title and message are required.");
      return;
    }

    setError("");
    setSubmitting(true);

    publicationTimer.current = setTimeout(() => {
      if (status === "published" && simulateFailure) {
        setSubmitting(false);
        setError(
          "Publication failed due to a simulated network error. Your draft is preserved — you can retry or save as draft."
        );
        return;
      }

      saveOrPublishAnnouncement(
        {
          id: initialDraft?.id,
          courseId,
          title,
          message,
          category,
          priority,
          pinned,
          requiresAcknowledgement,
          linkedResourceIds,
          prepPackId: prepPackId || undefined,
          status,
        },
        status === "published" ? operationId : undefined
      );

      setSubmitting(false);
      setPublishedSuccess({ status });
    }, 260);
  };

  if (publishedSuccess) {
    return (
      <div className="space-y-4">
        <div
          role="status"
          aria-live="polite"
          className="rounded-[var(--radius-md)] border border-[var(--success)]/30 bg-[var(--success-bg)] p-4 text-sm text-[var(--ink)]"
        >
          <div className="flex items-center gap-2 font-semibold text-[var(--success)]">
            <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            <span>
              {publishedSuccess.status === "draft"
                ? "Announcement saved as draft"
                : `Published to ${activeCourse?.code} · ${
                    activeCourse?.enrolledCount ?? 200
                  } students with access (demo simulation)`}
            </span>
          </div>
          <p className="mt-1.5 text-[var(--muted)]">
            {publishedSuccess.status === "draft"
              ? "Students cannot see drafts until published."
              : "Students can now read it in Announcements and open linked resources."}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5">
          {publishedSuccess.status === "published" && (
            <Button
              variant="outline"
              onClick={() => {
                setRole("student");
                onClose();
              }}
            >
              <Eye className="h-4 w-4" aria-hidden="true" />
              <span>View in Student Announcements</span>
            </Button>
          )}
          <Button onClick={onClose}>Done</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-[var(--radius-sm)] border border-[var(--error)]/30 bg-[var(--error-bg)] p-3 text-sm text-[var(--error)]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-[13px] font-medium text-[var(--primary)]">
          <Users className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            {activeCourse?.enrolledCount ?? 200} students with access (demo simulation)
          </span>
        </div>
        <Button
          type="button"
          variant="outline"
          size="xs"
          onClick={() => setPreviewMode((v) => !v)}
        >
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{previewMode ? "Back to editor" : "Preview as student"}</span>
        </Button>
      </div>

      {previewMode ? (
        <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)] p-4">
          <span className="text-[13px] font-semibold text-[var(--muted)]">Student preview</span>
          <h3 className="mt-2 text-lg font-semibold tracking-tight text-[var(--ink)]">
            {title || "Untitled announcement"}
          </h3>
          <p className="mt-1.5 whitespace-pre-line text-sm text-[var(--ink)]">
            {message || "No message entered yet."}
          </p>
          {linkedResourceIds.length > 0 && (
            <p className="mt-3 text-[13px] text-[var(--muted)]">
              Linked resources: {linkedResourceIds.length} selected (students can open them directly from this post)
            </p>
          )}
          {prepPackId && (
            <p className="mt-1 text-[13px] text-[var(--muted)]">
              Linked preparation pack:{" "}
              {publishedPrepPacks.find((p) => p.id === prepPackId)?.title || "Selected Prep Pack"}
            </p>
          )}
        </div>
      ) : (
        <>
          <div>
            <label htmlFor="ann-title" className="block text-[13px] font-medium text-[var(--ink)]">
              Title <span className="text-[var(--error)]">*</span>
            </label>
            <input
              id="ann-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Guest lecture on Friday or Exam revision guide"
              className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
            />
          </div>

          <div>
            <label htmlFor="ann-msg" className="block text-[13px] font-medium text-[var(--ink)]">
              Message <span className="text-[var(--error)]">*</span>
            </label>
            <textarea
              id="ann-msg"
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="State what happened, why it matters, and what students should do..."
              className="mt-1 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--ink)]"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="ann-cat" className="block text-[13px] font-medium text-[var(--ink)]">
                Category
              </label>
              <select
                id="ann-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
              >
                <option value="general">General update</option>
                <option value="material">New material</option>
                <option value="preparation">Class preparation</option>
                <option value="exam">Exam preparation</option>
                <option value="cancellation">Class cancellation</option>
                <option value="rescheduled">Class rescheduled</option>
              </select>
            </div>

            <div className="flex flex-col justify-end gap-2 pb-1">
              <label className="flex items-center gap-2 text-sm text-[var(--ink)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={pinned || priority === "important"}
                  onChange={(e) => {
                    setPinned(e.target.checked);
                    setPriority(e.target.checked ? "important" : "normal");
                  }}
                  className="h-4 w-4 accent-[var(--primary)]"
                />
                <span>Pin as important update</span>
              </label>
              <label className="flex items-center gap-2 text-sm text-[var(--ink)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={requiresAcknowledgement}
                  onChange={(e) => setRequiresAcknowledgement(e.target.checked)}
                  className="h-4 w-4 accent-[var(--primary)]"
                />
                <span>Require student acknowledgement</span>
              </label>
            </div>
          </div>

          {publishedResources.length > 0 && (
            <div className="space-y-2">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="block text-[13px] font-medium text-[var(--ink)]">
                  Link published course materials (optional)
                </span>
                <span className="text-[12px] text-[var(--muted)]">
                  {linkedResourceIds.length} selected
                </span>
              </div>
              <p className="text-[12px] text-[var(--muted)]">
                Students can open the selected materials directly from this announcement.
              </p>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[var(--muted)]"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={resourceSearch}
                    onChange={(e) => setResourceSearch(e.target.value)}
                    placeholder="Filter materials by title or filename..."
                    aria-label="Filter published course materials"
                    className="h-8 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] pl-8 pr-2.5 text-[12px] text-[var(--ink)]"
                  />
                </div>
                <select
                  aria-label="Filter resources by module"
                  value={resourceModuleFilter}
                  onChange={(e) => setResourceModuleFilter(e.target.value)}
                  className="h-8 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-2.5 text-[12px] text-[var(--ink)]"
                >
                  <option value="all">All modules ({publishedResources.length})</option>
                  {courseModules.map((m) => (
                    <option key={m.id} value={m.id}>
                      Week {String(m.number).padStart(2, "0")} · {m.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="max-h-36 overflow-y-auto rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-muted)] p-2 space-y-1">
                {filteredPublishedResources.length === 0 ? (
                  <p className="px-2 py-3 text-center text-[12px] text-[var(--muted)]">
                    No published materials match your filter.
                  </p>
                ) : (
                  filteredPublishedResources.slice(0, 60).map((res) => {
                    const mod = moduleMap.get(res.moduleId);
                    return (
                      <label
                        key={res.id}
                        className="flex items-center justify-between gap-2 rounded px-1.5 py-1 text-[13px] text-[var(--ink)] hover:bg-[var(--surface)] cursor-pointer"
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <input
                            type="checkbox"
                            checked={linkedResourceIds.includes(res.id)}
                            onChange={() => toggleResource(res.id)}
                            className="accent-[var(--primary)]"
                          />
                          <span className="truncate">{res.title}</span>
                        </span>
                        {mod && (
                          <span className="shrink-0 text-[11px] text-[var(--muted)] tabular-nums">
                            Wk {String(mod.number).padStart(2, "0")}
                          </span>
                        )}
                      </label>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {publishedPrepPacks.length > 0 && (
            <div>
              <label htmlFor="ann-prep-pack" className="block text-[13px] font-medium text-[var(--ink)]">
                Link a published Preparation Pack (optional)
              </label>
              <select
                id="ann-prep-pack"
                value={prepPackId}
                onChange={(e) => setPrepPackId(e.target.value)}
                className="mt-1 h-9 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-2.5 text-[13px] text-[var(--ink)]"
              >
                <option value="">None</option>
                {publishedPrepPacks.map((pack) => (
                  <option key={pack.id} value={pack.id}>
                    {pack.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          <label className="flex items-center gap-2 text-[13px] text-[var(--muted)] cursor-pointer">
            <input
              type="checkbox"
              checked={simulateFailure}
              onChange={(e) => setSimulateFailure(e.target.checked)}
              className="h-4 w-4 accent-[var(--primary)]"
            />
            <span>Demo scenario: simulate publication failure (preserves draft)</span>
          </label>
        </>
      )}

      {(() => {
        const hasDateMentions = /\b(due|deadline|exam|monday|tuesday|wednesday|thursday|friday|nov|dec|jan|\d{1,2}:\d{2})\b/i.test(
          `${title} ${message}`
        );
        const health = evaluatePublishingHealth({
          kind: "announcement",
          title,
          instructions: message,
          requiresAcknowledgement,
          hasDateMentions,
          hasLinkedFact: linkedResourceIds.length > 0,
        });
        if (health.healthy) return null;
        return (
          <div className="rounded-[var(--radius-sm)] border border-[var(--correction-border)] bg-[var(--correction-bg)] px-3 py-2 text-[12px] text-[var(--correction)] space-y-0.5">
            <p className="font-semibold">Publishing health check</p>
            {health.warnings.map((w) => (
              <p key={w}>• {w}</p>
            ))}
          </div>
        );
      })()}

      <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[var(--border)] pt-3">
        <Button variant="outline" onClick={onClose} disabled={submitting}>
          Cancel
        </Button>
        <Button
          variant="secondary"
          onClick={() => handleAction("draft")}
          disabled={submitting}
        >
          Save draft
        </Button>
        <Button onClick={() => handleAction("published")} disabled={submitting}>
          {submitting
            ? `Publishing to ${activeCourse?.enrolledCount ?? 200} students...`
            : `Publish to ${activeCourse?.enrolledCount ?? 200} students`}
        </Button>
      </div>
    </div>
  );
}

export function AnnouncementComposerModal({
  open,
  onClose,
  courseId,
  initialDraft = null,
}) {
  const { activeCourse } = useCourseFlow();

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialDraft ? "Edit announcement" : "New announcement"}
      subtitle={`${activeCourse?.code} · Audience: ${activeCourse?.enrolledCount ?? 200} enrolled demo students`}
      maxWidth="max-w-2xl"
    >
      <AnnouncementComposerBody
        key={`${courseId}-${initialDraft?.id || "new"}-${open}`}
        courseId={courseId}
        initialDraft={initialDraft}
        onClose={onClose}
      />
    </Modal>
  );
}
