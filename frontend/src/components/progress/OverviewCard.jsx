import { AnimatedNumber } from "@/components/motion/MotionSystem";
import { ArrowRight } from "lucide-react";

export function OverviewCard({ title, children }) {
  return <section aria-label={title} className="overview-card">
    <h3 className="text-[15px] font-semibold text-[var(--ink)]">{title}</h3>
    <div className="mt-3 space-y-3 text-[13px]">{children}</div>
  </section>;
}

export function OverviewAction({ children, onClick, icon: Icon, count }) {
  return <button type="button" onClick={onClick} className="overview-action">
    {Icon && <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />}
    <span className="flex-1 text-left">{children}</span>
    {count != null && <span className="tabular-nums text-[var(--muted)]"><AnimatedNumber value={count} /></span>}
    <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
  </button>;
}

export function OverviewStats({ items }) {
  return <dl data-motion-summary="" className="grid grid-cols-3 gap-1.5">
    {items.map(([label, value]) => <div key={label} className="rounded-[6px] bg-[var(--surface-expanded)] px-1.5 py-2">
      <dd className="text-lg font-semibold tabular-nums"><AnimatedNumber value={value} /></dd>
      <dt className="text-[11px] leading-snug [overflow-wrap:normal] text-[var(--muted)]">{label}</dt>
    </div>)}
  </dl>;
}
