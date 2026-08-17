import type { InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from "react";
import { cn } from "../../lib/cn";

export function FormField({
  label,
  required,
  error,
  hint,
  children,
}: {
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="text-[13px] font-semibold text-ink">
        {label} {required && <span className="text-danger-text">*</span>}
      </div>
      {children}
      {error ? (
        <div className="text-xs text-danger-text">{error}</div>
      ) : hint ? (
        <div className="text-xs text-ink-muted">{hint}</div>
      ) : null}
    </div>
  );
}

export function Input({
  error,
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { error?: boolean }) {
  return (
    <input
      className={cn(
        "h-12 w-full rounded-control border bg-white px-3.5 text-[15px] text-ink outline-none transition-colors placeholder:text-ink-faint",
        error ? "border-[1.5px] border-danger bg-danger-bg" : "border-line focus:border-brand-600",
        className,
      )}
      {...props}
    />
  );
}

export function Textarea({
  error,
  className,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { error?: boolean }) {
  return (
    <textarea
      className={cn(
        "w-full rounded-control border bg-white px-3.5 py-3 text-[15px] text-ink outline-none transition-colors placeholder:text-ink-faint",
        error ? "border-[1.5px] border-danger bg-danger-bg" : "border-line focus:border-brand-600",
        className,
      )}
      {...props}
    />
  );
}
