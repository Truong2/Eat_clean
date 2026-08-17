import { cn } from "../../lib/cn";

export function Toggle({
  checked,
  onChange,
  disabled,
  size = "md",
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
  size?: "sm" | "md";
}) {
  const dims = size === "sm" ? { track: "h-[22px] w-10", thumb: "h-4 w-4" } : { track: "h-[26px] w-11", thumb: "h-5 w-5" };
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "flex items-center rounded-full p-[3px] transition-colors disabled:opacity-50",
        dims.track,
        checked ? "justify-end bg-brand-600" : "justify-start bg-line-strong",
      )}
    >
      <span className={cn("rounded-full bg-white shadow", dims.thumb)} />
    </button>
  );
}
