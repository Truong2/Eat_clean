import { ORDER_STATUS_STEPS } from "../../lib/status-config";
import type { OrderStatus } from "@eat-clean/shared-types";

const ORDER_INDEX: Record<OrderStatus, number> = {
  NEW: 0,
  CONFIRMED: 1,
  PREPARING: 2,
  DELIVERING: 3,
  COMPLETED: 4,
  CANCELLED: -1,
};

export function OrderStepper({ current }: { current: OrderStatus }) {
  const currentIndex = ORDER_INDEX[current];
  return (
    <div className="flex items-center justify-between rounded-xl border border-line bg-white px-4 py-5 md:px-6">
      {ORDER_STATUS_STEPS.map((step, i) => {
        const kind = currentIndex < 0 ? "todo" : i < currentIndex ? "done" : i === currentIndex ? "current" : "todo";
        const circle =
          kind === "done"
            ? "bg-brand-600 text-white border-brand-600"
            : kind === "current"
              ? "bg-brand-100 text-brand-800 border-brand-600"
              : "bg-surface-muted text-ink-disabled border-line";
        const label = kind === "todo" ? "text-ink-disabled" : "text-ink";
        return (
          <div key={step.status} className="flex flex-1 flex-col items-center gap-2">
            <div className={`flex h-[34px] w-[34px] items-center justify-center rounded-full border-[1.5px] text-sm font-semibold ${circle}`}>
              {i + 1}
            </div>
            <div className={`hidden text-center text-[13px] font-medium sm:block ${label}`}>{step.label}</div>
          </div>
        );
      })}
    </div>
  );
}
