import { useOverlayMotion } from "@/components/motion/hooks";
import { useId, useRef } from "react";
import { createPortal } from 'react-dom';
import { useDialogFocus } from "./useDialogFocus";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

function DrawerBody({
  open,
  onClose,
  title,
  subtitle,
  headerBadge,
  children,
  footer,
  widthClass = "max-w-2xl",
  className,
}) {
  const panelRef = useRef(null);
  const overlayRef = useRef(null);
  useOverlayMotion(overlayRef, "drawer");
  const titleId = useId();
  useDialogFocus(open, panelRef, onClose);

  if (!open) return null;

  return createPortal(
    <div
      ref={overlayRef}
      className="fixed inset-0 z-50 flex justify-end overflow-hidden bg-[#2F3B4B]/35"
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
          "overlay-panel flex h-dvh w-full flex-col border-l border-[var(--border)] bg-[var(--surface)] outline-none",
          widthClass,
          className
        )}
        style={{ boxShadow: "var(--shadow-overlay)" }}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border)] bg-[var(--surface-muted)] px-5 py-4">
          <div className="min-w-0">
            {headerBadge && <div className="mb-1.5">{headerBadge}</div>}
            <h2
              id={titleId}
              className="text-[21px] font-semibold leading-snug tracking-tight text-[var(--ink)] break-words"
            >
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 text-sm text-[var(--muted)] break-words">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close panel"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-sm)] text-[var(--muted)] hover:bg-[var(--selected)] hover:text-[var(--ink)] cursor-pointer"
          >
            <X className="h-5 w-5" strokeWidth={1.85} />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5">{children}</div>

        {footer && (
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[var(--border)] bg-[var(--surface-muted)] px-5 py-3.5">
            {footer}
          </div>
        )}
      </div>
    </div>, document.body
  );
}

export function Drawer(props) { return props.open ? <DrawerBody {...props} /> : null; }
