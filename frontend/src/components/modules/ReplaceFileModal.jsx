import { useState } from "react";
import { Upload } from "lucide-react";
import { Modal } from "@/components/common/Modal";
import { Button } from "@/components/ui/button";
import { saveFileBlob } from "@/services/fileStorage";
import { detectFileFormat, formatFileSize } from "@/utils/format";

function ReplaceFileBody({ resource, onConfirmReplace, onClose }) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [versionNote, setVersionNote] = useState("");
  const [notifyStudents, setNotifyStudents] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const detectedFormat = selectedFile ? detectFileFormat(selectedFile.name, selectedFile.type) : null;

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
      onConfirmReplace(resource.id, {
        originalFilename: selectedFile.name,
        formatKey: detectedFormat?.key,
        mimeType: selectedFile.type || undefined,
        size: formatFileSize(selectedFile.size),
        sizeBytes: selectedFile.size,
        versionNote: versionNote.trim() || `Replaced file with ${selectedFile.name}`,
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
          Upload a newer version while keeping the existing resource links, bookmarks, and preparation packs connected.
        </p>
        <p>
          <strong className="font-medium text-[var(--ink)]">Replace file</strong> changes the actual file and preserves student completion history (showing &ldquo;Updated since you completed this material&rdquo;). Use <strong className="font-medium text-[var(--ink)]">Edit deadline / Correct course info</strong> to change dates or timings without replacing the file. Note: prior file binaries are not archived for download.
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
          className="mt-1.5 flex cursor-pointer items-center justify-center gap-2 rounded-[var(--radius-md)] border border-dashed border-[var(--border-control)] bg-[var(--surface-muted)] px-4 py-6 text-sm text-[var(--ink)] hover:bg-[var(--selected)]"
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
        <label htmlFor="replace-note" className="block text-[13px] font-medium text-[var(--ink)]">
          What changed? (optional)
        </label>
        <input
          id="replace-note"
          type="text"
          value={versionNote}
          onChange={(e) => setVersionNote(e.target.value)}
          placeholder="e.g., Fixed diagram on page 6"
          className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
        />
      </div>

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
      maxWidth="max-w-lg"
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
