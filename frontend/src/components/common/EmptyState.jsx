import { cn } from "@/lib/utils";
import { EmptyCourseIllustration } from "./AcademicIllustrations";

export function EmptyState({
  title,
  description,
  action,
  secondaryAction,
  showIllustration = false,
  className,
}) {
  return (
    <div
      data-motion-empty=""
      className={cn(
        "flex flex-col items-center justify-center rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-6 py-12 text-center",
        className
      )}
    >
      {showIllustration && <EmptyCourseIllustration className="mb-4 h-24 w-32" />}
      <h3 className="text-[19px] font-semibold tracking-tight text-[var(--ink)]">
        {title}
      </h3>
      {description && (
        <p className="mt-1.5 max-w-md text-sm leading-relaxed text-[var(--muted)]">
          {description}
        </p>
      )}
      {(action || secondaryAction) && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          {action}
          {secondaryAction}
        </div>
      )}
    </div>
  );
}
