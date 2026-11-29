import { useRef } from "react";
import { AnimatedNumber } from "@/components/motion/MotionSystem";
import { useNumericTween } from "@/components/motion/hooks";
import { cn } from "@/lib/utils";

/**
 * Lightweight, matte Soft Academic SVG donut chart with screen-reader summary and numeric legend.
 * Expects mutually exclusive segments: [{ label, value, color }].
 */
export function SoftDonutChart({
  segments = [],
  total = 0,
  centerValue = "0%",
  centerLabel = "",
  ariaSummary = "",
  size = 124,
  strokeWidth = 14,
  className,
  layout = "row",
  showLegend = true,
}) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const center = size / 2;

  const arcRefs = useRef([]);
  const centerRef = useRef(null);
  const computedSegments = [];
  let runningFraction = 0;
  for (const seg of segments) {
    const val = Math.max(0, Number.isFinite(seg.value) ? seg.value : 0);
    const fraction = total > 0 ? Math.min(1, val / total) : 0;
    computedSegments.push({
      ...seg,
      val,
      fraction,
      dashLength: fraction * circumference,
      offsetFraction: runningFraction,
    });
    runningFraction += fraction;
  }

  const parsedCenter = /^(-?\d+(?:\.\d+)?)(.*)$/.exec(String(centerValue));
  const centerNumber = parsedCenter ? Number(parsedCenter[1]) : 0;
  const suffix = parsedCenter?.[2] || '';
  const decimals = parsedCenter?.[1].split('.')[1]?.length || 0;
  useNumericTween([...computedSegments.map(s => s.fraction), centerNumber], values => {
    let offset = 0;
    computedSegments.forEach((seg, index) => {
      const circle = arcRefs.current[index];
      const fraction = values[index] || 0;
      if (circle) { circle.setAttribute('stroke-dasharray', `${fraction * circumference} ${circumference}`); circle.setAttribute('stroke-dashoffset', `${-offset * circumference}`); }
      offset += fraction;
    });
    if (centerRef.current && parsedCenter) centerRef.current.textContent = values.at(-1).toFixed(decimals) + suffix;
  });

  return (
    <div
      className={cn(
        "flex",
        layout === "col"
          ? "flex-col items-start gap-3"
          : "flex-col gap-4 sm:flex-row sm:items-center",
        className
      )}
    >
      <div className="relative shrink-0 bg-[var(--surface)]" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          role="img"
          aria-label={ariaSummary || `${centerValue} ${centerLabel}`.trim()}
          className="-rotate-90"
        >
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="#E5E7EB"
            strokeWidth={strokeWidth}
          />
          {total > 0 &&
            computedSegments.map((seg, index) => (
                <circle
                  key={seg.label}
                  ref={el => { arcRefs.current[index] = el; }}
                  cx={center}
                  cy={center}
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth={strokeWidth}
                  strokeDasharray={`${seg.dashLength} ${circumference}`}
                  strokeDashoffset={-(seg.offsetFraction * circumference)}
                  strokeLinecap="butt"
                  data-motion-arc={seg.label}
                />
              )
            )}
        </svg>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-2">
          <span
            className={cn(
              "font-semibold leading-none tracking-tight text-[var(--ink)] tabular-nums",
              size <= 80 ? "text-[14px]" : "text-[20px]"
            )}
          >
            <span role="img" aria-label={String(centerValue)}><span aria-hidden="true" ref={centerRef}>{centerValue}</span></span>
          </span>
          {centerLabel && (
            <span className="mt-1 text-[11px] font-medium leading-tight text-[var(--muted)]">
              {centerLabel}
            </span>
          )}
        </div>
      </div>

      {showLegend && (
        <ul className="w-full min-w-0 flex-1 space-y-1.5 text-[13px]" aria-label="Chart breakdown">
          {computedSegments.map((seg) => (
            <li key={seg.label} className="flex items-center justify-between gap-3">
              <span className="flex min-w-0 items-center gap-2 text-[var(--ink)]">
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 shrink-0 rounded-[2px] border border-[var(--border-control)]/40"
                  style={{ backgroundColor: seg.color }}
                />
                <span className="truncate">{seg.label}</span>
              </span>
              <span className="shrink-0 font-semibold text-[var(--ink)] tabular-nums">
                <AnimatedNumber value={seg.val} duration={1} />
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
