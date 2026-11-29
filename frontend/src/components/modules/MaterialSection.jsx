import { AnimatedAccordion } from "@/components/motion/MotionSystem";
import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import { FileTile } from "@/components/common/FileTile";

export function MaterialSection({ group, children }) {
  const [open, setOpen] = useState(false);
  const id = useId();

  return (
    <section className="material-section" data-open={open}>
      <h4>
        <button
          type="button"
          id={`${id}-trigger`}
          aria-expanded={open}
          aria-controls={`${id}-files`}
          onClick={() => setOpen((value) => !value)}
          className="material-section-trigger"
        >
          <FileTile type={group.tileType} className="h-8 w-8 shrink-0" />
          <span className="min-w-0 flex-1 text-left">{group.label}</span>{" "}
          <span className="shrink-0 text-[12px] font-medium text-[var(--muted)] tabular-nums">
            {group.items.length} {group.items.length === 1 ? "file" : "files"}
          </span>
          <ChevronDown aria-hidden="true" className={`h-4 w-4 shrink-0 ${open ? "rotate-180" : ""}`} />
        </button>
      </h4>
      <AnimatedAccordion open={open} id={`${id}-files`} role="region" aria-labelledby={`${id}-trigger`} className="material-section-files">
        {children}
      </AnimatedAccordion>
    </section>
  );
}
