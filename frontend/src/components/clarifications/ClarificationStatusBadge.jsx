import { CheckCircle2, Clock, Eye, HelpCircle, MessageSquare, MinusCircle } from "lucide-react";
import { CLARIFICATION_STATUS_META } from "@/utils/learningRepair";

const ICON_BY_STATUS = {
  awaiting_response: Clock,
  under_review: Eye,
  answered: MessageSquare,
  followup_needed: HelpCircle,
  resolved: CheckCircle2,
  withdrawn: MinusCircle,
};

const TONE_CLASSES = {
  amber: "border-[var(--correction-border)] bg-[var(--correction-bg)] text-[var(--correction)]",
  mist: "border-[var(--powder)] bg-[var(--soft-blue)] text-[var(--accent)]",
  success: "border-[var(--success)]/25 bg-[var(--success-bg)] text-[var(--success)]",
  muted: "border-[var(--border)] bg-[var(--surface-muted)] text-[var(--muted)]",
};

export function ClarificationStatusBadge({ status }) {
  const meta = CLARIFICATION_STATUS_META[status] || CLARIFICATION_STATUS_META.awaiting_response;
  const Icon = ICON_BY_STATUS[meta.key] || Clock;
  const toneClass = TONE_CLASSES[meta.tone] || TONE_CLASSES.muted;

  return (
    <span data-motion-status={meta.key}
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[12px] font-semibold ${toneClass}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  );
}
