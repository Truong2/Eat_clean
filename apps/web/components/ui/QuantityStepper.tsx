import { cn } from "../../lib/cn";

export function QuantityStepper({
  value,
  onChange,
  min = 0,
  size = "md",
}: {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  size?: "md" | "lg";
}) {
  const cell = size === "lg" ? "h-12 w-12 text-xl" : "h-10 w-9 text-lg";
  return (
    <div className="flex items-center rounded-control border border-line bg-white">
      <button
        type="button"
        aria-label="Giảm số lượng"
        className={cn("flex items-center justify-center text-ink-muted", cell)}
        onClick={() => onChange(Math.max(min, value - 1))}
      >
        −
      </button>
      <div className="w-8 text-center text-[15px] font-semibold">{value}</div>
      <button
        type="button"
        aria-label="Tăng số lượng"
        className={cn("flex items-center justify-center text-brand-800", cell)}
        onClick={() => onChange(value + 1)}
      >
        +
      </button>
    </div>
  );
}
