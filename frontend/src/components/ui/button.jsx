import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex max-w-full shrink-0 items-center justify-center gap-2 rounded-[var(--radius-sm)] border text-sm font-semibold whitespace-normal text-center transition-colors duration-120 outline-none select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus)] disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-[var(--primary)] text-[var(--on-primary)] hover:bg-[var(--primary-hover)] active:translate-y-px",
        accent:
          "border-transparent bg-[var(--accent)] text-[var(--on-primary)] hover:bg-[var(--accent-hover)] active:translate-y-px",
        success:
          "border-transparent bg-[var(--success)] text-[var(--on-primary)] hover:bg-[#1E6B54] active:translate-y-px",
        outline:
          "border-[var(--border-control)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--surface-muted)]",
        secondary:
          "border-[var(--border)] bg-[var(--surface-muted)] text-[var(--ink)] hover:bg-[var(--selected)]",
        ghost:
          "border-transparent bg-transparent text-[var(--ink)] hover:bg-[var(--surface-muted)]",
        destructive:
          "border-[var(--error)]/30 bg-[var(--error-bg)] text-[var(--error)] hover:bg-[#f9d7d2]",
        "destructive-solid":
          "border-transparent bg-[var(--error)] text-[var(--on-primary)] hover:bg-[#961c13]",
        link: "border-transparent bg-transparent text-[var(--primary)] underline-offset-4 hover:underline p-0 h-auto",
      },
      size: {
        default: "min-h-11 px-4 py-2 text-[15px]",
        sm: "min-h-9 px-3 py-1.5 text-sm",
        xs: "min-h-9 px-2.5 py-1 text-[13px]",
        lg: "min-h-11 px-5 py-2.5 text-[15px]",
        icon: "min-h-11 min-w-11 p-2",
        "icon-sm": "min-h-9 min-w-9 p-1.5",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export function Button({
  className,
  variant = "default",
  size = "default",
  type = "button",
  ...props
}) {
  return (
    <ButtonPrimitive
      type={type}
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}
