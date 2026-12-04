import * as React from "react";
import { cn } from "../lib/utils";

export interface LabelProps
  extends React.LabelHTMLAttributes<HTMLLabelElement> {
  required?: boolean;
}

export const Label = React.forwardRef<HTMLLabelElement, LabelProps>(
  ({ className, children, required, ...props }, ref) => (
    <label
      ref={ref}
      className={cn(
        "block text-sm font-semibold text-[var(--foreground)] mb-1.5",
        className
      )}
      {...props}
    >
      {children}
      {required ? (
        <span className="ml-1 text-[var(--error)]" aria-hidden="true">
          *
        </span>
      ) : null}
    </label>
  )
);
Label.displayName = "Label";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, error, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        "w-full min-h-[44px] rounded-[var(--radius-sm)] border bg-[var(--surface)] px-3 py-2 text-base text-[var(--foreground)]",
        "placeholder:text-[var(--foreground-subtle)]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:border-[var(--primary)]",
        "disabled:cursor-not-allowed disabled:bg-[var(--surface-muted)] disabled:opacity-60",
        error
          ? "border-[var(--error)] focus-visible:ring-[var(--error)]"
          : "border-[var(--border-strong)]",
        className
      )}
      {...props}
    />
  )
);
Input.displayName = "Input";

export interface FormFieldProps {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
}

export function FormField({
  id,
  label,
  hint,
  error,
  required,
  children,
}: FormFieldProps) {
  return (
    <div className="space-y-1">
      <Label htmlFor={id} required={required}>
        {label}
      </Label>
      {children}
      {hint && !error ? (
        <p className="text-sm text-[var(--foreground-subtle)]">{hint}</p>
      ) : null}
      {error ? (
        <p className="text-sm text-[var(--error)]" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
