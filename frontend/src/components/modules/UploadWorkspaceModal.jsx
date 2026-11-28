import { useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  Link as LinkIcon,
  RefreshCw,
  Trash2,
  Upload,
  Users,
} from "lucide-react";
import { Modal } from "@/components/common/Modal";
import { FileTile } from "@/components/common/FileTile";
import { Button } from "@/components/ui/button";
import { useCourseFlow } from "@/store/useCourseFlow";
import { saveFileBlob } from "@/services/fileStorage";
import {
  cleanTitleFromFilename,
  formatFileSize,
  inferFileTypeFromName,
  suggestModuleForFilename,
} from "@/utils/format";

function UploadWorkspaceBody({
  courseId,
  modules,
  defaultModuleId,
  onClose,
  onDoneResult,
}) {
  const { state, activeCourse, addUploadedResources, setRole } = useCourseFlow();
  const fileInputRef = useRef(null);

  const [destinationModuleId, setDestinationModuleId] = useState(
    defaultModuleId || modules[0]?.id || ""
  );
  const [queue, setQueue] = useState([]);
  const [simulateNextFailure, setSimulateNextFailure] = useState(false);

  // External link addition
  const [showLinkForm, setShowLinkForm] = useState(false);
  const [linkTitle, setLinkTitle] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [linkError, setLinkError] = useState("");

  // Publication & Connected Prep Pack options
  const [publishMode, setPublishMode] = useState("publishOnly"); // 'publishOnly' | 'draft' | 'publishAndAnnounce'
  const [announcementTitle, setAnnouncementTitle] = useState("");
  const [announcementMessage, setAnnouncementMessage] = useState("");
  const [createPrepPack, setCreatePrepPack] = useState(false);
  const [prepPackTitle, setPrepPackTitle] = useState("");
  const [prepDeadline, setPrepDeadline] = useState("");
  const [prepEstMinutes, setPrepEstMinutes] = useState("25");
  const [existingPackResourceIds, setExistingPackResourceIds] = useState([]);

  const [isDragging, setIsDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [doneResult, setDoneResult] = useState(null);
  const [operationId] = useState(() => `op-up-${Date.now()}`);

  const publishedCourseResources = useMemo(
    () =>
      state.resources.filter(
        (r) => r.courseId === courseId && r.status === "published"
      ),
    [state.resources, courseId]
  );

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
                error: "Demo upload failure. Your other files are safe. Retry to store this file.",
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
        shouldFailInitially: simulateNextFailure && idx % 2 === 0,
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

  const handleAddExternalLink = () => {
    setLinkError("");
    if (!linkTitle.trim()) {
      setLinkError("Link title is required.");
      return;
    }
    let parsed;
    try {
      parsed = new URL(linkUrl.trim());
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        throw new Error("Invalid protocol");
      }
    } catch {
      setLinkError("Enter a valid URL starting with http:// or https://");
      return;
    }

    const id = `res-link-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setQueue((prev) => [
      ...prev,
      {
        id,
        file: null,
        originalFilename: parsed.hostname,
        title: linkTitle.trim(),
        fileType: "reference",
        size: "Web link",
        sizeBytes: 0,
        externalUrl: parsed.toString(),
        required: false,
        moduleId: destinationModuleId || modules[0]?.id || "",
        status: "ready",
        progress: 100,
        hasLocalBlob: false,
        error: null,
      },
    ]);
    setLinkTitle("");
    setLinkUrl("");
    setShowLinkForm(false);
  };

  const handleRetry = (item) => {
    processUploadItem(item, false);
  };

  const handleRetryAllFailed = () => {
    failedItems.forEach((item) => processUploadItem(item, false));
    setError("");
  };

  const handleRemove = (id) => {
    setQueue((prev) => prev.filter((q) => q.id !== id));
  };

  const handleExcludeFailed = () => {
    setQueue((prev) => prev.filter((q) => q.status !== "failed"));
    setError("");
  };

  const readyItems = queue.filter((q) => q.status === "ready");
  const failedItems = queue.filter((q) => q.status === "failed");
  const uploadingItems = queue.filter((q) => q.status === "uploading");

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
      setError("Add at least one ready file or link before continuing.");
      return;
    }
    if (failedItems.length > 0) {
      setError(
        "Retry or exclude failed items before publishing. Ready files are preserved."
      );
      return;
    }
    if (
      publishMode === "publishAndAnnounce" &&
      (!announcementTitle.trim() || !announcementMessage.trim())
    ) {
      setError(
        "Please enter an announcement title and message, or switch to Publish materials only."
      );
      return;
    }

    setSubmitting(true);
    setError("");

    try {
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
              prepDeadline: prepDeadline || undefined,
              estimatedMinutes: prepEstMinutes,
              existingResourceIds: existingPackResourceIds,
            }
          : null,
      operationId,
    });

    setSubmitting(false);
    const info = {
      count: readyItems.length,
      mode: publishMode,
      duplicate: result?.duplicate,
    };
    setDoneResult(info);
    onDoneResult?.(info);
    } catch (err) {
      setSubmitting(false);
      setError(err.message || "Publication failed. Your ready files are preserved; retry when storage is available.");
    }
  };

  if (doneResult) {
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
              {doneResult.mode === "draft"
                ? `${doneResult.count} item(s) saved as draft`
                : doneResult.mode === "publishAndAnnounce"
                ? `${doneResult.count} item(s) published and announced to ${
                    activeCourse?.enrolledCount ?? 200
                  } students with access (demo simulation)`
                : `${doneResult.count} item(s) published to module`}
            </span>
          </div>
          <p className="mt-1.5 text-[var(--muted)]">
            {doneResult.mode === "draft"
              ? "Drafts are visible in your Drafts tab and hidden from students."
              : "Students can now open and download these files from Modules and Search."}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5">
          {doneResult.mode !== "draft" && (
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
          )}
          <Button onClick={onClose}>Done</Button>
        </div>
      </div>
    );
  }

  return (
    <form id="upload-workspace-form" onSubmit={handleConfirm} className="space-y-4">
      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-[var(--error)]/30 bg-[var(--error-bg)] p-3 text-sm text-[var(--error)]"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
          {failedItems.length > 0 && (
            <Button type="button" variant="outline" size="xs" onClick={handleExcludeFailed}>
              Exclude failed
            </Button>
          )}
        </div>
      )}

      {/* 1. Destination module */}
      <div>
        <label htmlFor="upload-dest-mod" className="block text-[13px] font-medium text-[var(--ink)]">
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

      {/* 2. Dropzone + Browse + External Link */}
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
            ? "border-[var(--primary)] bg-[var(--selected)]"
            : "border-[var(--border-control)] bg-[var(--surface-muted)]"
        }`}
      >
        <Upload className="mx-auto h-6 w-6 text-[var(--primary)]" aria-hidden="true" />
        <p className="mt-2 text-sm font-medium text-[var(--ink)]">
          Drag and drop files here, or browse from your computer
        </p>
        <p className="mt-0.5 text-[13px] text-[var(--muted)]">
          Files are stored on this device. Publish or save a draft to keep them in your course.
        </p>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
          >
            Browse files
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setShowLinkForm((v) => !v)}
          >
            <LinkIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add external link</span>
          </Button>
          <label className="flex items-center gap-1.5 text-[13px] text-[var(--muted)] cursor-pointer">
            <input
              type="checkbox"
              checked={simulateNextFailure}
              onChange={(e) => setSimulateNextFailure(e.target.checked)}
              className="h-3.5 w-3.5 accent-[var(--primary)]"
            />
            <span>Demo scenario: simulate failure on next file</span>
          </label>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          aria-label="Select files to upload"
          className="sr-only"
          onChange={(e) => {
            enqueueFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </div>

      {/* Optional External Learning Link inline form */}
      {showLinkForm && (
        <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-3.5 space-y-2.5">
          <div className="text-[13px] font-semibold text-[var(--ink)]">
            Add external learning link
          </div>
          {linkError && (
            <p role="alert" className="text-[13px] font-medium text-[var(--error)]">
              {linkError}
            </p>
          )}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <input
              type="text"
              aria-label="External link title"
              value={linkTitle}
              onChange={(e) => setLinkTitle(e.target.value)}
              placeholder="Resource title (e.g., Dijkstra Interactive Trace)"
              className="h-9 rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
            />
            <input
              type="url"
              aria-label="External URL"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="https://..."
              className="h-9 rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={() => setShowLinkForm(false)}
            >
              Cancel
            </Button>
            <Button type="button" size="xs" onClick={handleAddExternalLink}>
              Add to queue
            </Button>
          </div>
        </div>
      )}

      {/* 3. Per-file Upload Queue */}
      {queue.length > 0 && (
        <div className="space-y-2" aria-live="polite">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] font-medium text-[var(--muted)]">
            <span>
              Upload queue ({readyItems.length} ready
              {failedItems.length > 0 ? `, ${failedItems.length} failed` : ""})
            </span>
            {failedItems.length > 0 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleRetryAllFailed}
                  className="font-semibold text-[var(--primary)] hover:underline cursor-pointer"
                >
                  Retry failed ({failedItems.length})
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={handleExcludeFailed}
                  className="font-medium text-[var(--muted)] hover:text-[var(--ink)] hover:underline cursor-pointer"
                >
                  Exclude failed
                </button>
              </div>
            )}
          </div>

          <div className="divide-y divide-[var(--border)] rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)]">
            {queue.map((item) => (
              <div key={item.id} className="p-3">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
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
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 px-1.5 text-[13px] text-[var(--muted)]">
                        <span>{item.originalFilename}</span>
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
                            className="rounded bg-[var(--selected)] px-1.5 py-0.5 text-[13px] font-medium text-[var(--link)] hover:underline cursor-pointer"
                          >
                            Suggested match from filename: {item.suggestedModule.title}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <label className="flex items-center gap-1 text-[13px] text-[var(--muted)] cursor-pointer mr-1">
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
                      className="h-full bg-[var(--primary)] transition-all duration-200"
                      style={{ width: `${item.progress}%` }}
                    />
                  </div>
                )}
                {item.status === "ready" && (
                  <p className="mt-1.5 flex items-center gap-1 text-[13px] font-medium text-[var(--success)]">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Ready (not published until confirmed below)</span>
                  </p>
                )}
                {item.status === "failed" && (
                  <p className="mt-1.5 flex items-center gap-1 text-[13px] font-medium text-[var(--error)]">
                    <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Failed — {item.error} (no partial bytes saved)</span>
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. Publication choice */}
      <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)] p-3.5">
        <span className="block text-[13px] font-semibold text-[var(--muted)]">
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
            <div className="flex items-center gap-1.5 text-[13px] font-medium text-[var(--primary)]">
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                Audience review: {activeCourse?.enrolledCount ?? 200} enrolled demo students
              </span>
            </div>
            <div>
              <label htmlFor="up-ann-title" className="block text-[13px] font-medium text-[var(--ink)]">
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
              <label htmlFor="up-ann-msg" className="block text-[13px] font-medium text-[var(--ink)]">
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
            <label className="flex items-center gap-2 text-[13px] font-medium text-[var(--ink)] cursor-pointer">
              <input
                type="checkbox"
                checked={createPrepPack}
                onChange={(e) => setCreatePrepPack(e.target.checked)}
                className="accent-[var(--primary)]"
              />
              <span>Include as a Connected Prep Pack</span>
            </label>
            {createPrepPack && (
              <div className="space-y-2.5 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface)] p-3">
                <input
                  type="text"
                  aria-label="Prep Pack title"
                  value={prepPackTitle}
                  onChange={(e) => setPrepPackTitle(e.target.value)}
                  placeholder="Prep Pack title (optional)"
                  className="h-9 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
                />
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="up-prep-date"
                      className="block text-[13px] text-[var(--muted)]"
                    >
                      Separate preparation target date (optional)
                    </label>
                    <input
                      id="up-prep-date"
                      type="date"
                      value={prepDeadline}
                      onChange={(e) => setPrepDeadline(e.target.value)}
                      className="mt-1 h-9 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-2.5 text-sm text-[var(--ink)]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="up-prep-min"
                      className="block text-[13px] text-[var(--muted)]"
                    >
                      Estimated time (minutes)
                    </label>
                    <input
                      id="up-prep-min"
                      type="number"
                      min={5}
                      max={180}
                      value={prepEstMinutes}
                      onChange={(e) => setPrepEstMinutes(e.target.value)}
                      className="mt-1 h-9 w-full rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-2.5 text-sm text-[var(--ink)]"
                    />
                  </div>
                </div>
                {publishedCourseResources.length > 0 && (
                  <div>
                    <span className="block text-[13px] text-[var(--muted)]">
                      Also link existing published course resources (by stable ID):
                    </span>
                    <div className="mt-1 max-h-24 overflow-y-auto rounded-[var(--radius-sm)] border border-[var(--border)] p-1.5 space-y-1">
                      {publishedCourseResources.slice(0, 16).map((r) => (
                        <label
                          key={r.id}
                          className="flex items-center gap-2 text-[13px] text-[var(--ink)] cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={existingPackResourceIds.includes(r.id)}
                            onChange={() =>
                              setExistingPackResourceIds((prev) =>
                                prev.includes(r.id)
                                  ? prev.filter((x) => x !== r.id)
                                  : [...prev, r.id]
                              )
                            }
                            className="accent-[var(--primary)]"
                          />
                          <span className="truncate">{r.title}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer inside form for clean alignment with ready/uploading state */}
      <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[var(--border)] pt-3">
        <Button variant="outline" onClick={onClose} disabled={submitting}>
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={submitting || readyItems.length === 0 || uploadingItems.length > 0}
        >
          {publishMode === "draft"
            ? `Save ${readyItems.length || ""} as draft`
            : publishMode === "publishAndAnnounce"
            ? `Publish & announce (${activeCourse?.enrolledCount ?? 200} students)`
            : `Publish ${readyItems.length || ""} ${readyItems.length === 1 ? "item" : "items"}`}
        </Button>
      </div>
    </form>
  );
}

export function UploadWorkspaceModal({
  open,
  onClose,
  courseId,
  modules = [],
  defaultModuleId = "",
}) {
  const { activeCourse } = useCourseFlow();

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Upload course materials"
      subtitle={`${activeCourse?.code} · Upload, review and publish to your course`}
      maxWidth="max-w-2xl"
    >
      <UploadWorkspaceBody
        key={`${courseId}-${defaultModuleId}-${open}`}
        courseId={courseId}
        modules={modules}
        defaultModuleId={defaultModuleId}
        onClose={onClose}
      />
    </Modal>
  );
}
