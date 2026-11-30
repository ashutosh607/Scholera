import { useMotionReduced } from "@/components/motion/preferences";
import { LayoutGroup, motion } from "motion/react";
import { useId, useRef } from "react";
import { cn } from "@/lib/utils";
import { AnimatedNumber } from '@/components/motion/MotionSystem';
import { timing, easing } from '@/components/motion/tokens';

export function Tabs({ tabs, activeTab, onChange, ariaLabel = "View options", className }) {
  const groupId = useId();
  const reduced = useMotionReduced();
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
    <LayoutGroup id={groupId}><div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        "flex flex-wrap items-center gap-x-1 gap-y-0 border-b border-[var(--border)]",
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
              "relative inline-flex min-h-11 shrink-0 items-center gap-1 px-2 py-2 text-[13.5px] sm:gap-1.5 sm:px-2.5 sm:text-[14px] font-medium transition-colors duration-120 cursor-pointer",
              isActive
                ? "font-semibold text-[var(--accent)]"
                : "text-[var(--muted)] hover:text-[var(--ink)]"
            )}
          >
            <span>{tab.label}</span>
            {typeof tab.count === "number" && (
              <span
                className={cn(
                  "tabular-nums",
                  isActive ? "text-[var(--accent)]" : "text-[var(--muted)]"
                )}
              >
                (<AnimatedNumber value={tab.count} initialAnimation={false} />)
              </span>
            )}
            {isActive && (
              <motion.span
                layoutId="active-tab"
                transition={{ duration: reduced ? 0 : timing.content, ease: easing.standard }}
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-[2px] bg-[var(--accent)]"
              />
            )}
          </button>
        );
      })}
    </div></LayoutGroup>
  );
}
