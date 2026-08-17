import { z } from "zod";
import { orderStatusEnum, paymentStatusEnum } from "./enums";

export const createOrderItemSchema = z.object({
  sellOptionId: z.string().uuid(),
  quantity: z.number().int().min(1),
});

export const createOrderSchema = z.object({
  customerName: z.string().min(1, "Vui lòng nhập họ tên").max(100),
  phone: z.string().min(8, "Số điện thoại không hợp lệ").max(20),
  deliveryAddress: z.string().min(1, "Vui lòng nhập địa chỉ giao hàng").max(500),
  note: z.string().max(1000).optional(),
  items: z.array(createOrderItemSchema).min(1, "Giỏ hàng đang trống"),
  idempotencyKey: z.string().uuid(),
});
export type CreateOrderInput = z.infer<typeof createOrderSchema>;

export const orderFilterSchema = z.object({
  orderStatus: orderStatusEnum.optional(),
  paymentStatus: paymentStatusEnum.optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});
export type OrderFilterInput = z.infer<typeof orderFilterSchema>;

export const updateOrderStatusSchema = z
  .object({
    status: orderStatusEnum,
    reason: z.string().max(500).optional(),
  })
  .refine((data) => data.status !== "CANCELLED" || !!data.reason, {
    message: "Vui lòng nhập lý do khi hủy đơn",
    path: ["reason"],
  });
export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;

export const orderItemSchema = z.object({
  id: z.string().uuid(),
  productNameSnapshot: z.string(),
  variantSnapshot: z.string().nullable(),
  packageSnapshot: z.string().nullable(),
  unitPrice: z.number(),
  quantity: z.number().int(),
  lineTotal: z.number(),
});

export const orderPaymentSummarySchema = z.object({
  id: z.string().uuid(),
  status: paymentStatusEnum,
  amount: z.number(),
  confirmedAt: z.string().nullable(),
  qrConfig: z
    .object({ id: z.string().uuid(), imageUrl: z.string().url(), isActive: z.boolean() })
    .nullable()
    .optional(),
});

export const orderStatusHistoryEntrySchema = z.object({
  id: z.string().uuid(),
  fromStatus: orderStatusEnum.nullable(),
  toStatus: orderStatusEnum,
  reason: z.string().nullable(),
  createdAt: z.string(),
});

/** Dùng chung cho: GET /public/orders/:code, GET /admin/orders/:id, và field `order` trong response tạo đơn.
 *  `payment`/`statusHistory` optional vì tuỳ endpoint có include hay không — luôn kiểm tra trước khi dùng. */
export const orderSchema = z.object({
  id: z.string().uuid(),
  orderCode: z.string(),
  customerName: z.string(),
  phone: z.string(),
  deliveryAddress: z.string(),
  note: z.string().nullable(),
  subtotal: z.number(),
  orderStatus: orderStatusEnum,
  items: z.array(orderItemSchema),
  createdAt: z.string(),
  payment: orderPaymentSummarySchema.nullable().optional(),
  statusHistory: z.array(orderStatusHistoryEntrySchema).optional(),
});
export type OrderDTO = z.infer<typeof orderSchema>;

export interface CreateOrderResponse {
  order: OrderDTO;
  publicAccessToken: string;
}

/** Dòng rút gọn cho bảng danh sách đơn (GET /admin/orders) — không kèm items/địa chỉ. */
export const orderListItemSchema = z.object({
  id: z.string().uuid(),
  orderCode: z.string(),
  customerName: z.string(),
  phone: z.string(),
  subtotal: z.number(),
  orderStatus: orderStatusEnum,
  createdAt: z.string(),
  payment: orderPaymentSummarySchema.nullable().optional(),
});
export type OrderListItem = z.infer<typeof orderListItemSchema>;

export const orderListResponseSchema = z.object({
  items: z.array(orderListItemSchema),
  total: z.number(),
  page: z.number(),
  pageSize: z.number(),
});
export type OrderListResponse = z.infer<typeof orderListResponseSchema>;
