import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { listNotifications, markNotificationRead } from "../lib/api/notifications";

export function useNotifications() {
  return useQuery({
    queryKey: ["admin-notifications"],
    queryFn: listNotifications,
    refetchInterval: 20000, // polling — MVP không có realtime/WS (SRS §14)
  });
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: markNotificationRead,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-notifications"] }),
  });
}
