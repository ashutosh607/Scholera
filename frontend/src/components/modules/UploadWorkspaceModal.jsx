import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  Trash2,
  Upload,
  Users,
} from "lucide-react";
import { Modal } from "@/components/common/Modal";
import { FileTile } from "@/components/common/FileTile";
import { Button } from "@/components/ui/button";
import { useCourseFlow } from "@/store/CourseFlowContext";
import { saveFileBlob } from "@/services/fileStorage";
import {
  cleanTitleFromFilename,
  formatFileSize,
  inferFileTypeFromName,
  suggestModuleForFilename,
} from "@/utils/format";

export function UploadWorkspaceModal({
  open,
  onClose,
  courseId,
  modules = [],
  defaultModuleId = "",
}) {
  const { activeCourse, addUploadedResources } = useCourseFlow();
  const fileInputRef = useRef(null);

  const [destinationModuleId, setDestinationModuleId] = useState("");
  const [queue, setQueue] = useState([]);
  const [simulateNextFailure, setSimulateNextFailure] = useState(false);
  const [publishMode, setPublishMode] = useState("publishOnly"); // 'publishOnly' | 'draft' | 'publishAndAnnounce'
  const [announcementTitle, setAnnouncementTitle] = useState("");
  const [announcementMessage, setAnnouncementMessage] = useState("");
  const [createPrepPack, setCreatePrepPack] = useState(false);
  const [prepPackTitle, setPrepPackTitle] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [doneResult, setDoneResult] = useState(null);
  const [operationId, setOperationId] = useState(() => `op-up-${Date.now()}`);

  useEffect(() => {
    if (!open) return;
    setDestinationModuleId(defaultModuleId || modules[0]?.id || "");
    setQueue([]);
    setSimulateNextFailure(false);
    setPublishMode("publishOnly");
    setAnnouncementTitle("");
    setAnnouncementMessage("");
    setCreatePrepPack(false);
    setPrepPackTitle("");
    setSubmitting(false);
    setError("");
    setDoneResult(null);
    setOperationId(`op-up-${Date.now()}`);
  }, [open, defaultModuleId, modules]);

  const processUploadItem = async (item, shouldFail) => {
    setQueue((prev) =>
      prev.map((q) =>
        q.id === item.id ? { ...q, status: "uploading", progress: 45, error: null } : q
      )
    );

    await new Promise((r) => setTimeout(r, 220));

    if (shouldFail) {
      setQueue((prev) =>
        prev.map((q) =>
          q.id === item.id
            ? {
                ...q,
                status: "failed",
                progress: 0,
                error: "Connection interrupted. Your other files are safe.",
              }
            : q
        )
      );
      return;
    }

    try {
      if (item.file) {
        await saveFileBlob(item.id, item.file);
      }
      setQueue((prev) =>
        prev.map((q) =>
          q.id === item.id
            ? { ...q, status: "ready", progress: 100, hasLocalBlob: Boolean(item.file), error: null }
            : q
        )
      );
    } catch {
      setQueue((prev) =>
        prev.map((q) =>
          q.id === item.id
            ? { ...q, status: "failed", progress: 0, error: "Unable to persist file locally." }
            : q
        )
      );
    }
  };

  const enqueueFiles = (fileList) => {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    setError("");

    const newItems = files.map((file, idx) => {
      const id = `res-up-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const suggested = suggestModuleForFilename(file.name, modules);
      return {
        id,
        file,
        originalFilename: file.name,
        title: cleanTitleFromFilename(file.name),
        fileType: inferFileTypeFromName(file.name),
        size: formatFileSize(file.size),
        sizeBytes: file.size,
        required: true,
        moduleId: destinationModuleId || modules[0]?.id || "",
        suggestedModule: suggested,
        status: "uploading",
        progress: 15,
        hasLocalBlob: false,
        error: null,
        shouldFailInitially: simulateNextFailure && idx === 0,
      };
    });

    if (simulateNextFailure) {
      setSimulateNextFailure(false);
    }

    setQueue((prev) => [...prev, ...newItems]);
    newItems.forEach((item) => {
      processUploadItem(item, item.shouldFailInitially);
    });
  };

  const handleRetry = (item) => {
    processUploadItem(item, false);
  };

  const handleRemove = (id) => {
    setQueue((prev) => prev.filter((q) => q.id !== id));
  };

  const readyItems = useMemo(() => queue.filter((q) => q.status === "ready"), [queue]);
  const failedItems = useMemo(() => queue.filter((q) => q.status === "failed"), [queue]);
  const uploadingItems = useMemo(() => queue.filter((q) => q.status === "uploading"), [queue]);

  const handleConfirm = (e) => {
    e.preventDefault();
    if (submitting) return;
    if (!destinationModuleId) {
      setError("Please select or create a destination module first.");
      return;
    }
    if (uploadingItems.length > 0) {
      setError("Please wait for active uploads to finish.");
      return;
    }
    if (readyItems.length === 0) {
      setError("Add at least one ready file before continuing.");
      return;
    }
    if (failedItems.length > 0) {
      setError(
        "Retry or remove failed files before publishing. Ready files are preserved."
      );
      return;
    }
    if (publishMode === "publishAndAnnounce" && (!announcementTitle.trim() || !announcementMessage.trim())) {
      setError("Please enter an announcement title and message, or switch to Publish materials only.");
      return;
    }

    setSubmitting(true);
    setError("");

    const result = addUploadedResources({
      courseId,
      moduleId: destinationModuleId,
      items: readyItems,
      publishMode,
      announcementPayload:
        publishMode === "publishAndAnnounce"
          ? {
              title: announcementTitle,
              message: announcementMessage,
            }
          : null,
      prepPackPayload:
        publishMode === "publishAndAnnounce" && createPrepPack
          ? {
              enabled: true,
              title: prepPackTitle || announcementTitle,
            }
          : null,
      operationId,
    });

    setSubmitting(false);
    setDoneResult({
      count: readyItems.length,
      mode: publishMode,
      duplicate: result?.duplicate,
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Upload course materials"
      subtitle={`${activeCourse?.code} · Persist real files locally across refreshes`}
      maxWidth="max-w-2xl"
      footer={
        doneResult ? (
          <Button onClick={onClose}>Done</Button>
        ) : (
          <>
            <Button variant="outline" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="upload-workspace-form"
              disabled={submitting || readyItems.length === 0 || uploadingItems.length > 0}
            >
              {publishMode === "draft"
                ? `Save ${readyItems.length || ""} as draft`
                : publishMode === "publishAndAnnounce"
                ? `Publish & announce (${activeCourse?.enrolledCount || 200} students)`
                : `Publish ${readyItems.length || ""} ${readyItems.length === 1 ? "file" : "files"}`}
            </Button>
          </>
        )
      }
    >
      {doneResult ? (
        <div
          role="status"
          aria-live="polite"
          className="rounded-[var(--radius-md)] border border-[var(--teal)]/30 bg-[var(--sage)] p-4 text-sm text-[var(--ink)]"
        >
          <div className="flex items-center gap-2 font-semibold text-[var(--teal)]">
            <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            <span>
              {doneResult.mode === "draft"
                ? `${doneResult.count} file(s) saved as draft`
                : doneResult.mode === "publishAndAnnounce"
                ? `${doneResult.count} file(s) published and announced to ${activeCourse?.enrolledCount || 200} demo students`
                : `${doneResult.count} file(s) published to module`}
            </span>
          </div>
          <p className="mt-1.5 text-[var(--muted)]">
            {doneResult.mode === "draft"
              ? "Drafts are visible in your Drafts tab and hidden from students."
              : "Students can now open and download these files from Modules and Search."}
          </p>
        </div>
      ) : (
        <form id="upload-workspace-form" onSubmit={handleConfirm} className="space-y-4">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-[var(--radius-sm)] border border-[var(--error)]/30 bg-[var(--error-bg)] p-3 text-sm text-[var(--error)]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {/* 1. Destination module */}
          <div>
            <label htmlFor="upload-dest-mod" className="block text-xs font-medium text-[var(--ink)]">
              Destination module
            </label>
            <select
              id="upload-dest-mod"
              value={destinationModuleId}
              onChange={(e) => setDestinationModuleId(e.target.value)}
              className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
            >
              {modules.length === 0 ? (
                <option value="">No modules available — create one first</option>
              ) : (
                modules
                  .slice()
                  .sort((a, b) => a.number - b.number)
                  .map((m) => (
                    <option key={m.id} value={m.id}>
                      {String(m.number).padStart(2, "0")} — {m.title} ({m.status})
                    </option>
                  ))
              )}
            </select>
          </div>

          {/* 2. Dropzone + Browse */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              enqueueFiles(e.dataTransfer.files);
            }}
            className={`rounded-[var(--radius-md)] border border-dashed p-5 text-center transition-colors ${
              isDragging
                ? "border-[var(--primary)] bg-[var(--selected)]/60"
                : "border-[var(--border-control)] bg-[var(--canvas)]"
            }`}
          >
            <Upload className="mx-auto h-6 w-6 text-[var(--primary)]" aria-hidden="true" />
            <p className="mt-2 text-sm font-medium text-[var(--ink)]">
              Drag and drop files here, or browse from your computer
            </p>
            <p className="mt-0.5 text-xs text-[var(--muted)]">
              Supports PDF, Slides, Code, Video, or any course file
            </p>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
              >
                Browse files
              </Button>
              <label className="flex items-center gap-1.5 text-xs text-[var(--muted)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={simulateNextFailure}
                  onChange={(e) => setSimulateNextFailure(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[var(--primary)]"
                />
                <span>Simulate failure on next file</span>
              </label>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              className="sr-only"
              onChange={(e) => {
                enqueueFiles(e.target.files);
                e.target.value = "";
              }}
            />
          </div>

          {/* 3. Per-file Upload Queue */}
          {queue.length > 0 && (
            <div className="space-y-2" aria-live="polite">
              <div className="flex items-center justify-between text-xs font-medium text-[var(--muted)]">
                <span>
                  Upload queue ({readyItems.length} ready
                  {failedItems.length > 0 ? `, ${failedItems.length} failed` : ""})
                </span>
              </div>

              <div className="divide-y divide-[var(--border)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)]">
                {queue.map((item) => (
                  <div key={item.id} className="p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 flex-1 items-start gap-2.5">
                        <FileTile type={item.fileType} size="sm" />
                        <div className="min-w-0 flex-1">
                          <input
                            type="text"
                            aria-label={`Title for ${item.originalFilename}`}
                            value={item.title}
                            onChange={(e) =>
                              setQueue((prev) =>
                                prev.map((q) =>
                                  q.id === item.id ? { ...q, title: e.target.value } : q
                                )
                              )
                            }
                            className="w-full rounded-[var(--radius-sm)] border border-transparent px-1.5 py-0.5 text-sm font-medium text-[var(--ink)] hover:border-[var(--border)] focus:border-[var(--border-control)] focus:outline-none"
                          />
                          <div className="mt-0.5 flex flex-wrap items-center gap-2 px-1.5 text-xs text-[var(--muted)]">
                            <span className="font-code">{item.originalFilename}</span>
                            <span>·</span>
                            <span>{item.size}</span>
                            {item.suggestedModule && item.suggestedModule.id !== item.moduleId && (
                              <button
                                type="button"
                                onClick={() =>
                                  setQueue((prev) =>
                                    prev.map((q) =>
                                      q.id === item.id
                                        ? { ...q, moduleId: item.suggestedModule.id }
                                        : q
                                    )
                                  )
                                }
                                className="rounded bg-[var(--sage)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--teal)] hover:underline cursor-pointer"
                              >
                                Suggested match from filename: {item.suggestedModule.title}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <label className="flex items-center gap-1 text-xs text-[var(--muted)] cursor-pointer mr-1">
                          <input
                            type="checkbox"
                            checked={item.required}
                            onChange={(e) =>
                              setQueue((prev) =>
                                prev.map((q) =>
                                  q.id === item.id ? { ...q, required: e.target.checked } : q
                                )
                              )
                            }
                            className="accent-[var(--primary)]"
                          />
                          <span>Required</span>
                        </label>

                        {item.status === "failed" && (
                          <Button
                            type="button"
                            variant="outline"
                            size="xs"
                            onClick={() => handleRetry(item)}
                          >
                            <RefreshCw className="h-3 w-3" aria-hidden="true" />
                            <span>Retry</span>
                          </Button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleRemove(item.id)}
                          aria-label={`Remove ${item.originalFilename}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] text-[var(--muted)] hover:bg-[var(--error-bg)] hover:text-[var(--error)] cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    {item.status === "uploading" && (
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
                        <div
                          className="h-full bg-[var(--teal)] transition-all duration-200"
                          style={{ width: `${item.progress}%` }}
                        />
                      </div>
                    )}
                    {item.status === "ready" && (
                      <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-[var(--teal)]">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Ready</span>
                      </p>
                    )}
                    {item.status === "failed" && (
                      <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-[var(--error)]">
                        <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Failed — {item.error}</span>
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4. Publication choice */}
          <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--canvas)]/60 p-3.5">
            <span className="block text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
              Publication method
            </span>
            <div className="mt-2 space-y-2">
              <label className="flex items-center gap-2 text-sm text-[var(--ink)] cursor-pointer">
                <input
                  type="radio"
                  name="pub-mode"
                  checked={publishMode === "publishOnly"}
                  onChange={() => setPublishMode("publishOnly")}
                  className="accent-[var(--primary)]"
                />
                <span>Publish materials only</span>
              </label>
              <label className="flex items-center gap-2 text-sm text-[var(--ink)] cursor-pointer">
                <input
                  type="radio"
                  name="pub-mode"
                  checked={publishMode === "draft"}
                  onChange={() => setPublishMode("draft")}
                  className="accent-[var(--primary)]"
                />
                <span>Save as draft (hidden from students)</span>
              </label>
              <label className="flex items-center gap-2 text-sm text-[var(--ink)] cursor-pointer">
                <input
                  type="radio"
                  name="pub-mode"
                  checked={publishMode === "publishAndAnnounce"}
                  onChange={() => setPublishMode("publishAndAnnounce")}
                  className="accent-[var(--primary)]"
                />
                <span>Publish materials and announce to students</span>
              </label>
            </div>

            {publishMode === "publishAndAnnounce" && (
              <div className="mt-3 space-y-3 border-t border-[var(--border)] pt-3">
                <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--teal)]">
                  <Users className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    Audience review: {activeCourse?.enrolledCount || 200} enrolled demo students
                  </span>
                </div>
                <div>
                  <label htmlFor="up-ann-title" className="block text-xs font-medium text-[var(--ink)]">
                    Announcement title
                  </label>
                  <input
                    id="up-ann-title"
                    type="text"
                    value={announcementTitle}
                    onChange={(e) => setAnnouncementTitle(e.target.value)}
                    placeholder="e.g., Prepare for Monday's lecture"
                    className="mt-1 h-10 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
                  />
                </div>
                <div>
                  <label htmlFor="up-ann-msg" className="block text-xs font-medium text-[var(--ink)]">
                    Instructions / message
                  </label>
                  <textarea
                    id="up-ann-msg"
                    rows={2}
                    value={announcementMessage}
                    onChange={(e) => setAnnouncementMessage(e.target.value)}
                    placeholder="Explain what students should read or complete..."
                    className="mt-1 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--ink)]"
                  />
                </div>
                <label className="flex items-center gap-2 text-xs text-[var(--ink)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={createPrepPack}
                    onChange={(e) => setCreatePrepPack(e.target.checked)}
                    className="accent-[var(--primary)]"
                  />
                  <span>Include as a Prepare for Next Class Prep Pack</span>
                </label>
                {createPrepPack && (
                  <input
                    type="text"
                    value={prepPackTitle}
                    onChange={(e) => setPrepPackTitle(e.target.value)}
                    placeholder="Prep Pack title (optional)"
                    className="h-9 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
                  />
                )}
              </div>
            )}
          </div>
        </form>
      )}
    </Modal>
  );
}
