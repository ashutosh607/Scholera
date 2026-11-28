import { useEffect, useMemo, useState } from "react";
import { AlertCircle, CheckCircle2, Eye } from "lucide-react";
import { Modal } from "@/components/common/Modal";
import { Button } from "@/components/ui/button";
import { useCourseFlow } from "@/store/CourseFlowContext";
import { formatFactDate, formatShortDate } from "@/utils/format";
import { ImpactPreview } from "./ImpactPreview";
import { FreshnessNotice } from "./FreshnessNotice";

export function CorrectionEditorModal({ open, onClose, resource }) {
  const {
    getLinkedFactsForEntity,
    calculateFactImpact,
    publishFactCorrection,
  } = useCourseFlow();

  const linkedFacts = useMemo(() => {
    if (!resource) return [];
    return getLinkedFactsForEntity("resource", resource.id);
  }, [resource, getLinkedFactsForEntity]);

  const primaryFactItem = linkedFacts[0] || null;
  const fact = primaryFactItem?.fact || null;

  const [newValue, setNewValue] = useState("");
  const [note, setNote] = useState("");
  const [reason, setReason] = useState("");
  const [announcementTitle, setAnnouncementTitle] = useState("");
  const [announcementMessage, setAnnouncementMessage] = useState("");
  const [hasEditedMessage, setHasEditedMessage] = useState(false);
  const [previewAsStudent, setPreviewAsStudent] = useState(false);
  const [simulateFailure, setSimulateFailure] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successInfo, setSuccessInfo] = useState(null);
  const [operationId, setOperationId] = useState(() => `op-corr-${Date.now()}`);

  useEffect(() => {
    if (open && fact) {
      // Default suggested date: if currently 2026-11-30, suggest 2026-12-03 for easy demo, else empty
      const defaultDate = fact.value === "2026-11-30" ? "2026-12-03" : fact.value;
      setNewValue(defaultDate);
      setNote(
        primaryFactItem?.link?.page
          ? `Page ${primaryFactItem.link.page}: follow the revised deadline.`
          : "Please follow the revised deadline."
      );
      setReason("");
      setHasEditedMessage(false);
      setPreviewAsStudent(false);
      setSimulateFailure(false);
      setSubmitting(false);
      setError("");
      setSuccessInfo(null);
      setOperationId(`op-corr-${Date.now()}`);
    }
  }, [open, fact?.id]);

  // Template-generated draft wording (explicitly not AI)
  useEffect(() => {
    if (!fact || hasEditedMessage) return;
    const oldShort = formatShortDate(fact.value);
    const newShort = newValue ? formatShortDate(newValue) : "new date";
    const resourceShort = resource?.title?.split("—")[0]?.trim() || fact.label;
    setAnnouncementTitle(`${resourceShort} deadline updated · ${oldShort} → ${newShort}`);
    setAnnouncementMessage(
      `The ${fact.label.toLowerCase()} has been updated from ${formatFactDate(
        fact.value
      )} to ${newValue ? formatFactDate(newValue) : "[select date]"}${
        fact.timeLabel ? ` (${fact.timeLabel})` : ""
      }. ${note ? note : ""}${reason ? ` Reason: ${reason}` : ""}`.trim()
    );
  }, [fact, newValue, note, reason, resource?.title, hasEditedMessage]);

  const impact = useMemo(
    () => (fact ? calculateFactImpact(fact.id) : null),
    [fact, calculateFactImpact]
  );

  const handlePublish = (e) => {
    e.preventDefault();
    if (!fact || submitting) return;

    if (!newValue) {
      setError("Please choose a new date.");
      return;
    }
    if (newValue === fact.value) {
      setError("The new date must be different from the current value.");
      return;
    }
    if (!note.trim()) {
      setError("Please enter a short correction note for students.");
      return;
    }
    if (!announcementTitle.trim() || !announcementMessage.trim()) {
      setError("Please provide both an announcement title and message.");
      return;
    }

    setError("");
    setSubmitting(true);

    setTimeout(() => {
      if (simulateFailure) {
        setSubmitting(false);
        setError(
          "Publication failed due to a simulated network interruption. Your draft is preserved and no student-facing values were changed."
        );
        return;
      }

      try {
        const res = publishFactCorrection({
          factId: fact.id,
          newValue,
          note,
          reason,
          announcementTitle,
          announcementMessage,
          operationId,
        });
        setSubmitting(false);
        setSuccessInfo(res);
      } catch (err) {
        setSubmitting(false);
        setError(err.message || "Unable to publish correction.");
      }
    }, 280);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Correct course information"
      subtitle={resource ? `${resource.title} (${resource.originalFilename})` : ""}
      maxWidth="max-w-2xl"
      footer={
        successInfo ? (
          <Button onClick={onClose}>Done</Button>
        ) : (
          <>
            <Button variant="outline" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="correction-editor-form"
              disabled={submitting || !fact}
            >
              {submitting ? "Publishing correction..." : "Publish correction and announcement"}
            </Button>
          </>
        )
      }
    >
      {!fact ? (
        <p className="text-sm text-[var(--muted)]">
          This resource has no linked course fact yet. Deadline facts are currently linked to Lab 7.
        </p>
      ) : successInfo ? (
        <div
          role="status"
          aria-live="polite"
          className="rounded-[var(--radius-md)] border border-[var(--teal)]/30 bg-[var(--sage)] p-4 text-sm text-[var(--ink)]"
        >
          <div className="flex items-center gap-2 font-semibold text-[var(--teal)]">
            <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            <span>Correction and companion announcement published</span>
          </div>
          <p className="mt-2">
            <strong>{fact.label}</strong> is now{" "}
            <strong className="text-[var(--teal)]">{formatFactDate(newValue)}</strong> (Revision{" "}
            {successInfo.revision}). All linked module rows, search results, Prep Packs, and historical announcement notices now reflect this update.
          </p>
        </div>
      ) : (
        <form id="correction-editor-form" onSubmit={handlePublish} className="space-y-4">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-[var(--radius-sm)] border border-[var(--error)]/30 bg-[var(--error-bg)] p-3 text-sm text-[var(--error)]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {/* Fact & date inputs */}
          <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--canvas)]/60 p-3.5">
            <div className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
              Course fact
            </div>
            <div className="mt-0.5 text-[15px] font-semibold text-[var(--ink)]">{fact.label}</div>

            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <span className="block text-xs font-medium text-[var(--muted)]">
                  Previous value
                </span>
                <div className="mt-1 flex h-10 items-center rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-muted)] px-3 text-sm font-medium text-[var(--ink)]">
                  {formatFactDate(fact.value)}
                  {fact.timeLabel ? ` · ${fact.timeLabel}` : ""}
                </div>
              </div>
              <div>
                <label
                  htmlFor="correction-new-date"
                  className="block text-xs font-medium text-[var(--ink)]"
                >
                  New deadline date
                </label>
                <input
                  id="correction-new-date"
                  type="date"
                  value={newValue}
                  onChange={(e) => setNewValue(e.target.value)}
                  className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
                  required
                />
              </div>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="correction-note"
                  className="block text-xs font-medium text-[var(--ink)]"
                >
                  Correction note (shown above PDF)
                </label>
                <input
                  id="correction-note"
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g., Page 2: follow the revised deadline."
                  className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
                  required
                />
              </div>
              <div>
                <label
                  htmlFor="correction-reason"
                  className="block text-xs font-medium text-[var(--muted)]"
                >
                  Reason (optional)
                </label>
                <input
                  id="correction-reason"
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g., Additional time for the lab."
                  className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
                />
              </div>
            </div>
          </div>

          {/* Calculated Impact Preview */}
          <ImpactPreview impact={impact} />

          {/* Template-generated announcement draft */}
          <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
                  Drafted from your change
                </span>
                <p className="text-xs text-[var(--muted)]">
                  Template-generated companion announcement (editable before publishing)
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setPreviewAsStudent((v) => !v)}
              >
                <Eye className="h-4 w-4" aria-hidden="true" />
                <span>{previewAsStudent ? "Edit draft" : "Preview as student"}</span>
              </Button>
            </div>

            {previewAsStudent ? (
              <div className="mt-3 space-y-3">
                <FreshnessNotice
                  variant="slip"
                  fact={{ ...fact, value: newValue || fact.value, revision: fact.revision + 1 }}
                  latestChange={{
                    oldValue: fact.value,
                    newValue: newValue || fact.value,
                    revision: fact.revision + 1,
                    note,
                    actorId: "Prof. Sharma",
                    publishedAt: new Date().toISOString(),
                  }}
                  page={primaryFactItem?.link?.page}
                />
                <div className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--canvas)]/50 p-3">
                  <div className="text-sm font-semibold text-[var(--ink)]">
                    {announcementTitle}
                  </div>
                  <p className="mt-1 text-sm text-[var(--muted)]">{announcementMessage}</p>
                </div>
              </div>
            ) : (
              <div className="mt-3 space-y-2.5">
                <div>
                  <label
                    htmlFor="corr-ann-title"
                    className="block text-xs font-medium text-[var(--ink)]"
                  >
                    Announcement title
                  </label>
                  <input
                    id="corr-ann-title"
                    type="text"
                    value={announcementTitle}
                    onChange={(e) => {
                      setHasEditedMessage(true);
                      setAnnouncementTitle(e.target.value);
                    }}
                    className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="corr-ann-msg"
                    className="block text-xs font-medium text-[var(--ink)]"
                  >
                    Explanation
                  </label>
                  <textarea
                    id="corr-ann-msg"
                    rows={3}
                    value={announcementMessage}
                    onChange={(e) => {
                      setHasEditedMessage(true);
                      setAnnouncementMessage(e.target.value);
                    }}
                    className="mt-1 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--ink)]"
                  />
                </div>
              </div>
            )}
          </div>

          <label className="flex items-center gap-2 text-xs text-[var(--muted)] cursor-pointer">
            <input
              type="checkbox"
              checked={simulateFailure}
              onChange={(e) => setSimulateFailure(e.target.checked)}
              className="h-4 w-4 accent-[var(--primary)]"
            />
            <span>Simulate publication failure (to test draft preservation &amp; retry)</span>
          </label>
        </form>
      )}
    </Modal>
  );
}
