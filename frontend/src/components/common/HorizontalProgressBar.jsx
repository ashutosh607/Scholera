import { cn } from "@/lib/utils";

export function HorizontalProgressBar({
  value = 0,
  max = 100,
  label = "Progress",
  color = "var(--primary)",
  heightClass = "h-2",
  className,
}) {
  const safeMax = max > 0 ? max : 100;
  const clampedValue = Math.max(0, Math.min(safeMax, value));
  const pct = max > 0 ? Math.min(100, Math.round((clampedValue / max) * 100)) : 0;

  return (
    <div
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
      <div
        className="h-full rounded-full transition-[width] duration-180 ease-out"
        style={{ width: `${pct}%`, backgroundColor: color }}
      />
    </div>
  );
}
