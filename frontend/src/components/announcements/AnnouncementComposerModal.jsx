import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Eye, Users } from "lucide-react";
import { Modal } from "@/components/common/Modal";
import { Button } from "@/components/ui/button";
import { useCourseFlow } from "@/store/CourseFlowContext";

export function AnnouncementComposerModal({
  open,
  onClose,
  courseId,
  initialDraft = null,
}) {
  const { state, activeCourse, saveOrPublishAnnouncement } = useCourseFlow();

  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [category, setCategory] = useState("general");
  const [priority, setPriority] = useState("normal");
  const [pinned, setPinned] = useState(false);
  const [requiresAcknowledgement, setRequiresAcknowledgement] = useState(false);
  const [linkedResourceIds, setLinkedResourceIds] = useState([]);
  const [previewMode, setPreviewMode] = useState(false);
  const [simulateFailure, setSimulateFailure] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [publishedSuccess, setPublishedSuccess] = useState(null);
  const [operationId, setOperationId] = useState(() => `op-ann-${Date.now()}`);

  const publishedResources = state.resources.filter(
    (r) => r.courseId === courseId && r.status === "published"
  );

  useEffect(() => {
    if (!open) return;
    if (initialDraft) {
      setTitle(initialDraft.title || "");
      setMessage(initialDraft.message || "");
      setCategory(initialDraft.category || "general");
      setPriority(initialDraft.priority || "normal");
      setPinned(Boolean(initialDraft.pinned));
      setRequiresAcknowledgement(Boolean(initialDraft.requiresAcknowledgement));
      setLinkedResourceIds(initialDraft.linkedResourceIds || []);
    } else {
      setTitle("");
      setMessage("");
      setCategory("general");
      setPriority("normal");
      setPinned(false);
      setRequiresAcknowledgement(false);
      setLinkedResourceIds([]);
    }
    setPreviewMode(false);
    setSimulateFailure(false);
    setSubmitting(false);
    setError("");
    setPublishedSuccess(null);
    setOperationId(`op-ann-${Date.now()}`);
  }, [open, initialDraft]);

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

    setTimeout(() => {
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
          status,
        },
        status === "published" ? operationId : undefined
      );

      setSubmitting(false);
      setPublishedSuccess({ status });
    }, 260);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialDraft ? "Edit announcement" : "New announcement"}
      subtitle={`${activeCourse?.code} · Audience: ${activeCourse?.enrolledCount || 200} enrolled demo students`}
      maxWidth="max-w-2xl"
      footer={
        publishedSuccess ? (
          <Button onClick={onClose}>Done</Button>
        ) : (
          <>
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
            <Button
              onClick={() => handleAction("published")}
              disabled={submitting}
            >
              {submitting
                ? "Publishing..."
                : `Publish to ${activeCourse?.enrolledCount || 200} students`}
            </Button>
          </>
        )
      }
    >
      {publishedSuccess ? (
        <div
          role="status"
          aria-live="polite"
          className="rounded-[var(--radius-md)] border border-[var(--teal)]/30 bg-[var(--sage)] p-4 text-sm text-[var(--ink)]"
        >
          <div className="flex items-center gap-2 font-semibold text-[var(--teal)]">
            <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            <span>
              {publishedSuccess.status === "draft"
                ? "Announcement saved as draft"
                : `Announcement published to ${activeCourse?.enrolledCount || 200} demo students`}
            </span>
          </div>
          <p className="mt-1.5 text-[var(--muted)]">
            {publishedSuccess.status === "draft"
              ? "Students cannot see drafts until published."
              : "Students can now read it in Announcements and open linked resources."}
          </p>
        </div>
      ) : (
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
            <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--teal)]">
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {activeCourse?.enrolledCount || 200} students with access (demo simulation)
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
            <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--canvas)]/60 p-4">
              <span className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
                Student preview
              </span>
              <h3 className="mt-2 font-editorial text-lg font-semibold text-[var(--ink)]">
                {title || "Untitled announcement"}
              </h3>
              <p className="mt-1.5 whitespace-pre-line text-sm text-[var(--ink)]">
                {message || "No message entered yet."}
              </p>
              {linkedResourceIds.length > 0 && (
                <p className="mt-3 text-xs text-[var(--muted)]">
                  Linked resources: {linkedResourceIds.length} selected
                </p>
              )}
            </div>
          ) : (
            <>
              <div>
                <label htmlFor="ann-title" className="block text-xs font-medium text-[var(--ink)]">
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
                <label htmlFor="ann-msg" className="block text-xs font-medium text-[var(--ink)]">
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
                  <label htmlFor="ann-cat" className="block text-xs font-medium text-[var(--ink)]">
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
                <div>
                  <span className="block text-xs font-medium text-[var(--ink)]">
                    Link published course resources (optional)
                  </span>
                  <div className="mt-1.5 max-h-32 overflow-y-auto rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--canvas)]/60 p-2 space-y-1">
                    {publishedResources.slice(0, 24).map((res) => (
                      <label
                        key={res.id}
                        className="flex items-center gap-2 rounded px-1.5 py-1 text-xs text-[var(--ink)] hover:bg-[var(--surface)] cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={linkedResourceIds.includes(res.id)}
                          onChange={() => toggleResource(res.id)}
                          className="accent-[var(--primary)]"
                        />
                        <span className="truncate">{res.title}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <label className="flex items-center gap-2 text-xs text-[var(--muted)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={simulateFailure}
                  onChange={(e) => setSimulateFailure(e.target.checked)}
                  className="h-4 w-4 accent-[var(--primary)]"
                />
                <span>Simulate publication failure (to test draft preservation)</span>
              </label>
            </>
          )}
        </div>
      )}
    </Modal>
  );
}
