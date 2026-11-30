import { useMotionReduced } from "@/components/motion/preferences";
import { useRef } from "react";
import { motion, useInView } from "motion/react";
import { timing, easing } from "@/components/motion/tokens";
import { cn } from "@/lib/utils";

export function HorizontalProgressBar({
  value = 0,
  max = 100,
  label = "Progress",
  color = "var(--primary)",
  heightClass = "h-2",
  className,
}) {
  const reduced = useMotionReduced();
  const ref = useRef(null);
  const seen = useInView(ref, { once: true, initial: typeof IntersectionObserver === "undefined" });
  const visible = typeof IntersectionObserver === "undefined" || seen;
  const safeMax = max > 0 ? max : 100;
  const clampedValue = Math.max(0, Math.min(safeMax, Number.isFinite(value) ? value : 0));
  const pct = max > 0 ? Math.min(100, Math.round((clampedValue / max) * 100)) : 0;

  return (
    <div
      ref={ref}
      role="progressbar"
      aria-label={label}
      aria-valuenow={clampedValue}
      aria-valuemin={0}
      aria-valuemax={safeMax}
      className={cn(
        "w-full overflow-hidden rounded-full bg-[#E5E7EB]",
        heightClass,
        className
      )}
    >
      <motion.div
        initial={{ scaleX: reduced ? pct / 100 : 0 }}
        animate={{ scaleX: reduced || visible ? pct / 100 : 0 }}
        transition={{ duration: reduced ? 0 : timing.progress, ease: easing.entrance }}
        className="h-full w-full rounded-full"
        style={{ transformOrigin: "left", backgroundColor: color }}
      />
    </div>
  );
}

