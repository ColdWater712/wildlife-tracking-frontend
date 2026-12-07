import { AlertTriangle, Check, Clock, Info, Minus } from "lucide-react";
import { cn } from "@/lib/utils";

export type BadgeVariant = "success" | "warning" | "danger" | "info" | "neutral";

const ICON_COLOR: Record<BadgeVariant, string> = {
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
  info: "text-info",
  neutral: "text-ink",
};

const VARIANT_ICON = {
  success: Check,
  warning: Clock,
  danger: AlertTriangle,
  info: Info,
  neutral: Minus,
} as const;

type StatusBadgeProps = {
  label: string;
  variant: BadgeVariant;
  className?: string;
};

export function StatusBadge({ label, variant, className }: StatusBadgeProps) {
  const Icon = VARIANT_ICON[variant];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-xs font-medium leading-5 text-ink",
        className,
      )}
    >
      <Icon
        aria-hidden="true"
        strokeWidth={1.75}
        className={cn("size-3.5 shrink-0", ICON_COLOR[variant])}
      />
      <span>{label}</span>
    </span>
  );
}
