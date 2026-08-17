import type { ButtonHTMLAttributes } from "react";
import { cn } from "../../lib/cn";

type Variant = "accent" | "brand" | "brand-dark" | "outline-brand" | "outline" | "danger-outline" | "ghost";
type Size = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 rounded-control font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed";

const variants: Record<Variant, string> = {
  accent: "bg-accent-600 text-white hover:bg-[#C8621E]", // CTA chính storefront
  brand: "bg-brand-600 text-white hover:bg-brand-800", // CTA chính admin
  "brand-dark": "bg-brand-800 text-white hover:bg-brand-900",
  "outline-brand": "border border-brand-200 text-brand-800 bg-white hover:bg-brand-100",
  outline: "border border-line text-ink-muted bg-white hover:bg-surface-muted",
  "danger-outline": "border border-danger-border text-danger-text bg-white hover:bg-danger-bg",
  ghost: "text-brand-600 hover:text-brand-800",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-4 text-sm",
  md: "h-11 px-5 text-[15px]",
  lg: "h-[52px] px-7 text-base",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  fullWidth?: boolean;
  loading?: boolean;
}

export function Button({
  variant = "brand",
  size = "md",
  fullWidth,
  loading,
  className,
  children,
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(base, variants[variant], sizes[size], fullWidth && "w-full", className)}
      disabled={disabled || loading}
      {...props}
    >
      {loading && (
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
      )}
      {children}
    </button>
  );
}
