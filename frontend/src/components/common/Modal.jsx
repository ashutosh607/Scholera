import { useOverlayMotion } from "@/components/motion/hooks";
import { useId, useRef } from "react";
import { createPortal } from 'react-dom';
import { useDialogFocus } from "./useDialogFocus";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

function ModalBody({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  maxWidth = "max-w-2xl",
  className,
}) {
  const panelRef = useRef(null);
  const overlayRef = useRef(null);
  useOverlayMotion(overlayRef, "dialog");
  const titleId = useId();
  useDialogFocus(open, panelRef, onClose);

  if (!open) return null;

  return createPortal(
    <div
      ref={overlayRef}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center overflow-hidden bg-[#2F3B4B]/35 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className={cn(
          "overlay-panel flex max-h-[100dvh] sm:max-h-[92dvh] w-full flex-col rounded-t-[var(--radius-feature)] sm:rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] outline-none",
          maxWidth,
          className
        )}
        style={{ boxShadow: "var(--shadow-overlay)" }}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border)] px-5 py-4">
          <div className="min-w-0">
            <h2
              id={titleId}
              className="text-[20px] font-semibold leading-snug tracking-tight text-[var(--ink)]"
            >
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 text-sm text-[var(--muted)]">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-sm)] text-[var(--muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--ink)] cursor-pointer"
          >
            <X className="h-5 w-5" strokeWidth={1.85} />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4">{children}</div>

        {footer && (
          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[var(--border)] bg-[var(--surface-muted)] px-5 py-3.5">
            {footer}
          </div>
        )}
      </div>
    </div>, document.body
  );
}

export function Modal(props) { return props.open ? <ModalBody {...props} /> : null; }
