import { useEffect, useState } from "react";
import {
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  FileText,
  History,
  Maximize2,
  Minimize2,
} from "lucide-react";
import { Drawer } from "@/components/common/Drawer";
import { FileTile } from "@/components/common/FileTile";
import { FreshnessNotice } from "@/components/freshness/FreshnessNotice";
import { Button } from "@/components/ui/button";
import { useCourseFlow } from "@/store/useCourseFlow";
import { getFileBlob } from "@/services/fileStorage";
import { createSeededResourceBlob } from "@/utils/samplePdf";
import { formatTimestamp, getFileTypeLabel } from "@/utils/format";

function ResourcePassportBody({
  resource,
  onClose,
  onSelectResource,
  orderedResources,
  onOpenAnnouncement,
}) {
  const {
    state,
    getLinkedFactsForEntity,
    getStaleAccessInfo,
    toggleBookmark,
    toggleComplete,
    recordAccess,
  } = useCourseFlow();

  const [previewUrl, setPreviewUrl] = useState(null);
  const [previewText, setPreviewText] = useState(null);
  const [previewLoaded, setPreviewLoaded] = useState(false);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [readingMode, setReadingMode] = useState(false);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const moduleObj = state.modules.find((m) => m.id === resource.moduleId);
  const linkedFacts = getLinkedFactsForEntity("resource", resource.id);
  const { staleFacts, staleFileVersion } = getStaleAccessInfo(resource.id);

  const isBookmarked = state.bookmarkedResourceIds.includes(resource.id);
  const isCompleted = state.completedResourceIds.includes(resource.id);

  const relatedAnnouncement = state.announcements.find(
    (a) =>
      a.status === "published" &&
      a.courseId === resource.courseId &&
      a.linkedResourceIds?.includes(resource.id)
  );

  const currentIdx = orderedResources.findIndex((r) => r.id === resource.id);
  const prevResource = currentIdx > 0 ? orderedResources[currentIdx - 1] : null;
  const nextResource =
    currentIdx >= 0 && currentIdx < orderedResources.length - 1
      ? orderedResources[currentIdx + 1]
      : null;

  const isPdfFilename =
    (resource.originalFilename || "").toLowerCase().endsWith(".pdf") ||
    resource.id === "res-lab-7";
  const canPreviewPdf =
    (resource.fileType === "pdf" || resource.fileType === "lab") &&
    isPdfFilename &&
    !resource.mediaUnavailable;
  const canPreviewText =
    resource.fileType === "code" ||
    resource.fileType === "slides" ||
    Boolean(resource.mediaUnavailable);

  const resolveBlob = async () => {
    if (resource.hasLocalBlob) {
      const stored = await getFileBlob(resource.id);
      if (stored) return stored;
    }
    return createSeededResourceBlob(resource);
  };

  const handleLoadPreview = async () => {
    setLoadingPreview(true);
    try {
      const blob = await resolveBlob();
      if (canPreviewText) {
        const text = await blob.text();
        setPreviewText(text);
      } else {
        const url = URL.createObjectURL(blob);
        setPreviewUrl(url);
      }
      setPreviewLoaded(true);
      recordAccess(resource.id, "open");
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleDownload = async () => {
    recordAccess(resource.id, "downloadRequested");
    const blob = await resolveBlob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = resource.mediaUnavailable
      ? `${resource.originalFilename}.transcript.txt`
      : resource.originalFilename || `${resource.title}.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  return (
    <Drawer
      open
      onClose={onClose}
      title={resource.title}
      subtitle={`${
        moduleObj
          ? `Week ${String(moduleObj.number).padStart(2, "0")} · ${moduleObj.title}`
          : "Course resource"
      }`}
      widthClass={readingMode ? "max-w-4xl" : "max-w-2xl"}
      headerBadge={
        <div className="flex flex-wrap items-center gap-2">
          <FileTile type={resource.fileType} size="sm" />
          <span className="text-xs text-[var(--muted)] break-all">
            {resource.originalFilename}
          </span>
          <span className="rounded-[var(--radius-sm)] bg-[var(--surface)] border border-[var(--border)] px-2 py-0.5 text-xs font-medium text-[var(--ink)] tabular-nums">
            {getFileTypeLabel(resource.fileType)} · {resource.size}
          </span>
          {resource.required && (
            <span className="rounded-[var(--radius-sm)] bg-[var(--selected)] px-2 py-0.5 text-xs font-semibold text-[var(--primary)]">
              Required
            </span>
          )}
        </div>
      }
      footer={
        <>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={!prevResource}
              onClick={() => prevResource && onSelectResource(prevResource)}
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              <span>Previous</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={!nextResource}
              onClick={() => nextResource && onSelectResource(nextResource)}
            >
              <span>Next</span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant={isCompleted ? "success" : "outline"}
              size="sm"
              onClick={() => toggleComplete(resource.id)}
              aria-pressed={isCompleted}
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>{isCompleted ? "Marked complete" : "Mark complete"}</span>
            </Button>
            <Button
              variant={isBookmarked ? "secondary" : "outline"}
              size="sm"
              onClick={() => toggleBookmark(resource.id)}
              aria-pressed={isBookmarked}
            >
              <Bookmark
                className="h-4 w-4"
                fill={isBookmarked ? "currentColor" : "none"}
                aria-hidden="true"
              />
              <span>{isBookmarked ? "Saved" : "Save"}</span>
            </Button>
          </div>
        </>
      }
    >
      <div className="space-y-4">
        {/* 1. Freshness Layer Correction Slip ALWAYS above preview and download */}
        {linkedFacts.map((item) => {
          const staleForFact = staleFacts.find((s) => s.fact.id === item.fact.id) || null;
          return (
            <FreshnessNotice
              key={item.fact.id}
              variant="slip"
              fact={item.fact}
              latestChange={item.latestChange}
              changes={item.changes}
              page={item.link.page}
              staleInfo={staleForFact}
            />
          );
        })}

        {/* Version update notice if file was replaced */}
        {resource.version > 1 && (
          <div className="rounded-[var(--radius-md)] border border-[var(--success)]/25 bg-[var(--success-bg)] p-3.5 text-sm">
            <div className="flex items-center justify-between gap-2 font-semibold text-[var(--success)]">
              <span className="flex items-center gap-1.5">
                <History className="h-4 w-4" aria-hidden="true" />
                <span>Updated file · Version {resource.version}</span>
              </span>
              <span className="text-xs font-normal text-[var(--muted)] tabular-nums">
                {formatTimestamp(resource.updatedAt)}
              </span>
            </div>
            {resource.versionNote && (
              <p className="mt-1 text-sm text-[var(--ink)]">{resource.versionNote}</p>
            )}
            {staleFileVersion && (
              <p className="mt-1.5 text-xs font-medium text-[var(--correction)]">
                You previously opened Version {staleFileVersion.previousVersion}. Please use Version{" "}
                {staleFileVersion.currentVersion} below.
              </p>
            )}
          </div>
        )}

        {/* Primary Open / Download Actions */}
        <div className="flex flex-wrap items-center gap-2.5">
          {resource.externalUrl ? (
            <a
              href={resource.externalUrl}
              target="_blank"
              rel="noreferrer"
              onClick={() => recordAccess(resource.id, "open")}
              className="inline-flex min-h-10 items-center gap-2 rounded-[var(--radius-sm)] bg-[var(--primary)] px-4 py-2 text-[15px] font-medium text-[var(--on-primary)] hover:bg-[var(--primary-hover)]"
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              <span>Open external reference</span>
            </a>
          ) : (
            <>
              <Button onClick={handleDownload}>
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>
                  {resource.mediaUnavailable
                    ? "Download transcript (.txt)"
                    : `Download (${resource.size})`}
                </span>
              </Button>

              {(canPreviewPdf || canPreviewText) && !previewLoaded && (
                <Button
                  variant="outline"
                  onClick={handleLoadPreview}
                  disabled={loadingPreview}
                >
                  <FileText className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {loadingPreview
                      ? "Loading preview..."
                      : canPreviewPdf
                      ? "Preview PDF"
                      : resource.mediaUnavailable
                      ? "View transcript"
                      : "Preview file"}
                  </span>
                </Button>
              )}

              {previewLoaded && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setReadingMode((v) => !v)}
                >
                  {readingMode ? (
                    <>
                      <Minimize2 className="h-4 w-4" aria-hidden="true" />
                      <span>Standard width</span>
                    </>
                  ) : (
                    <>
                      <Maximize2 className="h-4 w-4" aria-hidden="true" />
                      <span>Wider reading view</span>
                    </>
                  )}
                </Button>
              )}
            </>
          )}
        </div>

        {/* Explicit unavailable media notice instead of fake playback */}
        {resource.mediaUnavailable && (
          <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)] p-4 text-sm text-[var(--muted)]">
            <strong className="font-semibold text-[var(--ink)]">
              Video media unavailable in local prototype:
            </strong>{" "}
            This demo does not bundle full MP4 recordings. You can read or download the text transcript above.
          </div>
        )}

        {/* On-demand preview area */}
        {previewLoaded && previewUrl && (
          <div className="overflow-hidden rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)]">
            <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs text-[var(--muted)]">
              <span>Original PDF preview (unchanged · Version {resource.version})</span>
              <a
                href={previewUrl}
                target="_blank"
                rel="noreferrer"
                className="font-medium text-[var(--primary)] hover:underline"
              >
                Open in new tab
              </a>
            </div>
            <object
              data={previewUrl}
              type="application/pdf"
              className="h-[440px] w-full"
              aria-label={`Preview of ${resource.title}`}
            >
              <div className="p-6 text-center text-sm text-[var(--muted)]">
                Inline PDF preview is not supported by this browser.{" "}
                <button
                  type="button"
                  onClick={handleDownload}
                  className="font-semibold text-[var(--primary)] underline cursor-pointer"
                >
                  Download {resource.originalFilename}
                </button>
              </div>
            </object>
          </div>
        )}

        {previewLoaded && previewText !== null && (
          <div className="overflow-hidden rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)]">
            <div className="border-b border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-medium text-[var(--muted)]">
              {resource.originalFilename}
            </div>
            <pre className="max-h-[360px] overflow-auto p-4 text-xs leading-relaxed text-[var(--ink)] whitespace-pre-wrap">
              {previewText}
            </pre>
          </div>
        )}

        {!canPreviewPdf && !canPreviewText && !resource.externalUrl && (
          <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)] p-4 text-sm text-[var(--muted)]">
            Inline preview is not available for{" "}
            <span className="font-medium text-[var(--ink)]">
              {getFileTypeLabel(resource.fileType)}
            </span>{" "}
            files in the browser. Use <strong>Download</strong> above to open{" "}
            <span className="text-xs font-medium">{resource.originalFilename}</span> locally.
          </div>
        )}

        {!readingMode && (
          <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)] p-4">
            <h3 className="text-sm font-semibold text-[var(--ink)]">Resource Passport</h3>
            <dl className="mt-3 grid grid-cols-1 gap-x-4 gap-y-2.5 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-[var(--muted)]">Original filename</dt>
                <dd className="text-xs font-medium text-[var(--ink)] break-all">
                  {resource.originalFilename}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--muted)]">Estimated time</dt>
                <dd className="text-[var(--ink)]">
                  {resource.estimatedMinutes ? `${resource.estimatedMinutes} minutes` : "Not specified"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--muted)]">Importance</dt>
                <dd className="text-[var(--ink)]">
                  {resource.required ? "Required reading" : "Optional / supplementary"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--muted)]">Current version</dt>
                <dd className="text-[var(--ink)] tabular-nums">Version {resource.version}</dd>
              </div>
            </dl>

            {resource.whyItMatters && (
              <div className="mt-3 border-t border-[var(--border)] pt-3">
                <span className="block text-xs font-medium text-[var(--muted)]">
                  Why it matters
                </span>
                <p className="mt-0.5 text-sm text-[var(--ink)]">{resource.whyItMatters}</p>
              </div>
            )}

            {resource.description && (
              <div className="mt-3 border-t border-[var(--border)] pt-3">
                <span className="block text-xs font-medium text-[var(--muted)]">Description</span>
                <p className="mt-0.5 text-sm text-[var(--ink)]">{resource.description}</p>
              </div>
            )}

            {resource.accessibleFormats?.length > 0 && (
              <div className="mt-3 border-t border-[var(--border)] pt-3">
                <span className="block text-xs font-medium text-[var(--muted)]">
                  Available accessible formats
                </span>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {resource.accessibleFormats.map((fmt) => (
                    <span
                      key={fmt}
                      className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-xs text-[var(--ink)]"
                    >
                      {fmt}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {relatedAnnouncement && onOpenAnnouncement && (
              <div className="mt-3 border-t border-[var(--border)] pt-3">
                <span className="block text-xs font-medium text-[var(--muted)]">
                  Related announcement
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAnnouncement(relatedAnnouncement.id);
                  }}
                  className="mt-0.5 text-left text-sm font-medium text-[var(--primary)] hover:underline cursor-pointer"
                >
                  {relatedAnnouncement.title} →
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </Drawer>
  );
}

export function ResourcePassport({
  open,
  onClose,
  resource,
  onSelectResource,
  orderedResources = [],
  onOpenAnnouncement,
}) {
  if (!open || !resource) return null;

  return (
    <ResourcePassportBody
      key={`${resource.id}-${resource.version}`}
      resource={resource}
      onClose={onClose}
      onSelectResource={onSelectResource}
      orderedResources={orderedResources}
      onOpenAnnouncement={onOpenAnnouncement}
    />
  );
}
