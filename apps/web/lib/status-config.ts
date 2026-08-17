import type { OrderStatus, PaymentStatus } from "@eat-clean/shared-types";

/** Màu trạng thái đơn — trích từ design token gốc (Eat Clean design set). */
export const ORDER_STATUS_CONFIG: Record<OrderStatus, { label: string; dot: string; bg: string; text: string }> = {
  NEW: { label: "Chờ xác nhận", dot: "#D9A521", bg: "#FEF7E6", text: "#8A6A12" },
  CONFIRMED: { label: "Đã xác nhận", dot: "#2563EB", bg: "#E7F0FB", text: "#1D4ED8" },
  PREPARING: { label: "Đang chuẩn bị", dot: "#7C3AED", bg: "#F1EBFD", text: "#6D28D9" },
  DELIVERING: { label: "Đang giao", dot: "#E0762A", bg: "#FDF2E7", text: "#B45309" },
  COMPLETED: { label: "Hoàn thành", dot: "#2F7A4C", bg: "#EAF3ED", text: "#1D5136" },
  CANCELLED: { label: "Đã hủy", dot: "#DC2626", bg: "#FEF3F2", text: "#B42318" },
};

export const PAYMENT_STATUS_CONFIG: Record<PaymentStatus, { label: string; bg: string; text: string }> = {
  PENDING: { label: "Chờ thanh toán", bg: "#FEF7E6", text: "#8A6A12" },
  PAID: { label: "Đã thanh toán", bg: "#EAF3ED", text: "#1D5136" },
};

/** Thứ tự hiển thị stepper 5 bước (không gồm CANCELLED — hủy hiển thị riêng bằng badge đỏ). */
export const ORDER_STATUS_STEPS: { status: OrderStatus; label: string }[] = [
  { status: "NEW", label: "Chờ xác nhận" },
  { status: "CONFIRMED", label: "Đã xác nhận" },
  { status: "PREPARING", label: "Đang chuẩn bị" },
  { status: "DELIVERING", label: "Đang giao" },
  { status: "COMPLETED", label: "Hoàn thành" },
];

/** Khớp với order.state-machine.ts phía BE — nhãn nút hành động chuyển trạng thái kế tiếp cho Admin. */
export const ORDER_STATUS_NEXT_ACTION: Partial<Record<OrderStatus, { to: OrderStatus; label: string }>> = {
  NEW: { to: "CONFIRMED", label: "Xác nhận đơn" },
  CONFIRMED: { to: "PREPARING", label: "Chuyển sang Đang chuẩn bị" },
  PREPARING: { to: "DELIVERING", label: "Chuyển sang Đang giao" },
  DELIVERING: { to: "COMPLETED", label: "Chuyển sang Hoàn thành" },
};
