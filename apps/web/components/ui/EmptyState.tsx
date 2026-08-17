import type { ReactNode } from "react";

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-card border border-dashed border-line-strong bg-white/60 py-16 text-center">
      <div className="text-base font-semibold text-ink">{title}</div>
      {description && <div className="max-w-sm text-sm text-ink-muted">{description}</div>}
      {action}
    </div>
  );
}
