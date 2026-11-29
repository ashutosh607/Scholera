import { useEffect, useRef } from "react";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

export function SearchField({
  id = "course-search",
  label = "Search course materials",
  placeholder = "Find a reading, topic or lab...",
  value,
  onChange,
  onClear,
  enableSlashShortcut = true,
  className,
}) {
  const inputRef = useRef(null);

  useEffect(() => {
    if (!enableSlashShortcut) return;
    const handleKeyDown = (event) => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }
      const tag = document.activeElement?.tagName?.toLowerCase();
      const isEditable =
        tag === "input" ||
        tag === "textarea" ||
        tag === "select" ||
        document.activeElement?.isContentEditable;
      if (isEditable) return;
      event.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [enableSlashShortcut]);

  return (
    <div className={cn("relative", className)}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Search
        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]"
        strokeWidth={1.85}
        aria-hidden="true"
      />
      <input
        ref={inputRef}
        id={id}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-11 sm:h-9 w-full rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface)] pl-9 pr-14 text-[16px] sm:text-[13.5px] text-[var(--ink)] placeholder:text-[var(--muted)] transition-colors duration-120 hover:border-[var(--border-control)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus)] [&::-webkit-search-cancel-button]:hidden"
      />
      <div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-1.5">
        {value ? (
          <button
            type="button"
            onClick={() => {
              if (onClear) onClear();
              else onChange("");
              inputRef.current?.focus();
            }}
            aria-label="Clear search"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] text-[var(--muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--ink)] cursor-pointer"
          >
            <X className="h-4 w-4" strokeWidth={2} />
          </button>
        ) : enableSlashShortcut ? (
          <kbd
            aria-hidden="true"
            className="hidden sm:inline-flex h-6 min-w-6 items-center justify-center rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface-muted)] px-1.5 text-[13px] font-medium text-[var(--muted)]"
          >
            /
          </kbd>
        ) : null}
      </div>
    </div>
  );
}
