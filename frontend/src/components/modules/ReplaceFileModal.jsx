import { useEffect, useState } from "react";
import { Upload } from "lucide-react";
import { Modal } from "@/components/common/Modal";
import { Button } from "@/components/ui/button";
import { saveFileBlob } from "@/services/fileStorage";
import { formatFileSize } from "@/utils/format";

export function ReplaceFileModal({ open, onClose, resource, onConfirmReplace }) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [versionNote, setVersionNote] = useState("");
  const [notifyStudents, setNotifyStudents] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setSelectedFile(null);
    setVersionNote("");
    setNotifyStudents(true);
    setSaving(false);
    setError("");
  }, [open, resource?.id]);

  if (!resource) return null;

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
    <Modal
      open={open}
      onClose={onClose}
      title="Replace file"
      subtitle={`${resource.title} · Currently Version ${resource.version}`}
      maxWidth="max-w-lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="replace-file-form" disabled={saving}>
            {saving ? "Uploading..." : `Publish Version ${resource.version + 1}`}
          </Button>
        </>
      }
    >
      <form id="replace-file-form" onSubmit={handleSubmit} className="space-y-4">
        <p className="text-sm text-[var(--muted)]">
          The resource ID stays the same so existing announcement and Prep Pack links continue working. Students who opened Version {resource.version} will see that Version {resource.version + 1} is available.
        </p>

        {error && (
          <p role="alert" className="text-sm font-medium text-[var(--error)]">
            {error}
          </p>
        )}

        <div>
          <label htmlFor="replace-file-input" className="block text-xs font-medium text-[var(--ink)]">
            Select corrected file
          </label>
          <label
            htmlFor="replace-file-input"
            className="mt-1.5 flex cursor-pointer items-center justify-center gap-2 rounded-[var(--radius-md)] border border-dashed border-[var(--border-control)] bg-[var(--canvas)] px-4 py-6 text-sm text-[var(--ink)] hover:bg-[var(--surface-muted)]"
          >
            <Upload className="h-4 w-4 text-[var(--primary)]" aria-hidden="true" />
            <span>
              {selectedFile
                ? `${selectedFile.name} (${formatFileSize(selectedFile.size)})`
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
          <label htmlFor="replace-note" className="block text-xs font-medium text-[var(--ink)]">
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
      </form>
    </Modal>
  );
}
