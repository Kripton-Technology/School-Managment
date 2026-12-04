import * as React from "react";
import { cn } from "../lib/utils";

export type BadgeVariant =
  | "neutral"
  | "primary"
  | "success"
  | "warning"
  | "error";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const variantClasses: Record<BadgeVariant, string> = {
  neutral:
    "bg-[var(--surface-muted)] text-[var(--foreground-muted)] border-[var(--border)]",
  primary:
    "bg-[var(--primary-subtle)] text-[var(--primary)] border-[var(--border)]",
  success:
    "bg-[var(--success-subtle)] text-[var(--success)] border-[var(--success-border)]",
  warning:
    "bg-[var(--warning-subtle)] text-[var(--warning)] border-[var(--warning-border)]",
  error:
    "bg-[var(--error-subtle)] text-[var(--error)] border-[var(--error-border)]",
};

export function Badge({
  className,
  variant = "neutral",
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-[var(--radius-sm)] border px-2 py-0.5 text-xs font-semibold",
        variantClasses[variant],
        className
      )}
      {...props}
    />
  );
}
