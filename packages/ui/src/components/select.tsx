import * as React from "react";
import { cn } from "../lib/utils";

export interface SelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement> {
  error?: boolean;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, error, children, ...props }, ref) => (
    <select
      ref={ref}
      className={cn(
        "w-full min-h-[44px] rounded-[var(--radius-sm)] border bg-[var(--surface)] px-3 py-2 text-base text-[var(--foreground)]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:border-[var(--primary)]",
        "disabled:cursor-not-allowed disabled:bg-[var(--surface-muted)] disabled:opacity-60",
        error
          ? "border-[var(--error)] focus-visible:ring-[var(--error)]"
          : "border-[var(--border-strong)]",
        className
      )}
      {...props}
    >
      {children}
    </select>
  )
);
Select.displayName = "Select";
