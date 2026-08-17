import { z } from "zod";
import { paymentStatusEnum } from "./enums";

export const paymentQrConfigSchema = z.object({
  id: z.string().uuid(),
  imageUrl: z.string().url(),
  isActive: z.boolean(),
  activatedAt: z.string(),
});
export type PaymentQrConfig = z.infer<typeof paymentQrConfigSchema>;

export const orderPaymentSchema = z.object({
  id: z.string().uuid(),
  orderId: z.string().uuid(),
  amount: z.number(),
  status: paymentStatusEnum,
  confirmedAt: z.string().nullable(),
});
export type OrderPaymentDTO = z.infer<typeof orderPaymentSchema>;
