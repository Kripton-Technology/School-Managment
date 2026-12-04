import * as React from "react";
import { cn } from "../lib/utils";

export interface EmptyStateProps {
  message: string;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({ message, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-4 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-8 text-center",
        className
      )}
    >
      <p className="text-base text-[var(--foreground-muted)]">{message}</p>
      {action}
    </div>
  );
}
