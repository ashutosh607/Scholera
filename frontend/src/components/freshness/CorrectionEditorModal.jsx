import { useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, CalendarPlus, CheckCircle2, Eye } from "lucide-react";
import { Modal } from "@/components/common/Modal";
import { Button } from "@/components/ui/button";
import { useCourseFlow } from "@/store/useCourseFlow";
import { formatFactDisplayValue, isDateFactKind } from "@/utils/format";
import { CORRECTION_CLASSIFICATIONS } from "@/utils/learningEngine";
import { ImpactPreview } from "./ImpactPreview";
import { FreshnessNotice } from "./FreshnessNotice";

const FACT_KIND_OPTIONS = [
  { value: "deadline", label: "Submission deadline", defaultSuffix: "submission deadline", defaultTime: "11:59 PM IST" },
  { value: "prep_date", label: "Preparation target date", defaultSuffix: "preparation target date", defaultTime: "Before class" },
  { value: "class_date", label: "Class / exam date", defaultSuffix: "class date", defaultTime: "" },
  { value: "time", label: "Class time", defaultSuffix: "schedule time", defaultTime: "" },
  { value: "location", label: "Classroom or location", defaultSuffix: "room / location", defaultTime: "" },
];

function buildDraftAnnouncement(fact, resource, newValue, note, reason) {
  if (!fact) return { title: "", message: "" };
  const oldShort = formatFactDisplayValue(fact, fact.value, true);
  const newShort = newValue ? formatFactDisplayValue(fact, newValue, true) : "updated";
  const resourceShort = resource?.title?.split("—")[0]?.trim() || fact.label;
  const kindWord =
    fact.kind === "deadline"
      ? "deadline"
      : fact.kind === "time"
      ? "time"
      : fact.kind === "location"
      ? "location"
      : "date";

  return {
    title: `${resourceShort} ${kindWord} updated · ${oldShort} → ${newShort}`,
    message: `The ${fact.label.toLowerCase()} has been updated from ${formatFactDisplayValue(
      fact,
      fact.value,
      false
    )} to ${newValue ? formatFactDisplayValue(fact, newValue, false) : "[enter new value]"}${
      fact.timeLabel ? ` (${fact.timeLabel})` : ""
    }. ${note ? note : ""}${reason ? ` Reason: ${reason}` : ""}`.trim(),
  };
}

function AddFactForm({ resource, onClose }) {
  const { addResourceFact } = useCourseFlow();
  const [kind, setKind] = useState("deadline");
  const [label, setLabel] = useState(`${resource.title} submission deadline`);
  const [value, setValue] = useState("");
  const [timeLabel, setTimeLabel] = useState("11:59 PM IST");
  const [page, setPage] = useState("");
  const [error, setError] = useState("");

  const isDate = isDateFactKind(kind);

  const handleKindChange = (nextKind) => {
    setKind(nextKind);
    const meta = FACT_KIND_OPTIONS.find((k) => k.value === nextKind);
    if (meta) {
      setLabel(`${resource.title} ${meta.defaultSuffix}`);
      setTimeLabel(meta.defaultTime);
    }
    setValue("");
    setError("");
  };

  const handleCreate = (e) => {
    e.preventDefault();
    try {
      addResourceFact(resource.id, { kind, label, value, timeLabel, page: page || undefined });
      onClose();
    } catch (err) {
      setError(err.message || "Unable to save course information.");
    }
  };

  return (
    <form onSubmit={handleCreate} className="space-y-4">
      <div className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-muted)] p-3 text-[13px] text-[var(--muted)]">
        <p className="font-medium text-[var(--ink)]">
          Add structured course information (such as a submission deadline, class time, or room) without altering the original file.
        </p>
        <p className="mt-1">
          Once attached, it displays on the module row, Resource Passport, Universal Search, Bookmarks, and linked announcements/Prep Packs.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-[var(--radius-sm)] border border-[var(--error)]/30 bg-[var(--error-bg)] p-3 text-sm text-[var(--error)]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="add-fact-kind" className="block text-[13px] font-medium text-[var(--ink)]">
            Information type
          </label>
          <select
            id="add-fact-kind"
            value={kind}
            onChange={(e) => handleKindChange(e.target.value)}
            className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
          >
            {FACT_KIND_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="add-fact-value" className="block text-[13px] font-medium text-[var(--ink)]">
            {isDate ? "Date" : "Value"} <span className="text-[var(--error)]">*</span>
          </label>
          <input
            id="add-fact-value"
            type={isDate ? "date" : "text"}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={
              kind === "time"
                ? "e.g., 10:30 AM – 11:30 AM"
                : kind === "location"
                ? "e.g., Lecture Hall Complex 201"
                : undefined
            }
            className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
            required
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <label htmlFor="add-fact-label" className="block text-[13px] font-medium text-[var(--ink)]">
            Display label
          </label>
          <input
            id="add-fact-label"
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
            required
          />
        </div>

        <div>
          <label htmlFor="add-fact-time" className="block text-[13px] font-medium text-[var(--muted)]">
            Time / detail (optional)
          </label>
          <input
            id="add-fact-time"
            type="text"
            value={timeLabel}
            onChange={(e) => setTimeLabel(e.target.value)}
            placeholder="e.g., 11:59 PM IST"
            className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
          />
        </div>
      </div>

      <div>
        <label htmlFor="add-fact-page" className="block text-[13px] font-medium text-[var(--muted)]">
          Document page reference (optional)
        </label>
        <input
          id="add-fact-page"
          type="number"
          min={1}
          max={999}
          value={page}
          onChange={(e) => setPage(e.target.value)}
          placeholder="e.g., 2"
          className="mt-1 h-10 w-36 rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
        />
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[var(--border)] pt-3">
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit">
          <CalendarPlus className="h-4 w-4" aria-hidden="true" />
          <span>Save course information</span>
        </Button>
      </div>
    </form>
  );
}

function EditDraftFactForm({ resource, fact, linkPage, onClose }) {
  const { updateDraftFact } = useCourseFlow();
  const [label, setLabel] = useState(fact.label || "");
  const [value, setValue] = useState(fact.value || "");
  const [timeLabel, setTimeLabel] = useState(fact.timeLabel || "");
  const [page, setPage] = useState(linkPage ? String(linkPage) : "");
  const [error, setError] = useState("");
  const isDate = isDateFactKind(fact.kind);

  const handleSave = (e) => {
    e.preventDefault();
    try {
      updateDraftFact(fact.id, { label, value, timeLabel, page: page || "" });
      onClose();
    } catch (err) {
      setError(err.message || "Unable to update draft course information.");
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-4">
      <div className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-muted)] p-3 text-[13px] text-[var(--muted)]">
        <strong className="font-semibold text-[var(--ink)]">
          {resource.title} is currently a Draft.
        </strong>{" "}
        Changes save directly without creating a published student correction announcement.
      </div>

      {error && (
        <p role="alert" className="text-sm font-medium text-[var(--error)]">
          {error}
        </p>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="draft-fact-val" className="block text-[13px] font-medium text-[var(--ink)]">
            {isDate ? "Date" : "Value"}
          </label>
          <input
            id="draft-fact-val"
            type={isDate ? "date" : "text"}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
            required
          />
        </div>
        <div>
          <label htmlFor="draft-fact-time" className="block text-[13px] font-medium text-[var(--muted)]">
            Time / detail (optional)
          </label>
          <input
            id="draft-fact-time"
            type="text"
            value={timeLabel}
            onChange={(e) => setTimeLabel(e.target.value)}
            className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <label htmlFor="draft-fact-label" className="block text-[13px] font-medium text-[var(--ink)]">
            Label
          </label>
          <input
            id="draft-fact-label"
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
            required
          />
        </div>
        <div>
          <label htmlFor="draft-fact-page" className="block text-[13px] font-medium text-[var(--muted)]">
            Page reference
          </label>
          <input
            id="draft-fact-page"
            type="number"
            min={1}
            value={page}
            onChange={(e) => setPage(e.target.value)}
            className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[var(--border)] pt-3">
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit">Save draft information</Button>
      </div>
    </form>
  );
}

function CorrectionEditorBody({ resource, onClose, onPublished }) {
  const {
    getLinkedFactsForEntity,
    calculateFactImpact,
    publishFactCorrection,
    setRole,
  } = useCourseFlow();

  const linkedFacts = useMemo(
    () => (resource ? getLinkedFactsForEntity("resource", resource.id) : []),
    [resource, getLinkedFactsForEntity]
  );

  const primaryFactItem = linkedFacts[0] || null;
  const fact = primaryFactItem?.fact || null;

  const isDate = isDateFactKind(fact?.kind);
  const initialDate = fact ? (fact.value === "2026-11-30" ? "2026-12-03" : fact.value) : "";
  const initialNote = primaryFactItem?.link?.page
    ? `Page ${primaryFactItem.link.page}: follow the revised ${
        fact?.kind === "deadline" ? "deadline" : "course information"
      }.`
    : `Please follow the revised ${
        fact?.kind === "deadline" ? "deadline" : "course information"
      }.`;

  const [newValue, setNewValue] = useState(initialDate);
  const [timeLabel, setTimeLabel] = useState(fact?.timeLabel || "");
  const [pageRef, setPageRef] = useState(
    primaryFactItem?.link?.page ? String(primaryFactItem.link.page) : ""
  );
  const [note, setNote] = useState(initialNote);
  const [reason, setReason] = useState("");
  const [classification, setClassification] = useState("administrative");
  const [customTitle, setCustomTitle] = useState(null);
  const [customMessage, setCustomMessage] = useState(null);
  const [previewAsStudent, setPreviewAsStudent] = useState(false);
  const [previewStamp] = useState(() => new Date().toISOString());
  const [simulateFailure, setSimulateFailure] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const publicationTimer = useRef(null);
  useEffect(() => () => clearTimeout(publicationTimer.current), []);
  const [error, setError] = useState("");
  const [successInfo, setSuccessInfo] = useState(null);
  const [operationId] = useState(() => `op-corr-${Date.now()}`);

  const generatedDraft = useMemo(
    () => buildDraftAnnouncement(fact, resource, newValue, note, reason),
    [fact, resource, newValue, note, reason]
  );

  const announcementTitle = customTitle !== null ? customTitle : generatedDraft.title;
  const announcementMessage = customMessage !== null ? customMessage : generatedDraft.message;

  const impact = useMemo(
    () => (fact ? calculateFactImpact(fact.id) : null),
    [fact, calculateFactImpact]
  );

  const handlePublish = (e) => {
    e.preventDefault();
    if (!fact || submitting) return;

    const trimmedVal = String(newValue || "").trim();
    if (!trimmedVal) {
      setError(`Please enter a new ${isDate ? "date" : "value"}.`);
      return;
    }
    if (trimmedVal === fact.value) {
      setError(`The new ${isDate ? "date" : "value"} must differ from the current value.`);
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

    publicationTimer.current = setTimeout(() => {
      if (simulateFailure) {
        setSubmitting(false);
        setError(
          "Publication failed due to a simulated network error. Authoritative dates remain unchanged and your edits are preserved so you can retry."
        );
        return;
      }

      try {
        const res = publishFactCorrection({
          factId: fact.id,
          newValue: trimmedVal,
          timeLabel,
          page: pageRef || undefined,
          note,
          reason,
          classification,
          announcementTitle,
          announcementMessage,
          operationId,
        });
        setSubmitting(false);
        setSuccessInfo(res);
        onPublished?.(res);
      } catch (err) {
        setSubmitting(false);
        setError(err.message || "Failed to publish correction.");
      }
    }, 260);
  };

  if (!resource) return null;

  if (!fact) {
    return <AddFactForm resource={resource} onClose={onClose} />;
  }

  if (resource.status === "draft") {
    return (
      <EditDraftFactForm
        resource={resource}
        fact={fact}
        linkPage={primaryFactItem?.link?.page}
        onClose={onClose}
      />
    );
  }

  if (successInfo) {
    return (
      <div className="space-y-4">
        <div
          role="status"
          aria-live="polite"
          className="rounded-[var(--radius-md)] border border-[var(--success)]/30 bg-[var(--success-bg)] p-4 text-sm text-[var(--ink)]"
        >
          <div className="flex items-center gap-2 font-semibold text-[var(--success)]">
            <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            <span>Correction and companion announcement published</span>
          </div>
          <p className="mt-2">
            <strong>{fact.label}</strong> is now{" "}
            <strong className="text-[var(--primary)]">
              {formatFactDisplayValue(fact, newValue, false)}
            </strong>{" "}
            (Revision {successInfo.revision}). All linked module rows, search results, Prep Packs, and historical announcement notices now reflect this update.
          </p>
          <p className="mt-2 text-[13px] text-[var(--muted)]">
            Initial correction acknowledgements: 0 of 200 simulated students · Pre-correction file downloads are tracked in Class readiness → Corrections.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5">
          <Button
            variant="outline"
            onClick={() => {
              setRole("student");
              onClose();
            }}
          >
            <Eye className="h-4 w-4" aria-hidden="true" />
            <span>View as student</span>
          </Button>
          <Button onClick={onClose}>Done</Button>
        </div>
      </div>
    );
  }

  return (
    <form id="correction-editor-form" onSubmit={handlePublish} className="space-y-4">
      <p className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-[13px] text-[var(--muted)]">
        Correct academic information such as deadlines, class times, or locations without replacing the original file.
      </p>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-[var(--radius-sm)] border border-[var(--error)]/30 bg-[var(--error-bg)] p-3 text-sm text-[var(--error)]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)] p-3.5">
        <div className="text-[13px] font-semibold text-[var(--muted)]">Course fact</div>
        <div className="mt-0.5 text-[15px] font-semibold text-[var(--ink)]">{fact.label}</div>

        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <span className="block text-[13px] font-medium text-[var(--muted)]">
              Current authoritative value
            </span>
            <div className="mt-1 flex h-10 items-center rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface)] px-3 text-sm font-medium text-[var(--ink)] tabular-nums">
              {formatFactDisplayValue(fact, fact.value, false)}
              {fact.timeLabel ? ` · ${fact.timeLabel}` : ""}
            </div>
          </div>
          <div>
            <label
              htmlFor="correction-new-date"
              className="block text-[13px] font-medium text-[var(--ink)]"
            >
              {isDate ? "New deadline date" : "New value"}
            </label>
            <input
              id="correction-new-date"
              type={isDate ? "date" : "text"}
              value={newValue}
              onChange={(e) => setNewValue(e.target.value)}
              className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
              required
            />
          </div>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label
              htmlFor="correction-note"
              className="block text-[13px] font-medium text-[var(--ink)]"
            >
              Correction note (shown above document)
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
              htmlFor="correction-page-ref"
              className="block text-[13px] font-medium text-[var(--muted)]"
            >
              Original page (opt.)
            </label>
            <input
              id="correction-page-ref"
              type="number"
              min={1}
              value={pageRef}
              onChange={(e) => setPageRef(e.target.value)}
              placeholder="e.g., 2"
              className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
            />
          </div>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="correction-reason"
              className="block text-[13px] font-medium text-[var(--muted)]"
            >
              Reason (optional)
            </label>
            <input
              id="correction-reason"
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g., Additional time provided to complete the lab."
              className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
            />
          </div>
          <div>
            <label
              htmlFor="correction-time-label"
              className="block text-[13px] font-medium text-[var(--muted)]"
            >
              Time detail (optional)
            </label>
            <input
              id="correction-time-label"
              type="text"
              value={timeLabel}
              onChange={(e) => setTimeLabel(e.target.value)}
              className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
            />
          </div>
        </div>
      </div>

      <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-3.5 space-y-2">
        <label
          htmlFor="correction-classification"
          className="block text-[13px] font-semibold text-[var(--ink)]"
        >
          Knowledge Freshness classification
        </label>
        <select
          id="correction-classification"
          value={classification}
          onChange={(e) => setClassification(e.target.value)}
          className="h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
        >
          {CORRECTION_CLASSIFICATIONS.map((opt) => (
            <option key={opt.key} value={opt.key}>
              {opt.label}
            </option>
          ))}
        </select>
        <p className="text-[12px] text-[var(--muted)]">
          {CORRECTION_CLASSIFICATIONS.find((c) => c.key === classification)?.description}
        </p>
      </div>

      <ImpactPreview impact={impact} />

      <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-[13px] font-semibold text-[var(--ink)]">
              Drafted from your change
            </span>
            <p className="text-[13px] text-[var(--muted)]">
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
              fact={{ ...fact, value: newValue || fact.value, timeLabel, revision: fact.revision + 1 }}
              latestChange={{
                oldValue: fact.value,
                newValue: newValue || fact.value,
                revision: fact.revision + 1,
                note,
                reason,
                actorId: "Prof. Sharma",
                publishedAt: previewStamp,
              }}
              page={pageRef ? Number(pageRef) : primaryFactItem?.link?.page}
            />
            <div className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-muted)] p-3">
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
                className="block text-[13px] font-medium text-[var(--ink)]"
              >
                Announcement title
              </label>
              <input
                id="corr-ann-title"
                type="text"
                value={announcementTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
              />
            </div>
            <div>
              <label
                htmlFor="corr-ann-msg"
                className="block text-[13px] font-medium text-[var(--ink)]"
              >
                Explanation
              </label>
              <textarea
                id="corr-ann-msg"
                rows={3}
                value={announcementMessage}
                onChange={(e) => setCustomMessage(e.target.value)}
                className="mt-1 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--ink)]"
              />
            </div>
          </div>
        )}
      </div>

      <label className="flex items-center gap-2 text-[13px] text-[var(--muted)] cursor-pointer">
        <input
          type="checkbox"
          checked={simulateFailure}
          onChange={(e) => setSimulateFailure(e.target.checked)}
          className="h-4 w-4 accent-[var(--primary)]"
        />
        <span>Demo scenario: simulate publication failure (preserves draft)</span>
      </label>

      <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[var(--border)] pt-3">
        <Button variant="outline" onClick={onClose} disabled={submitting}>
          Cancel
        </Button>
        <Button type="submit" disabled={submitting}>
          {submitting ? "Publishing correction..." : "Publish correction and announcement"}
        </Button>
      </div>
    </form>
  );
}

export function CorrectionEditorModal({ open, onClose, resource, onPublished }) {
  const { getLinkedFactsForEntity } = useCourseFlow();
  const hasLinkedFact = resource ? getLinkedFactsForEntity("resource", resource.id).length > 0 : false;
  const title = !resource
    ? "Course information"
    : !hasLinkedFact
    ? "Add course information"
    : resource.status === "draft"
    ? "Edit draft course information"
    : "Correct course information";

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      subtitle={resource ? `${resource.title} (${resource.originalFilename})` : ""}
      maxWidth="max-w-2xl"
    >
      <CorrectionEditorBody
        key={`${resource?.id || "none"}-${hasLinkedFact}-${open}`}
        resource={resource}
        onClose={onClose}
        onPublished={onPublished}
      />
    </Modal>
  );
}
