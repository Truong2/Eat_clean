import { z } from "zod";
import { notificationTypeEnum } from "./enums";

export const notificationSchema = z.object({
  id: z.string().uuid(),
  type: notificationTypeEnum,
  relatedOrderId: z.string().uuid().nullable(),
  title: z.string(),
  content: z.string(),
  isRead: z.boolean(),
  createdAt: z.string(),
});
export type NotificationDTO = z.infer<typeof notificationSchema>;

export const notificationListResponseSchema = z.object({
  items: z.array(notificationSchema),
  unreadCount: z.number(),
});
export type NotificationListResponse = z.infer<typeof notificationListResponseSchema>;
