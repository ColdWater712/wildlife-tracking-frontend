import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type StatCardProps = {
  label: string;
  value: string;
  hint?: string;
  tone?: "neutral" | "positive" | "warning" | "info" | "danger";
  icon?: ReactNode;
  color?: string;
  className?: string;
};

const ACCENT_BORDER = {
  neutral: "border-l-line-strong",
  positive: "border-l-success",
  info: "border-l-info",
  warning: "border-l-warning",
  danger: "border-l-danger",
} as const;

const HINT_TONE = {
  neutral: "text-muted",
  positive: "text-success",
  info: "text-muted",
  warning: "text-warning",
  danger: "text-danger",
} as const;

export function StatCard({
  label,
  value,
  hint,
  tone = "neutral",
  icon,
  color,
  className,
}: StatCardProps) {
  return (
    <div
      className={cn(
        "flex min-w-0 flex-col justify-between gap-2.5 rounded-xl border border-border bg-surface p-5 transition-colors hover:border-line-strong",
        tone !== "neutral" && "border-l-2",
        tone !== "neutral" && ACCENT_BORDER[tone],
        color,
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-xs font-medium text-muted">{label}</p>
        {icon !== undefined ? (
          <span
            className="shrink-0 text-muted [&>svg]:size-4"
            aria-hidden="true"
          >
            {icon}
          </span>
        ) : null}
      </div>
      <p className="break-words text-2xl font-semibold leading-tight tracking-tight text-ink tabular-nums">
        {value}
      </p>
      {hint !== undefined ? (
        <p className={cn("text-xs font-medium", HINT_TONE[tone])}>{hint}</p>
      ) : null}
    </div>
  );
}
