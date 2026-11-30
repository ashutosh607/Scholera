import { motion, useIsPresent, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import {
  Bookmark,
  CalendarDays,
  CheckCircle2,
  Download,
  Edit3,
  ExternalLink,
  FilePenLine,
  FolderInput,
  GripVertical,
  MoreHorizontal,
  RefreshCw,
  Trash2,
  Eye,
  EyeOff,
} from "lucide-react";
import { FileTile } from "@/components/common/FileTile";
import { FreshnessNotice } from "@/components/freshness/FreshnessNotice";
import { Button } from "@/components/ui/button";
import { formatShortDateTime, getPurposeLabel, getResourceFormatMeta } from "@/utils/format";
import { cn } from "@/lib/utils";

export function ResourceRow({
  resource,
  moduleName,
  role = "student",
  nested = false,
  linkedFacts = [],
  isBookmarked = false,
  isCompleted = false,
  onOpen,
  onDownload,
  onToggleBookmark,
  onCorrectFact,
  onEditResource,
  onMoveToModule,
  onReplaceFile,
  onTogglePublish,
  onToggleRequired,
  onDelete,
  dragHandleProps = null,
  isDragging = false,
  needsRevisionReview = false,
  hasPublishedClarification = false,
}) {
  const present = useIsPresent();
  const reduced = useReducedMotion();
  const isDraft = resource.status === "draft";
  const primaryFactItem = linkedFacts[0] || null;
  const isFactCorrected = Boolean(
    primaryFactItem?.latestChange && primaryFactItem?.fact?.revision > 1
  );
  const hasSecondaryStatus =
    resource.version > 1 ||
    isDraft ||
    resource.mediaUnavailable ||
    (resource.isNew && role === "student" && !isDraft) ||
    (role === "student" && isCompleted) ||
    needsRevisionReview ||
    hasPublishedClarification;
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handlePointerDown = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  return (
    <motion.div initial={false} exit={{ opacity: 0, height: 0, transition: { duration: reduced ? 0 : .16 } }} inert={!present ? true : undefined} aria-hidden={!present ? true : undefined}
      data-resource-module={resource.moduleId}
      data-motion-item={resource.id}
      data-bookmarked={isBookmarked}
      data-completed={isCompleted}
      className={cn(
        "group bg-[var(--surface)] transition-colors duration-[120ms]",
        nested
          ? cn(
              "rounded-[var(--radius-md)] border border-[var(--border)] hover:border-[var(--powder)]",
              role === "student" ? "px-3.5 py-3 sm:px-4 sm:py-3.5" : "p-3 sm:px-3.5"
            )
          : "border-b border-[var(--border)] px-4 py-3.5 last:border-b-0",
        isDraft && (nested ? "bg-[var(--surface-muted)]/70" : "bg-[var(--surface-muted)]/60"),
        isDragging && "opacity-55 ring-1 ring-[var(--accent)]/40"
      )}
    >
      <div
        className={cn(
          "flex flex-col gap-3",
          role === "student"
            ? "sm:flex-row sm:items-start sm:justify-between"
            : "min-[900px]:flex-row min-[900px]:items-start min-[900px]:justify-between"
        )}
      >
        <div className="flex min-w-0 flex-1 items-start gap-2.5">
          {role === "professor" && dragHandleProps && (
            <button
              type="button"
              {...dragHandleProps.attributes}
              {...dragHandleProps.listeners}
              aria-label={`Drag to reorder or move ${resource.title}`}
              title="Drag to reorder or move to another module"
              onClick={(e) => e.stopPropagation()}
              className="mt-1 inline-flex h-8 w-6 shrink-0 items-center justify-center rounded-[var(--radius-sm)] text-[var(--muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--ink)] cursor-grab active:cursor-grabbing touch-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus)]"
            >
              <GripVertical className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
          <FileTile type={resource.fileType} size="md" className="mt-0.5 shrink-0" />

          <div className="min-w-0 flex-1">
            <button
              type="button"
              onClick={() => onOpen(resource)}
              className="max-w-full text-left text-[15.5px] font-semibold leading-snug text-[var(--ink)] hover:text-[var(--accent)] hover:underline cursor-pointer break-words [overflow-wrap:anywhere]"
            >
              {resource.title}
            </button>

            <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[13px] font-normal leading-relaxed text-[var(--muted)]">
              <span>{getResourceFormatMeta(resource).label}</span>
              <span aria-hidden="true">·</span>
              <span
                className={
                  resource.required
                    ? "font-medium text-[var(--ink)]"
                    : "font-medium text-[var(--purple)]"
                }
              >
                {resource.required ? "Required" : "Optional"}
              </span>
              {resource.estimatedMinutes ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{resource.estimatedMinutes} min</span>
                </>
              ) : null}
              {moduleName && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{moduleName}</span>
                </>
              )}
            </div>

            <details className="mt-1">
              <summary className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer select-none">
                <span>File details</span>
              </summary>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-[var(--muted)]">
                <span className="[overflow-wrap:anywhere]">{resource.originalFilename}</span>
                {resource.purpose && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{getPurposeLabel(resource.purpose)}</span>
                  </>
                )}
                {resource.size && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{resource.size}</span>
                  </>
                )}
                {(resource.uploadedAt || resource.updatedAt) && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      Uploaded {formatShortDateTime(resource.uploadedAt || resource.updatedAt)}
                    </span>
                  </>
                )}
              </div>
            </details>

            {hasSecondaryStatus && (
              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] font-medium leading-relaxed">
                {resource.version > 1 && (
                  <span className="text-[var(--success)] tabular-nums">
                    Updated v{resource.version}
                  </span>
                )}
                {resource.mediaUnavailable && (
                  <span className="text-[var(--muted)]">Transcript available</span>
                )}
                {resource.isNew && role === "student" && !isDraft && (
                  <span className="rounded bg-[var(--soft-blue)] px-1.5 py-0.5 text-[11.5px] font-semibold text-[var(--accent)]">
                    New
                  </span>
                )}
                {role === "student" && isCompleted && (
                  <span className="inline-flex items-center gap-1 text-[var(--success)]">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Completed</span>
                  </span>
                )}
                {role === "student" && needsRevisionReview && (
                  <span className="text-[var(--correction)]">
                    Review changes
                  </span>
                )}
                {hasPublishedClarification && !isDraft && (
                  <span className="text-[var(--accent)]">
                    Clarification posted
                  </span>
                )}
                {isDraft && (
                  <span className="inline-flex items-center rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-1.5 py-0.5 text-[12px] font-semibold text-[var(--muted)]">
                    Draft · Hidden from students
                  </span>
                )}
              </div>
            )}

            {primaryFactItem && !isFactCorrected && (
              <div className="mt-1.5">
                <FreshnessNotice
                  variant="row"
                  fact={primaryFactItem.fact}
                  latestChange={primaryFactItem.latestChange}
                />
              </div>
            )}
          </div>
        </div>

        <div
          className={cn(
            "flex flex-wrap items-center gap-1.5 border-t border-[var(--border)]/60 pt-2.5",
            role === "student"
              ? "sm:shrink-0 sm:self-center sm:border-t-0 sm:pt-0 sm:justify-end"
              : "min-[900px]:shrink-0 min-[900px]:self-center min-[900px]:border-t-0 min-[900px]:pt-0 min-[900px]:justify-end"
          )}
        >
          {role === "student" ? (
            <>
              <button
                type="button"
                onClick={() => onToggleBookmark?.(resource.id)}
                title={isBookmarked ? "Remove from saved" : "Save material"}
                aria-label={isBookmarked ? `Remove ${resource.title} from saved` : `Save ${resource.title}`}
                aria-pressed={isBookmarked}
                className={cn(
                  "inline-flex h-10 w-10 sm:h-9 sm:w-9 items-center justify-center rounded-[var(--radius-sm)] border transition-colors duration-150 cursor-pointer",
                  isBookmarked
                    ? "border-[var(--powder)] bg-[var(--soft-blue)] text-[var(--accent)]"
                    : "border-transparent text-[var(--muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--ink)]"
                )}
              >
                <Bookmark
                  className="h-4 w-4"
                  fill={isBookmarked ? "currentColor" : "none"}
                  strokeWidth={1.8}
                />
              </button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => onOpen(resource)}
                className="min-h-10 sm:min-h-9 border-[var(--powder)] bg-[var(--soft-blue)] px-3.5 text-[13.5px] font-semibold text-[var(--accent)] hover:bg-[var(--accent)] hover:text-white hover:border-[var(--accent)]"
              >
                <span>{resource.externalUrl ? "Details" : "Open"}</span>
              </Button>

              {resource.externalUrl ? (
                <a
                  href={resource.externalUrl}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => onDownload?.(resource, "open")}
                  title={`Visit ${resource.title}`}
                  className="inline-flex min-h-10 sm:min-h-9 items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-[13.5px] font-medium text-[var(--body)] hover:bg-[var(--surface-muted)] hover:text-[var(--ink)]"
                >
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  <span>Visit</span>
                </a>
              ) : (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onDownload?.(resource)}
                  title={`Download ${resource.title} (${resource.size})`}
                  aria-label={`Download ${resource.title} (${resource.size})`}
                  className="min-h-10 sm:min-h-9 px-2.5 text-[13.5px] font-medium text-[var(--body)] hover:bg-[var(--surface-muted)] hover:text-[var(--ink)]"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>{resource.mediaUnavailable ? "Transcript" : "Download"}</span>
                </Button>
              )}
            </>
          ) : (
          <>
            {primaryFactItem && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onCorrectFact?.(resource)}
                aria-label={`Correct course info — Edit deadline for ${resource.title}`}
                className="min-h-9 border-[var(--correction-border)] bg-[var(--correction-bg)] text-[var(--correction)] hover:bg-[#fae7bf]"
              >
                <FilePenLine className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {primaryFactItem.fact.kind === "deadline" ? "Edit deadline" : "Correct course info"}
                </span>
              </Button>
            )}

            <Button
              variant="outline"
              size="sm"
              onClick={() => onReplaceFile?.(resource)}
              className="min-h-9"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Replace file</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => onEditResource?.(resource)}
              className="min-h-9"
              title="Edit metadata or move to another module"
            >
              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Edit / Move</span>
            </Button>

            {/* Accessible More menu for secondary professor actions */}
            <div ref={menuRef} className="relative">
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => setMenuOpen((v) => !v)}
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                aria-label={`More actions for ${resource.title}`}
                className="min-h-9 min-w-9 border border-transparent hover:border-[var(--border)]"
              >
                <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
              </Button>

              {menuOpen && (
                <div
                  role="menu"
                  aria-label={`Actions for ${resource.title}`}
                  className="absolute right-0 top-full z-20 mt-1 w-56 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] py-1"
                  style={{ boxShadow: "var(--shadow-overlay)" }}
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onCorrectFact?.(resource);
                    }}
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-[var(--ink)] hover:bg-[var(--surface-muted)] cursor-pointer"
                  >
                    <CalendarDays className="h-4 w-4 text-[var(--primary)]" aria-hidden="true" />
                    <span>
                      {primaryFactItem
                        ? "Edit deadline / Correct info"
                        : "Add deadline / course info"}
                    </span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onMoveToModule?.(resource);
                    }}
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-[var(--ink)] hover:bg-[var(--surface-muted)] cursor-pointer"
                  >
                    <FolderInput className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                    <span>Move to module</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onToggleRequired?.(resource);
                    }}
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-[var(--ink)] hover:bg-[var(--surface-muted)] cursor-pointer"
                  >
                    <span>{resource.required ? "Set as optional" : "Set as required"}</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onTogglePublish?.(resource);
                    }}
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-[var(--ink)] hover:bg-[var(--surface-muted)] cursor-pointer"
                  >
                    {isDraft ? (
                      <>
                        <Eye className="h-4 w-4 text-[var(--muted)]" aria-hidden="true" />
                        <span>Publish to students</span>
                      </>
                    ) : (
                      <>
                        <EyeOff className="h-4 w-4 text-[var(--muted)]" aria-hidden="true" />
                        <span>Unpublish to draft</span>
                      </>
                    )}
                  </button>
                  <div className="my-1 border-t border-[var(--border)]" />
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onDelete?.(resource);
                    }}
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-[var(--error)] hover:bg-[var(--error-bg)] cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    <span>Delete resource</span>
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </div>
      </div>

      {primaryFactItem && isFactCorrected && (
        <div className="mt-2.5">
          <FreshnessNotice
            variant="row"
            fact={primaryFactItem.fact}
            latestChange={primaryFactItem.latestChange}
            className="w-full px-3 py-2"
          />
        </div>
      )}
    </motion.div>
  );
}
