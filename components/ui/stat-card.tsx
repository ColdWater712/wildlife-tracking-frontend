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

const TOP_BAR_TONE = {
  neutral: "bg-line-strong",
  positive: "bg-success",
  info: "bg-info",
  warning: "bg-warning",
  danger: "bg-danger",
} as const;

const DOT_TONE = {
  neutral: "bg-line-strong",
  positive: "bg-success",
  info: "bg-info",
  warning: "bg-warning",
  danger: "bg-danger",
} as const;

const HINT_TONE = {
  neutral: "text-muted",
  positive: "text-success",
  info: "text-ink",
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
        "ui-panel group relative flex min-w-0 flex-col justify-between overflow-hidden hover:border-line-strong",
        color,
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn("h-[2px] w-full shrink-0", TOP_BAR_TONE[tone])}
      />

      <div className="flex flex-1 flex-col justify-between gap-3 px-5 pb-4 pt-4">
        <div className="flex items-center justify-between gap-3">
          <p className="truncate text-[13px] font-medium text-muted">{label}</p>
          {icon !== undefined ? (
            <span
              className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-line bg-surface-muted/80 text-ink transition-colors group-hover:border-line-strong [&>svg]:size-4"
              aria-hidden="true"
            >
              {icon}
            </span>
          ) : null}
        </div>

        <p className="break-words text-3xl font-bold leading-none tracking-tight text-ink tabular-nums sm:text-[2rem]">
          {value}
        </p>
      </div>

      {hint !== undefined ? (
        <div className="flex items-center gap-2 border-t border-line/80 bg-surface-muted/35 px-5 py-2.5">
          <span
            aria-hidden="true"
            className={cn("size-1.5 shrink-0 rounded-full", DOT_TONE[tone])}
          />
          <p className={cn("truncate text-xs font-medium", HINT_TONE[tone])}>
            {hint}
          </p>
        </div>
      ) : null}
    </div>
  );
}
