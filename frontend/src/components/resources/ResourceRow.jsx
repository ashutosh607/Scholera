import {
  Bookmark,
  CheckCircle2,
  Download,
  ExternalLink,
  FilePenLine,
  RefreshCw,
  Trash2,
  Eye,
  EyeOff,
} from "lucide-react";
import { FileTile, getFileTypeLabel } from "@/components/common/FileTile";
import { FreshnessNotice } from "@/components/freshness/FreshnessNotice";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function ResourceRow({
  resource,
  moduleName,
  role = "student",
  linkedFacts = [],
  isBookmarked = false,
  isCompleted = false,
  onOpen,
  onDownload,
  onToggleBookmark,
  // Professor handlers
  onCorrectFact,
  onReplaceFile,
  onTogglePublish,
  onToggleRequired,
  onDelete,
}) {
  const isDraft = resource.status === "draft";
  const primaryFactItem = linkedFacts[0] || null;

  return (
    <div
      className={cn(
        "group flex flex-col gap-3 border-b border-[var(--border)] bg-[var(--surface)] px-4 py-3.5 transition-colors duration-120 last:border-b-0 sm:flex-row sm:items-center sm:justify-between",
        isDraft && "bg-[var(--surface-muted)]/60"
      )}
    >
      {/* Left: File tile + title + metadata */}
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <FileTile type={resource.fileType} size="md" className="mt-0.5" />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <button
              type="button"
              onClick={() => onOpen(resource)}
              className="text-left text-[15px] font-semibold leading-snug text-[var(--ink)] hover:text-[var(--primary)] hover:underline cursor-pointer break-words"
            >
              {resource.title}
            </button>

            {resource.required && (
              <span className="inline-flex items-center rounded-[var(--radius-sm)] bg-[var(--selected)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--primary)]">
                Required
              </span>
            )}

            {resource.version > 1 && (
              <span className="inline-flex items-center rounded-[var(--radius-sm)] bg-[var(--sage)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--teal)]">
                Updated v{resource.version}
              </span>
            )}

            {resource.isNew && role === "student" && !isDraft && (
              <span className="inline-flex items-center rounded-[var(--radius-sm)] border border-[var(--teal)]/25 bg-[var(--sage)]/60 px-1.5 py-0.5 text-[11px] font-medium text-[var(--teal)]">
                New
              </span>
            )}

            {isDraft && (
              <span className="inline-flex items-center rounded-[var(--radius-sm)] border border-[var(--border-control)] bg-[var(--surface)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--muted)]">
                Draft · Hidden from students
              </span>
            )}

            {role === "student" && isCompleted && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--teal)]">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reviewed</span>
              </span>
            )}
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-[var(--muted)]">
            <span className="font-code text-xs">{resource.originalFilename}</span>
            <span aria-hidden="true">·</span>
            <span>{getFileTypeLabel(resource.fileType)}</span>
            {resource.size && (
              <>
                <span aria-hidden="true">·</span>
                <span>{resource.size}</span>
              </>
            )}
            {moduleName && (
              <>
                <span aria-hidden="true">·</span>
                <span>{moduleName}</span>
              </>
            )}
          </div>

          {primaryFactItem && (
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

      {/* Right: Actions */}
      <div className="flex flex-wrap items-center gap-1.5 sm:shrink-0">
        {role === "student" ? (
          <>
            <button
              type="button"
              onClick={() => onToggleBookmark?.(resource.id)}
              aria-label={isBookmarked ? `Remove ${resource.title} from saved` : `Save ${resource.title}`}
              aria-pressed={isBookmarked}
              className={cn(
                "inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-sm)] border transition-colors duration-120 cursor-pointer",
                isBookmarked
                  ? "border-[var(--primary)]/30 bg-[var(--selected)] text-[var(--primary)]"
                  : "border-transparent text-[var(--muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--ink)]"
              )}
            >
              <Bookmark
                className="h-4 w-4"
                fill={isBookmarked ? "currentColor" : "none"}
                strokeWidth={1.85}
              />
            </button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => onOpen(resource)}
              className="min-h-10"
            >
              {resource.externalUrl ? (
                <>
                  <span>Details</span>
                </>
              ) : (
                <span>Open</span>
              )}
            </Button>

            {resource.externalUrl ? (
              <a
                href={resource.externalUrl}
                target="_blank"
                rel="noreferrer"
                onClick={() => onDownload?.(resource, "open")}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-1.5 text-sm font-medium text-[var(--ink)] hover:bg-[var(--selected)]"
              >
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
                <span>Visit</span>
              </a>
            ) : (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onDownload?.(resource)}
                aria-label={`Download ${resource.title} (${resource.size})`}
                className="min-h-10 text-[var(--teal)] hover:bg-[var(--sage)]/60"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Download</span>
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
                className="min-h-9 border-[var(--correction-border)] bg-[var(--correction-bg)] text-[var(--correction)] hover:bg-[#fae7bf]"
              >
                <FilePenLine className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Correct course info</span>
              </Button>
            )}

            <Button
              variant="outline"
              size="sm"
              onClick={() => onToggleRequired?.(resource)}
              className="min-h-9"
              title="Toggle Required or Optional"
            >
              {resource.required ? "Set Optional" : "Set Required"}
            </Button>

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
              variant="ghost"
              size="sm"
              onClick={() => onTogglePublish?.(resource)}
              className="min-h-9"
              title={isDraft ? "Publish to students" : "Unpublish to draft"}
            >
              {isDraft ? (
                <>
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Publish</span>
                </>
              ) : (
                <>
                  <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Unpublish</span>
                </>
              )}
            </Button>

            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => onDelete?.(resource)}
              aria-label={`Delete ${resource.title}`}
              className="min-h-9 min-w-9 text-[var(--error)] hover:bg-[var(--error-bg)]"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
