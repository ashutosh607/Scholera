import { useRef } from "react";
import { cn } from "@/lib/utils";

export function Tabs({ tabs, activeTab, onChange, ariaLabel = "View options", className }) {
  const tabRefs = useRef([]);

  const handleKeyDown = (event, index) => {
    let nextIndex = null;
    if (event.key === "ArrowRight") {
      nextIndex = (index + 1) % tabs.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (index - 1 + tabs.length) % tabs.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = tabs.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      onChange(tabs[nextIndex].id);
      tabRefs.current[nextIndex]?.focus();
    }
  };

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        "flex items-center gap-1 overflow-x-auto border-b border-[var(--border)]",
        className
      )}
    >
      {tabs.map((tab, index) => {
        const isActive = tab.id === activeTab;
        return (
          <button
            key={tab.id}
            ref={(el) => {
              tabRefs.current[index] = el;
            }}
            role="tab"
            type="button"
            aria-selected={isActive}
            tabIndex={isActive ? 0 : -1}
            onClick={() => onChange(tab.id)}
            onKeyDown={(e) => handleKeyDown(e, index)}
            className={cn(
              "relative inline-flex min-h-11 shrink-0 items-center gap-2 px-3.5 py-2 text-[15px] font-medium transition-colors duration-120 cursor-pointer",
              isActive
                ? "text-[var(--primary)]"
                : "text-[var(--muted)] hover:text-[var(--ink)]"
            )}
          >
            <span>{tab.label}</span>
            {typeof tab.count === "number" && (
              <span
                className={cn(
                  "rounded-[var(--radius-sm)] px-1.5 py-0.5 text-xs font-medium",
                  isActive
                    ? "bg-[var(--selected)] text-[var(--primary)]"
                    : "bg-[var(--surface-muted)] text-[var(--muted)]"
                )}
              >
                {tab.count}
              </span>
            )}
            {isActive && (
              <span
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-[2px] bg-[var(--primary)]"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
