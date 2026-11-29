import { useState } from "react";
import { Upload } from "lucide-react";
import { Modal } from "@/components/common/Modal";
import { Button } from "@/components/ui/button";
import { saveFileBlob } from "@/services/fileStorage";
import { detectFileFormat, formatFileSize } from "@/utils/format";
import {
  REVISION_CHANGE_TYPES,
  getAnchorGuideForFormat,
  parseChangedSectionsInput,
} from "@/utils/learningRepair";

function ReplaceFileBody({ resource, onConfirmReplace, onClose }) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [changeType, setChangeType] = useState("academic");
  const [versionNote, setVersionNote] = useState("");
  const [changedSectionsText, setChangedSectionsText] = useState("");
  const [estimatedReviewMinutes, setEstimatedReviewMinutes] = useState(6);
  const [reviewRequired, setReviewRequired] = useState(true);
  const [reviewInstructions, setReviewInstructions] = useState("");
  const [notifyStudents, setNotifyStudents] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const detectedFormat = selectedFile ? detectFileFormat(selectedFile.name, selectedFile.type) : null;
  const effectiveFormatKey = detectedFormat?.key || resource.formatKey || resource.fileType || "pdf";
  const anchorGuide = getAnchorGuideForFormat(effectiveFormatKey);

  const handleChangeType = (nextType) => {
    setChangeType(nextType);
    const meta = REVISION_CHANGE_TYPES.find((t) => t.key === nextType);
    if (meta) {
      setReviewRequired(meta.defaultReviewRequired);
      if (nextType === "minor") setEstimatedReviewMinutes(2);
      else if (nextType === "academic") setEstimatedReviewMinutes(6);
      else setEstimatedReviewMinutes(15);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      setError("Please select a replacement file.");
      return;
    }
    setSaving(true);
    setError("");

    try {
      await saveFileBlob(resource.id, selectedFile);
      const parsedSections = parseChangedSectionsInput(changedSectionsText);
      const trimmedSummary = versionNote.trim() || `Replaced file with ${selectedFile.name}`;

      onConfirmReplace(resource.id, {
        originalFilename: selectedFile.name,
        formatKey: detectedFormat?.key,
        mimeType: selectedFile.type || undefined,
        size: formatFileSize(selectedFile.size),
        sizeBytes: selectedFile.size,
        versionNote: trimmedSummary,
        changeType,
        changeSummary: trimmedSummary,
        changedSections: parsedSections,
        estimatedReviewMinutes: Number(estimatedReviewMinutes || 0),
        reviewRequired,
        reviewInstructions: reviewInstructions.trim(),
        hasLocalBlob: true,
        notifyStudents,
      });
      onClose();
    } catch (err) {
      setError(err.message || "Failed to store replacement file.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form id="replace-file-form" onSubmit={handleSubmit} className="space-y-4">
      <div className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-muted)] p-3 text-[13px] text-[var(--muted)] space-y-1">
        <p className="text-[var(--ink)] font-medium">
          Upload a newer version while keeping resource links, bookmarks, and student completion history intact.
        </p>
        <p>
          Need to update a date, deadline, venue, or timing instead? Use{" "}
          <strong className="font-medium text-[var(--ink)]">Correct course info</strong> so all linked places stay synchronized.
        </p>
      </div>

      <div className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[13px]">
        <span className="text-[var(--muted)]">Current file: </span>
        <span className="font-medium text-[var(--ink)] break-all">{resource.originalFilename}</span>
        <span className="text-[var(--muted)]"> · Version {resource.version}</span>
      </div>

      {error && (
        <p role="alert" className="text-sm font-medium text-[var(--error)]">
          {error}
        </p>
      )}

      <div>
        <label htmlFor="replace-file-input" className="block text-[13px] font-medium text-[var(--ink)]">
          Select replacement file
        </label>
        <label
          htmlFor="replace-file-input"
          className="mt-1.5 flex cursor-pointer items-center justify-center gap-2 rounded-[var(--radius-md)] border border-dashed border-[var(--border-control)] bg-[var(--surface-muted)] px-4 py-5 text-sm text-[var(--ink)] hover:bg-[var(--selected)]"
        >
          <Upload className="h-4 w-4 text-[var(--primary)]" aria-hidden="true" />
          <span>
            {selectedFile
              ? `${selectedFile.name} (${detectedFormat?.label || "File"} · ${formatFileSize(selectedFile.size)})`
              : "Browse computer for replacement file"}
          </span>
        </label>
        <input
          id="replace-file-input"
          type="file"
          className="sr-only"
          onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
        />
      </div>

      <div>
        <p className="text-[13px] font-medium text-[var(--ink)]">What changed in this version?</p>
        <div className="mt-1.5 grid gap-2 sm:grid-cols-3">
          {REVISION_CHANGE_TYPES.map((option) => {
            const active = changeType === option.key;
            return (
              <label
                key={option.key}
                className={`cursor-pointer rounded-[var(--radius-sm)] border p-2.5 text-left transition-colors ${
                  active
                    ? "border-[var(--primary)] bg-[var(--selected)]"
                    : "border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-muted)]"
                }`}
              >
                <input
                  type="radio"
                  name="revision-change-type"
                  value={option.key}
                  checked={active}
                  onChange={() => handleChangeType(option.key)}
                  className="sr-only"
                />
                <span className="block text-[13px] font-semibold text-[var(--ink)]">{option.label}</span>
                <span className="mt-0.5 block text-[12px] leading-snug text-[var(--muted)]">
                  {option.description}
                </span>
              </label>
            );
          })}
        </div>
      </div>

      <div>
        <label htmlFor="replace-note" className="block text-[13px] font-medium text-[var(--ink)]">
          Summary of what changed
        </label>
        <input
          id="replace-note"
          type="text"
          value={versionNote}
          onChange={(e) => setVersionNote(e.target.value)}
          placeholder="e.g., Added worked left-right double rotation diagram and height proof"
          className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
        />
      </div>

      {changeType !== "minor" && (
        <div className="space-y-3 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-subtle)] p-3.5">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label htmlFor="replace-changed-sections" className="block text-[13px] font-medium text-[var(--ink)]">
                {anchorGuide.label}
              </label>
              <input
                id="replace-changed-sections"
                type="text"
                value={changedSectionsText}
                onChange={(e) => setChangedSectionsText(e.target.value)}
                placeholder={anchorGuide.placeholder}
                className="mt-1 h-9 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
              />
              <p className="mt-1 text-[11px] text-[var(--muted)]">
                Separate multiple {anchorGuide.shortNoun} with commas.
              </p>
            </div>
            <div>
              <label htmlFor="replace-review-minutes" className="block text-[13px] font-medium text-[var(--ink)]">
                Est. review time (min)
              </label>
              <input
                id="replace-review-minutes"
                type="number"
                min={1}
                max={180}
                value={estimatedReviewMinutes}
                onChange={(e) => setEstimatedReviewMinutes(e.target.value)}
                className="mt-1 h-9 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)] tabular-nums"
              />
            </div>
          </div>

          <div>
            <label htmlFor="replace-review-instructions" className="block text-[13px] font-medium text-[var(--ink)]">
              Targeted review note for earlier completers (optional)
            </label>
            <input
              id="replace-review-instructions"
              type="text"
              value={reviewInstructions}
              onChange={(e) => setReviewInstructions(e.target.value)}
              placeholder="e.g., Re-read Page 6 before attempting Lab 7 rotations."
              className="mt-1 h-9 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
            />
          </div>

          <label className="flex items-center gap-2 text-[13px] text-[var(--ink)] cursor-pointer">
            <input
              type="checkbox"
              checked={reviewRequired}
              onChange={(e) => setReviewRequired(e.target.checked)}
              className="h-4 w-4 accent-[var(--primary)]"
            />
            <span>Ask students who already completed this material to review the updated sections</span>
          </label>
        </div>
      )}

      <label className="flex items-center gap-2 text-sm text-[var(--ink)] cursor-pointer">
        <input
          type="checkbox"
          checked={notifyStudents}
          onChange={(e) => setNotifyStudents(e.target.checked)}
          className="h-4 w-4 accent-[var(--primary)]"
        />
        <span>Publish a material update announcement to students</span>
      </label>

      <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[var(--border)] pt-3">
        <Button variant="outline" onClick={onClose} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" disabled={saving}>
          {saving ? "Uploading..." : `Publish Version ${resource.version + 1}`}
        </Button>
      </div>
    </form>
  );
}

export function ReplaceFileModal({ open, onClose, resource, onConfirmReplace }) {
  if (!resource) return null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Replace file"
      subtitle={`${resource.title} · Currently Version ${resource.version}`}
      maxWidth="max-w-xl"
    >
      <ReplaceFileBody
        key={`${resource.id}-${open}`}
        resource={resource}
        onConfirmReplace={onConfirmReplace}
        onClose={onClose}
      />
    </Modal>
  );
}
