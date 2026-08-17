import { z } from "zod";

export const orderStatusEnum = z.enum([
  "NEW",
  "CONFIRMED",
  "PREPARING",
  "DELIVERING",
  "COMPLETED",
  "CANCELLED",
]);
export type OrderStatus = z.infer<typeof orderStatusEnum>;

export const paymentStatusEnum = z.enum(["PENDING", "PAID"]);
export type PaymentStatus = z.infer<typeof paymentStatusEnum>;

export const availabilityStatusEnum = z.enum(["AVAILABLE", "OUT_OF_STOCK"]);
export type AvailabilityStatus = z.infer<typeof availabilityStatusEnum>;

export const notificationTypeEnum = z.enum(["NEW_ORDER", "PAYMENT_CONFIRMED"]);
export type NotificationType = z.infer<typeof notificationTypeEnum>;
