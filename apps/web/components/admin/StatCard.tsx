import { cn } from "../../lib/cn";

export function StatCard({
  label,
  value,
  tone = "default",
}: {
  label: string;
  value: string | number;
  tone?: "default" | "brand" | "warn";
}) {
  return (
    <div className={cn("rounded-xl border bg-white p-[18px]", tone === "warn" ? "border-warn-border" : "border-line")}>
      <div className={cn("text-[13px]", tone === "warn" ? "text-warn-text" : "text-ink-muted")}>{label}</div>
      <div
        className={cn(
          "mt-1.5 text-[30px] font-bold",
          tone === "brand" ? "text-brand-800" : tone === "warn" ? "text-accent-600" : "text-ink",
        )}
      >
        {value}
      </div>
    </div>
  );
}
