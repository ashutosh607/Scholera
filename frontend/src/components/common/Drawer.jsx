import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export function Drawer({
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
  const previousFocusRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    previousFocusRef.current = document.activeElement;
    const timer = setTimeout(() => {
      panelRef.current?.focus();
    }, 10);

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";

    return () => {
      clearTimeout(timer);
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
      previousFocusRef.current?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#172B4D]/35"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className={cn(
          "flex h-full w-full flex-col border-l border-[var(--border)] bg-[var(--surface)] outline-none transition-transform duration-200",
          widthClass,
          className
        )}
        style={{ boxShadow: "var(--shadow-overlay)" }}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border)] bg-[var(--surface-muted)] px-5 py-4">
          <div className="min-w-0">
            {headerBadge && <div className="mb-1.5">{headerBadge}</div>}
            <h2
              id="drawer-title"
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

        <div className="flex-1 overflow-y-auto px-5 py-5">{children}</div>

        {footer && (
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[var(--border)] bg-[var(--surface-muted)] px-5 py-3.5">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
