import { apiClient } from "./client";
import type { NotificationDTO, NotificationListResponse } from "@eat-clean/shared-types";

export async function listNotifications(): Promise<NotificationListResponse> {
  const { data } = await apiClient.get<NotificationListResponse>("/admin/notifications");
  return data;
}

export async function markNotificationRead(id: string): Promise<NotificationDTO> {
  const { data } = await apiClient.patch<NotificationDTO>(`/admin/notifications/${id}/read`);
  return data;
}
