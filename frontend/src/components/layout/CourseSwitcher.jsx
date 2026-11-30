import { useMotionReduced } from "@/components/motion/preferences";
import { AnimatePresence, motion } from "motion/react";
import { timing, easing } from "@/components/motion/tokens";
import { useEffect, useId, useRef, useState } from "react";
import { BookOpen, Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export function CourseSwitcher({
  courses = [],
  activeCourse,
  onSelectCourse,
  variant = "sidebar",
  label = "Current course",
}) {
  const reduced = useMotionReduced();
  const [open, setOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const optionRefs = useRef([]);
  const listboxId = useId();
  useEffect(() => {
    const popup = containerRef.current?.querySelector("[data-course-popup]");
    if (popup) { popup.inert = !open; popup.setAttribute("aria-hidden", String(!open)); }
  }, [open]);
  const headingId = useId();

  const activeIndex = courses.findIndex((c) => c.id === activeCourse?.id);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (open && highlightedIndex >= 0) {
      optionRefs.current[highlightedIndex]?.scrollIntoView({ block: "nearest" });
    }
  }, [open, highlightedIndex]);

  const openDropdown = (initialIndex) => {
    setHighlightedIndex(initialIndex >= 0 ? initialIndex : Math.max(0, activeIndex));
    setOpen(true);
  };

  const selectAndClose = (courseId) => {
    onSelectCourse?.(courseId);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleKeyDown = (e) => {
    if (!courses.length) return;
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        openDropdown(activeIndex >= 0 ? activeIndex : 0);
      }
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev + 1) % courses.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev - 1 + courses.length) % courses.length);
    } else if (e.key === "Home") {
      e.preventDefault();
      setHighlightedIndex(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setHighlightedIndex(courses.length - 1);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      const target = courses[highlightedIndex >= 0 ? highlightedIndex : activeIndex];
      if (target) selectAndClose(target.id);
    } else if (e.key === "Tab") {
      setOpen(false);
    }
  };

  const semesterShort = (sem) => (sem || "Semester IV").split("·")[0].trim();

  return (
    <div ref={containerRef} className="relative" onKeyDown={handleKeyDown}>
      {variant === "sidebar" ? (
        <button
          ref={triggerRef}
          type="button"
          aria-label={label}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? listboxId : undefined}
          onClick={() => (open ? setOpen(false) : openDropdown(activeIndex))}
          className={cn(
            "w-full rounded-[var(--radius-md)] border bg-[var(--surface)] px-3 py-2.5 text-left transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus)]",
            open
              ? "border-[var(--accent)] ring-2 ring-[var(--soft-blue)]"
              : "border-[var(--border)] hover:border-[var(--border-control)]"
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11.5px] font-semibold text-[var(--accent)]">
              {activeCourse?.code}
            </span>
            <ChevronDown
              className={cn(
                "h-3.5 w-3.5 shrink-0 text-[var(--muted)] transition-transform duration-150",
                open && "rotate-180 text-[var(--accent)]"
              )}
              aria-hidden="true"
            />
          </div>
          <div className="mt-0.5 text-[13px] font-semibold leading-snug text-[var(--ink)] break-words">
            {activeCourse?.title}
          </div>
          <div className="mt-0.5 text-[11.5px] text-[var(--muted)]">
            {semesterShort(activeCourse?.semester)}
          </div>
        </button>
      ) : (
        <button
          ref={triggerRef}
          type="button"
          aria-label={label}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? listboxId : undefined}
          onClick={() => (open ? setOpen(false) : openDropdown(activeIndex))}
          className="mt-0.5 flex w-full max-w-full items-center gap-1 text-left text-[13px] font-medium text-[var(--body)] hover:text-[var(--ink)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus)] rounded"
        >
          <span className="truncate">
            {activeCourse?.code} · {activeCourse?.title}
          </span>
          <ChevronDown
            className={cn(
              "h-3.5 w-3.5 shrink-0 text-[var(--muted)] transition-transform duration-150",
              open && "rotate-180 text-[var(--accent)]"
            )}
            aria-hidden="true"
          />
        </button>
      )}

      <AnimatePresence>
      {open && (
        <motion.div data-course-popup="" data-lenis-prevent=""
          initial={{ opacity: 0, y: reduced ? 0 : -4, scale: reduced ? 1 : .98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, transition: { duration: reduced ? 0 : .12 } }}
          transition={{ duration: reduced ? 0 : timing.popover, ease: easing.entrance }}
          className={cn(
            "absolute top-full z-50 mt-1.5 rounded-[11px] border border-[var(--border)] bg-[var(--surface)] overflow-hidden",
            variant === "sidebar"
              ? "left-0 right-0 w-full"
              : "left-0 w-[264px] max-w-[calc(100vw-24px)]"
          )}
          style={{ boxShadow: "var(--shadow-overlay)", transformOrigin: "top left" }}
        >
          <div
            id={headingId}
            className="border-b border-[var(--border)]/70 px-3 py-2 text-[11.5px] font-semibold tracking-[0.02em] text-[var(--muted)]"
          >
            Switch course
          </div>
          <ul
            id={listboxId}
            role="listbox"
            aria-labelledby={headingId}
            aria-activedescendant={
              highlightedIndex >= 0 && courses[highlightedIndex]
                ? `${listboxId}-opt-${courses[highlightedIndex].id}`
                : undefined
            }
            className="max-h-[280px] overflow-y-auto p-1.5 space-y-1"
          >
            {courses.map((course, idx) => {
              const isSelected = course.id === activeCourse?.id;
              const isHighlighted = idx === highlightedIndex;
              return (
                <li
                  key={course.id}
                  id={`${listboxId}-opt-${course.id}`}
                  ref={(el) => {
                    optionRefs.current[idx] = el;
                  }}
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setHighlightedIndex(idx)}
                  onClick={() => selectAndClose(course.id)}
                  className={cn(
                    "flex items-start gap-2.5 rounded-[8px] px-2.5 py-2 text-left transition-colors duration-150 cursor-pointer",
                    isSelected
                      ? "bg-[var(--soft-blue)]"
                      : isHighlighted
                      ? "bg-[var(--surface-muted)]"
                      : "hover:bg-[var(--surface-muted)]",
                    isHighlighted && !isSelected && "ring-1 ring-[var(--border-control)]"
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[6px]",
                      isSelected
                        ? "bg-white text-[var(--accent)]"
                        : "bg-[var(--surface-muted)] text-[var(--muted)]"
                    )}
                  >
                    <BookOpen className="h-3.5 w-3.5" strokeWidth={1.85} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-[11.5px]">
                      <span
                        className={cn(
                          "font-semibold",
                          isSelected ? "text-[var(--accent)]" : "text-[var(--ink)]"
                        )}
                      >
                        {course.code}
                      </span>
                      {course.semester && (
                        <>
                          <span aria-hidden="true" className="text-[var(--muted)]">
                            ·
                          </span>
                          <span className="truncate text-[var(--muted)]">
                            {semesterShort(course.semester)}
                          </span>
                        </>
                      )}
                    </div>
                    <div className="mt-0.5 text-[12.5px] font-medium leading-snug text-[var(--ink)] break-words">
                      {course.title}
                    </div>
                  </div>
                  {isSelected && (
                    <Check
                      className="mt-1 h-4 w-4 shrink-0 text-[var(--accent)]"
                      strokeWidth={2.2}
                      aria-hidden="true"
                    />
                  )}
                </li>
              );
            })}
          </ul>
        </motion.div>
      )}
      </AnimatePresence>
    </div>
  );
}
