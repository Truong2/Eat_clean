import { cn } from "../../lib/cn";

/** Panel lớn (khung màn hình) — nền paper, viền + shadow theo design token. */
export function Panel({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("rounded-card border border-line bg-paper", className)}>{children}</div>;
}

/** Card nhỏ bên trong panel — nền trắng. */
export function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("rounded-xl border border-line bg-white", className)}>{children}</div>;
}
