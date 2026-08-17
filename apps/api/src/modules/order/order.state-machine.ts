import type { OrderStatus } from "@prisma/client";
import { Errors } from "../../common/errors";

/**
 * Draft theo OPEN-03 (SRS §3.2) — cho phép hủy từ mọi trạng thái chưa terminal.
 * CẦN BA xác nhận trước production, xem 00-README-FOUNDATION.md mục 4.
 */
const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  NEW: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PREPARING", "CANCELLED"],
  PREPARING: ["DELIVERING", "CANCELLED"],
  DELIVERING: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
};

export function assertValidTransition(from: OrderStatus, to: OrderStatus): void {
  if (!ALLOWED_TRANSITIONS[from].includes(to)) {
    throw Errors.invalidStatusTransition(from, to);
  }
}
