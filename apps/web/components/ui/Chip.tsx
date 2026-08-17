import type { ButtonHTMLAttributes } from "react";
import { cn } from "../../lib/cn";

export function Chip({
  active,
  className,
  children,
  ...props
}: { active?: boolean } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={cn(
        "whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition-colors",
        active ? "bg-brand-800 text-white" : "border border-line bg-white text-ink-muted hover:border-brand-200",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
