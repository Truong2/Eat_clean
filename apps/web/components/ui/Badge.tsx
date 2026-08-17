import { cn } from "../../lib/cn";
import { ORDER_STATUS_CONFIG, PAYMENT_STATUS_CONFIG } from "../../lib/status-config";
import type { OrderStatus, PaymentStatus } from "@eat-clean/shared-types";

export function OrderStatusBadge({ status, className }: { status: OrderStatus; className?: string }) {
  const c = ORDER_STATUS_CONFIG[status];
  return (
    <span
      className={cn("inline-flex w-fit items-center gap-[7px] rounded-full px-3 py-1.5 text-xs font-semibold", className)}
      style={{ background: c.bg, color: c.text }}
    >
      <span className="h-[7px] w-[7px] rounded-full" style={{ background: c.dot }} />
      {c.label}
    </span>
  );
}

export function PaymentStatusBadge({ status, className }: { status: PaymentStatus; className?: string }) {
  const c = PAYMENT_STATUS_CONFIG[status];
  return (
    <span
      className={cn("inline-flex w-fit items-center rounded-md px-3 py-1.5 text-xs font-semibold", className)}
      style={{ background: c.bg, color: c.text }}
    >
      {c.label}
    </span>
  );
}

export function Tag({
  children,
  tone = "dark",
  className,
}: {
  children: React.ReactNode;
  tone?: "dark" | "gold" | "brand";
  className?: string;
}) {
  const tones = {
    dark: "bg-ink text-white",
    gold: "bg-warn-dot text-ink",
    brand: "bg-brand-100 text-brand-800",
  } as const;
  return (
    <span className={cn("rounded-md px-2.5 py-1 text-xs font-semibold", tones[tone], className)}>{children}</span>
  );
}
