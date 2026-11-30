import { useEffect, useState } from "react";
import { AnimatedAccordion } from "@/components/motion/MotionSystem";
import {
  Bookmark,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Edit3,
  ExternalLink,
  FileText,
  History,
  Maximize2,
  Minimize2,
  RefreshCw,
} from "lucide-react";
import { Drawer } from "@/components/common/Drawer";
import { FileTile } from "@/components/common/FileTile";
import { FreshnessNotice } from "@/components/freshness/FreshnessNotice";
import { Button } from "@/components/ui/button";
import { useCourseFlow } from "@/store/useCourseFlow";
import { getFileBlob } from "@/services/fileStorage";
import { createSeededResourceBlob } from "@/utils/samplePdf";
import {
  formatDateTime,
  formatFactDisplayValue,
  formatTimestamp,
  getFileTypeLabel,
  getResourceFormatMeta,
  getResourcePurposeLabel,
} from "@/utils/format";
import { getCourseStudents, getResourceStudyState } from "@/utils/progress";
import { getResourceRevisionDelta } from "@/utils/learningRepair";
import { ResourceLearningRepairPanel } from "./ResourceLearningRepairPanel";

function ResourcePassportBody({
  resource,
  onClose,
  onSelectResource,
  orderedResources,
  onOpenAnnouncement,
  onCorrectFact,
  onEditResource,
  onReplaceFile,
}) {
  const {
    state,
    getLinkedFactsForEntity,
    getStaleAccessInfo,
    toggleBookmark,
    toggleComplete,
    recordAccess,
    acknowledgeCorrection,
    markRevisionReviewed,
  } = useCourseFlow();

  const [previewUrl, setPreviewUrl] = useState(null);
  const [previewText, setPreviewText] = useState(null);
  const [previewLoaded, setPreviewLoaded] = useState(false);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [fileError, setFileError] = useState("");
  const [readingMode, setReadingMode] = useState(false);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const moduleObj = state.modules.find((m) => m.id === resource.moduleId);
  const linkedFacts = getLinkedFactsForEntity("resource", resource.id);
  const { staleFacts, staleFileVersion } = getStaleAccessInfo(resource.id);

  const mod = state.modules.find((m) => m.id === resource.moduleId) || null;
  const isBookmarked = state.bookmarkedResourceIds.includes(resource.id);
  const isCompleted = state.completedResourceIds.includes(resource.id);
  const demoStudent = getCourseStudents(state, resource.courseId)[0];
  const studyState = getResourceStudyState(resource, demoStudent);
  const revisionDelta = getResourceRevisionDelta(resource, state);
  const [deltaExpanded, setDeltaExpanded] = useState(true);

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
    (resource.fileType === "slides" && !resource.hasLocalBlob) ||
    Boolean(resource.mediaUnavailable);

  const resolveBlob = async () => {
    if (resource.hasLocalBlob) {
      const stored = await getFileBlob(resource.id);
      if (stored) return stored;
      throw new Error("This file is unavailable in this browser. Ask your professor to replace it, or open it on the device where it was uploaded.");
    }
    return createSeededResourceBlob(resource);
  };

  const handleLoadPreview = async () => {
    setLoadingPreview(true);
    setFileError("");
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
    } catch (err) {
      setFileError(err.message || "Unable to open this file. Please retry.");
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleDownload = async () => {
    setFileError("");
    try {
    const blob = await resolveBlob();
    recordAccess(resource.id, "downloadRequested");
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
    } catch (err) { setFileError(err.message || "Unable to download this file. Please retry."); }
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
          <span className="text-[13px] text-[var(--muted)] break-all">
            {resource.originalFilename}
          </span>
          <span className="rounded-[var(--radius-sm)] bg-[var(--surface)] border border-[var(--border)] px-2 py-0.5 text-[13px] font-medium text-[var(--ink)] tabular-nums">
            {getFileTypeLabel(resource.fileType)} · {resource.size}
          </span>
          {resource.required && (
            <span className="rounded-[var(--radius-sm)] bg-[var(--selected)] px-2 py-0.5 text-[13px] font-semibold text-[var(--primary)]">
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
            {studyState.updatedSinceCompletion && !revisionDelta.hasReviewedLatest && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => markRevisionReviewed(resource.id)}
              >
                <CheckCircle2 className="h-4 w-4 text-[var(--success)]" aria-hidden="true" />
                <span>Mark v{resource.version} reviewed</span>
              </Button>
            )}
            <Button
              variant={isCompleted ? "success" : "outline"}
              size="sm"
              onClick={() => toggleComplete(resource.id)}
              aria-pressed={isCompleted}
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>{isCompleted ? "Mark incomplete" : "Mark complete"}</span>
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
        {/* Professor Course Management & Fact Editing Bar */}
        {state.role !== "student" && (onCorrectFact || onEditResource || onReplaceFile) && (
          <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)] p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[13px] font-semibold text-[var(--ink)]">
                  Professor actions
                </div>
                <p className="text-[12px] text-[var(--muted)]">
                  {linkedFacts[0]?.fact
                    ? `${linkedFacts[0].fact.label}: ${formatFactDisplayValue(linkedFacts[0].fact, linkedFacts[0].fact.value, false)} · Change the deadline without replacing the original document.`
                    : "Add a submission deadline or class detail without replacing the original file."}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {onCorrectFact && (
                  <Button
                    variant="outline"
                    size="xs"
                    onClick={() => {
                      onClose();
                      onCorrectFact(resource);
                    }}
                    className={
                      linkedFacts[0]?.fact
                        ? "border-[var(--correction-border)] bg-[var(--correction-bg)] text-[var(--correction)]"
                        : undefined
                    }
                  >
                    <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{linkedFacts[0]?.fact ? "Edit deadline" : "Add deadline"}</span>
                  </Button>
                )}
                {onEditResource && (
                  <Button
                    variant="outline"
                    size="xs"
                    onClick={() => {
                      onClose();
                      onEditResource(resource);
                    }}
                  >
                    <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Edit details</span>
                  </Button>
                )}
                {onReplaceFile && (
                  <Button
                    variant="outline"
                    size="xs"
                    onClick={() => {
                      onClose();
                      onReplaceFile(resource);
                    }}
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Replace file</span>
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Study progress status indicator (Student) */}
        {state.role === "student" && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-muted)] px-3.5 py-2 text-[13px]">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={
                  isCompleted
                    ? "font-semibold text-[var(--success)]"
                    : studyState.status === "opened"
                    ? "font-medium text-[var(--ink)]"
                    : "text-[var(--muted)]"
                }
              >
                {studyState.label}
              </span>
              {studyState.completedAt && isCompleted && (
                <span className="text-[var(--muted)] tabular-nums">
                  · {formatTimestamp(studyState.completedAt)}
                </span>
              )}
            </div>
            {studyState.updatedSinceCompletion && (
              <span
                className={
                  revisionDelta.hasReviewedLatest
                    ? "font-medium text-[var(--success)]"
                    : "font-medium text-[var(--correction)]"
                }
              >
                {revisionDelta.hasReviewedLatest
                  ? `Revision v${resource.version} reviewed`
                  : `Updated since you completed this material (v${studyState.completedVersion} → v${resource.version})`}
              </span>
            )}
          </div>
        )}

        {/* 1. Freshness Layer Correction Slip ALWAYS above preview and download */}
        {linkedFacts.map((item) => {
          const staleForFact = staleFacts.find((s) => s.fact.id === item.fact.id) || null;
          const changeId = item.latestChange?.id;
          const corrAck = changeId ? state.acknowledgedCorrections?.[changeId] || null : null;
          return (
            <FreshnessNotice
              key={item.fact.id}
              variant="slip"
              fact={item.fact}
              latestChange={item.latestChange}
              changes={item.changes}
              page={item.link.page}
              staleInfo={staleForFact}
              acknowledgedCorrection={corrAck}
              onAcknowledgeCorrection={
                state.role === "student" && changeId
                  ? () => acknowledgeCorrection(changeId, item.fact.id, item.latestChange.revision)
                  : undefined
              }
            />
          );
        })}

        {/* Version update & Revision Delta notice if file was replaced */}
        {(resource.version > 1 || revisionDelta.hasCumulativeDelta) && (
          <div data-freshness-reveal="" className="rounded-[var(--radius-md)] border border-[var(--success)]/25 bg-[var(--success-bg)] p-3.5 text-sm space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 font-semibold text-[var(--success)]">
              <span className="flex items-center gap-1.5">
                <History className="h-4 w-4" aria-hidden="true" />
                <span>
                  {revisionDelta.hasCumulativeDelta
                    ? `Updated since v${revisionDelta.completedVersion} · Now Version ${resource.version}`
                    : `Updated file · Version ${resource.version}`}
                </span>
              </span>
              <span className="text-[13px] font-normal text-[var(--muted)] tabular-nums">
                {formatDateTime(resource.updatedAt)}
              </span>
            </div>

            {revisionDelta.summaryLines.length > 0 ? (
              <div className="space-y-1">
                {revisionDelta.summaryLines.map((line) => (
                  <p key={line.version} className="text-sm text-[var(--ink)]">
                    <strong className="font-semibold">v{line.version}:</strong> {line.summary}
                  </p>
                ))}
              </div>
            ) : (
              resource.versionNote && <p className="text-sm text-[var(--ink)]">{resource.versionNote}</p>
            )}

            {(revisionDelta.changedSections.length > 0 ||
              revisionDelta.reviewInstructions ||
              revisionDelta.hasCumulativeDelta) && (
              <div className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface)] p-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setDeltaExpanded((prev) => !prev)}
                    className="text-[13px] font-semibold text-[var(--primary)] hover:underline cursor-pointer"
                    aria-expanded={deltaExpanded}
                  >
                    {deltaExpanded ? "Hide changed sections" : "Review changed sections"}
                  </button>
                  {revisionDelta.estimatedReviewMinutes > 0 && (
                    <span className="text-[12px] text-[var(--muted)] tabular-nums">
                      ~{revisionDelta.estimatedReviewMinutes} min targeted review
                    </span>
                  )}
                </div>

                <AnimatedAccordion open={deltaExpanded}>
                  <div className="space-y-2">
                    {revisionDelta.changedSections.length > 0 && (
                      <div>
                        <span className="sr-only">Changed areas: </span>
                        <div className="flex flex-wrap gap-1.5">
                          {revisionDelta.changedSections.map((sec) => (
                            <span
                              key={sec}
                              className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-muted)] px-2 py-0.5 text-[12px] font-medium text-[var(--ink)]"
                            >
                              {sec}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    {revisionDelta.reviewInstructions && (
                      <p className="text-[13px] text-[var(--ink)]">
                        <strong className="font-medium">Focus:</strong>{" "}
                        {revisionDelta.reviewInstructions}
                      </p>
                    )}
                    {state.role === "student" && revisionDelta.hasCumulativeDelta && (
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        {revisionDelta.hasReviewedLatest ? (
                          <span className="inline-flex items-center gap-1 text-[13px] font-medium text-[var(--success)]">
                            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                            <span>
                              Revision reviewed (completion from v{revisionDelta.completedVersion} preserved)
                            </span>
                          </span>
                        ) : (
                          <Button
                            variant="primary"
                            size="xs"
                            onClick={() => markRevisionReviewed(resource.id)}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Mark revision reviewed</span>
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                </AnimatedAccordion>
              </div>
            )}

            {staleFileVersion && (
              <p className="text-[13px] font-medium text-[var(--correction)]">
                You previously opened Version {staleFileVersion.previousVersion}. Please use Version{" "}
                {staleFileVersion.currentVersion} below.
              </p>
            )}
          </div>
        )}

        {fileError && <p role="alert" className="rounded-md bg-[var(--error-bg)] p-4 text-sm text-[var(--error)]">{fileError}</p>}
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

        <ResourceLearningRepairPanel resource={resource} mod={mod} />

        {/* On-demand preview area */}
        {previewLoaded && previewUrl && (
          <div className="overflow-hidden rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)]">
            <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[13px] text-[var(--muted)]">
              <span>Original PDF preview (unchanged · Version {resource.version})</span>
              <a
                href={previewUrl}
                target="_blank"
                rel="noreferrer"
                className="font-medium text-[var(--link)] hover:underline"
              >
                Open in new tab
              </a>
            </div>
            <object
              data={previewUrl}
              type="application/pdf"
              className="h-[320px] sm:h-[440px] w-full"
              aria-label={`Preview of ${resource.title}`}
            >
              <div className="p-6 text-center text-sm text-[var(--muted)]">
                Inline PDF preview is not supported by this browser.{" "}
                <button
                  type="button"
                  onClick={handleDownload}
                  className="font-semibold text-[var(--link)] underline cursor-pointer"
                >
                  Download {resource.originalFilename}
                </button>
              </div>
            </object>
          </div>
        )}

        {previewLoaded && previewText !== null && (
          <div className="overflow-hidden rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)]">
            <div className="border-b border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[13px] font-medium text-[var(--muted)]">
              {resource.originalFilename}
            </div>
            <pre className="max-h-[360px] overflow-auto p-4 text-[13px] leading-relaxed text-[var(--ink)] whitespace-pre-wrap">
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
            <span className="text-[13px] font-medium">{resource.originalFilename}</span> locally.
          </div>
        )}

        {!readingMode && (
          <div className="border-t border-[var(--border)] bg-[var(--surface)] py-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-sm font-semibold text-[var(--ink)]">Resource details</h3>
              <span className="text-[12px] text-[var(--muted)]">Resource Passport · Metadata &amp; purpose</span>
            </div>
            <dl className="mt-3 grid grid-cols-1 gap-x-4 gap-y-2.5 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-[13px] text-[var(--muted)]">Original filename</dt>
                <dd className="text-[13px] font-medium text-[var(--ink)] break-all">
                  {resource.originalFilename}
                </dd>
              </div>
              <div>
                <dt className="text-[13px] text-[var(--muted)]">File format &amp; size</dt>
                <dd className="text-[var(--ink)] tabular-nums">
                  {getResourceFormatMeta(resource).label} · {resource.size}
                </dd>
              </div>
              <div>
                <dt className="text-[13px] text-[var(--muted)]">Academic purpose</dt>
                <dd className="text-[var(--ink)]">
                  {getResourcePurposeLabel(resource) || "General course material"}
                </dd>
              </div>
              <div>
                <dt className="text-[13px] text-[var(--muted)]">Estimated study time</dt>
                <dd className="text-[var(--ink)]">
                  {resource.estimatedMinutes ? `${resource.estimatedMinutes} minutes` : "Not specified"}
                </dd>
              </div>
              <div>
                <dt className="text-[13px] text-[var(--muted)]">Importance</dt>
                <dd className="text-[var(--ink)]">
                  {resource.required ? "Required reading" : "Optional / supplementary"}
                </dd>
              </div>
              <div>
                <dt className="text-[13px] text-[var(--muted)]">Current version</dt>
                <dd className="text-[var(--ink)] tabular-nums">Version {resource.version}</dd>
              </div>
              {(resource.uploadedAt || resource.updatedAt) && (
                <div>
                  <dt className="text-[13px] text-[var(--muted)]">Uploaded</dt>
                  <dd className="text-[var(--ink)] tabular-nums">
                    {formatDateTime(resource.uploadedAt || resource.updatedAt)}
                  </dd>
                </div>
              )}
              {resource.updatedAt &&
                resource.uploadedAt &&
                resource.updatedAt !== resource.uploadedAt && (
                  <div>
                    <dt className="text-[13px] text-[var(--muted)]">Last updated</dt>
                    <dd className="text-[var(--ink)] tabular-nums">
                      {formatDateTime(resource.updatedAt)}
                    </dd>
                  </div>
                )}
            </dl>

            {resource.whyItMatters && (
              <div className="mt-3 border-t border-[var(--border)] pt-3">
                <span className="block text-[13px] font-medium text-[var(--muted)]">
                  Why it matters
                </span>
                <p className="mt-0.5 text-sm text-[var(--ink)]">{resource.whyItMatters}</p>
              </div>
            )}

            {resource.description && (
              <div className="mt-3 border-t border-[var(--border)] pt-3">
                <span className="block text-[13px] font-medium text-[var(--muted)]">Description</span>
                <p className="mt-0.5 text-sm text-[var(--ink)]">{resource.description}</p>
              </div>
            )}

            {resource.accessibleFormats?.length > 0 && (
              <div className="mt-3 border-t border-[var(--border)] pt-3">
                <span className="block text-[13px] font-medium text-[var(--muted)]">
                  Available accessible formats
                </span>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {resource.accessibleFormats.map((fmt) => (
                    <span
                      key={fmt}
                      className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[13px] text-[var(--ink)]"
                    >
                      {fmt}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {relatedAnnouncement && onOpenAnnouncement && (
              <div className="mt-3 border-t border-[var(--border)] pt-3">
                <span className="block text-[13px] font-medium text-[var(--muted)]">
                  Related announcement
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAnnouncement(relatedAnnouncement.id);
                  }}
                  className="mt-0.5 text-left text-sm font-medium text-[var(--link)] hover:underline cursor-pointer"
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
  onCorrectFact,
  onEditResource,
  onReplaceFile,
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
      onCorrectFact={onCorrectFact}
      onEditResource={onEditResource}
      onReplaceFile={onReplaceFile}
    />
  );
}
