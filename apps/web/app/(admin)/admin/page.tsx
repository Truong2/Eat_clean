"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { List, Skeleton } from "antd";
import { listAdminOrders } from "../../../lib/api/orders";
import { useMarkNotificationRead, useNotifications } from "../../../hooks/useNotifications";
import { StatCard } from "../../../components/admin/StatCard";
import { NotificationBell } from "../../../components/admin/NotificationBell";
import { OrderStatusBadge } from "../../../components/ui/Badge";
import { Button } from "../../../components/ui/Button";

const TODAY = new Date().toLocaleDateString("vi-VN", { weekday: "long", day: "2-digit", month: "2-digit", year: "numeric" });

export default function AdminDashboardPage() {
  const { data: newOrders } = useQuery({
    queryKey: ["stat-orders", "NEW"],
    queryFn: () => listAdminOrders({ orderStatus: "NEW" as never, page: 1, pageSize: 1 }),
  });
  const { data: deliveringOrders } = useQuery({
    queryKey: ["stat-orders", "DELIVERING"],
    queryFn: () => listAdminOrders({ orderStatus: "DELIVERING" as never, page: 1, pageSize: 1 }),
  });
  const { data: recentOrders, isLoading: recentLoading } = useQuery({
    queryKey: ["stat-orders", "recent"],
    queryFn: () => listAdminOrders({ page: 1, pageSize: 5 }),
  });
  const { data: notifData, isLoading: notifLoading } = useNotifications();
  const markRead = useMarkNotificationRead();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-2xl font-bold">Tổng quan hôm nay</div>
          <div className="text-sm capitalize text-ink-muted">{TODAY}</div>
        </div>
        <div className="hidden items-center gap-3.5 md:flex">
          <NotificationBell />
          <Link href="/admin/products">
            <Button variant="brand">+ Thêm sản phẩm</Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard label="Đơn mới" value={newOrders?.total ?? "—"} />
        <StatCard label="Đang giao" value={deliveringOrders?.total ?? "—"} />
        <StatCard label="Tổng đơn" value={recentOrders?.total ?? "—"} tone="brand" />
        <StatCard label="Chưa xác nhận CK" value={notifData?.unreadCount ?? "—"} tone="warn" />
      </div>

      <div className="grid gap-5 md:grid-cols-[1.4fr_1fr]">
        <div className="overflow-hidden rounded-xl border border-line bg-white">
          <div className="border-b border-line px-[18px] py-4 text-[15px] font-semibold">Đơn gần đây</div>
          {recentLoading ? (
            <div className="p-4">
              <Skeleton active />
            </div>
          ) : !recentOrders?.items.length ? (
            <div className="p-6 text-sm text-ink-muted">Chưa có đơn hàng nào.</div>
          ) : (
            recentOrders.items.map((o) => (
              <Link
                key={o.id}
                href={`/admin/orders/${o.id}`}
                className="grid grid-cols-[1.1fr_1.2fr_.9fr_1.1fr] items-center gap-3 border-b border-line-hairline px-[18px] py-3.5 text-sm last:border-b-0 hover:bg-surface-muted"
              >
                <div className="font-mono text-[13px]">{o.orderCode}</div>
                <div>{o.customerName}</div>
                <div className="font-semibold">{o.subtotal.toLocaleString("vi-VN")}đ</div>
                <OrderStatusBadge status={o.orderStatus} />
              </Link>
            ))
          )}
        </div>

        <div className="overflow-hidden rounded-xl border border-line bg-white">
          <div className="flex items-center justify-between border-b border-line px-[18px] py-4">
            <div className="text-[15px] font-semibold">Thông báo gần đây</div>
          </div>
          {notifLoading ? (
            <div className="p-4">
              <Skeleton active />
            </div>
          ) : (
            <List
              dataSource={notifData?.items.slice(0, 5) ?? []}
              locale={{ emptyText: <div className="py-6 text-sm text-ink-muted">Chưa có thông báo nào</div> }}
              renderItem={(item) => (
                <List.Item
                  className={`!border-b !border-line-hairline !px-[18px] !py-3.5 last:!border-b-0 ${!item.isRead ? "bg-[#FAFCFA]" : ""}`}
                  onClick={() => !item.isRead && markRead.mutate(item.id)}
                >
                  <div className="flex gap-3">
                    <span
                      className="mt-1.5 h-2 w-2 flex-none rounded-full"
                      style={{ background: item.isRead ? "#D9D5C7" : "#E0762A" }}
                    />
                    <div>
                      <div className="text-sm font-semibold">{item.title}</div>
                      <div className="text-[13px] leading-relaxed text-ink-muted">{item.content}</div>
                    </div>
                  </div>
                </List.Item>
              )}
            />
          )}
        </div>
      </div>

      <div className="md:hidden">
        <Link href="/admin/products">
          <Button variant="brand" fullWidth>
            + Thêm sản phẩm
          </Button>
        </Link>
      </div>
    </div>
  );
}
