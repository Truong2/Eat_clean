"use client";

import { BellOutlined } from "@ant-design/icons";
import { useNotifications } from "../../hooks/useNotifications";
import { cn } from "../../lib/cn";

export function NotificationBell({ dark }: { dark?: boolean }) {
  const { data } = useNotifications();
  const count = data?.unreadCount ?? 0;
  return (
    <div
      className={cn(
        "relative flex h-11 w-11 items-center justify-center rounded-control border",
        dark ? "border-white/20 text-white" : "border-line bg-white text-ink",
      )}
    >
      <BellOutlined className="text-base" />
      {count > 0 && (
        <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1 text-[11px] font-semibold text-white">
          {count}
        </span>
      )}
    </div>
  );
}
