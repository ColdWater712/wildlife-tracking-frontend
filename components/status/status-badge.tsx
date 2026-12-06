import { cn } from "@/lib/utils";

export type BadgeVariant = "success" | "warning" | "danger" | "info" | "neutral";

const VARIANT_STYLES: Record<BadgeVariant, string> = {
  success: "border-success/35 bg-success-soft/50 text-success",
  warning: "border-warning/35 bg-warning-soft/50 text-warning",
  danger: "border-danger/35 bg-danger-soft/50 text-danger",
  info: "border-info/35 bg-info-soft/50 text-info",
  neutral: "border-border bg-surface-muted text-ink-soft",
};

const DOT_STYLES: Record<BadgeVariant, string> = {
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
  info: "bg-info",
  neutral: "bg-muted",
};

type StatusBadgeProps = {
  label: string;
  variant: BadgeVariant;
  className?: string;
};

export function StatusBadge({ label, variant, className }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-xs font-medium leading-5",
        VARIANT_STYLES[variant],
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn("size-1.5 shrink-0 rounded-full", DOT_STYLES[variant])}
      />
      {label}
    </span>
  );
}
