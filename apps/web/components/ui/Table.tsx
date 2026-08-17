import type { ReactNode } from "react";
import { cn } from "../../lib/cn";

/**
 * Bảng dạng CSS grid (khớp mockup) — mỗi màn hình tự truyền `gridCols` (giá trị grid-template-columns)
 * phù hợp tỉ lệ cột của mình, dùng chung 1 style thay vì viết lại border/padding mỗi nơi.
 */
export function DataTable({ gridCols, header, children }: { gridCols: string; header: ReactNode[]; children: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-white">
      <div
        className="grid gap-4 border-b border-line bg-surface-muted px-4 py-3 text-xs font-semibold uppercase tracking-wide text-ink-muted"
        style={{ gridTemplateColumns: gridCols }}
      >
        {header.map((h, i) => (
          <div key={i}>{h}</div>
        ))}
      </div>
      {children}
    </div>
  );
}

export function DataTableRow({
  gridCols,
  className,
  children,
}: {
  gridCols: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn("grid items-center gap-4 border-b border-line-hairline px-4 py-3.5 last:border-b-0", className)}
      style={{ gridTemplateColumns: gridCols }}
    >
      {children}
    </div>
  );
}
