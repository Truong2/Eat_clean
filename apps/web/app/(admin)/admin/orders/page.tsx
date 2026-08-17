"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Skeleton } from "antd";
import { listAdminOrders } from "../../../../lib/api/orders";
import { Chip } from "../../../../components/ui/Chip";
import { Input } from "../../../../components/ui/Field";
import { DataTable, DataTableRow } from "../../../../components/ui/Table";
import { OrderStatusBadge, PaymentStatusBadge } from "../../../../components/ui/Badge";
import { EmptyState } from "../../../../components/ui/EmptyState";
import type { OrderStatus } from "@eat-clean/shared-types";

const STATUS_FILTERS: { value: OrderStatus | "ALL"; label: string }[] = [
  { value: "ALL", label: "Tất cả" },
  { value: "NEW", label: "Chờ xác nhận" },
  { value: "CONFIRMED", label: "Đã xác nhận" },
  { value: "PREPARING", label: "Đang chuẩn bị" },
  { value: "DELIVERING", label: "Đang giao" },
  { value: "COMPLETED", label: "Hoàn thành" },
  { value: "CANCELLED", label: "Đã hủy" },
];

const DESKTOP_COLS = "1fr 1.4fr 1fr 1.2fr 1.1fr .9fr";

export default function AdminOrdersPage() {
  const [statusFilter, setStatusFilter] = useState<OrderStatus | "ALL">("ALL");
  const [search, setSearch] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["admin-orders", statusFilter],
    queryFn: () =>
      listAdminOrders({
        orderStatus: statusFilter === "ALL" ? undefined : (statusFilter as never),
        page: 1,
        pageSize: 50,
      }),
  });

  // Tìm kiếm client-side trên trang dữ liệu đã tải — BE chưa có tham số tìm kiếm full-text cho orders.
  const filteredItems = useMemo(() => {
    if (!data?.items) return [];
    const q = search.trim().toLowerCase();
    if (!q) return data.items;
    return data.items.filter(
      (o) => o.orderCode.toLowerCase().includes(q) || o.customerName.toLowerCase().includes(q) || o.phone.includes(q),
    );
  }, [data, search]);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <h1 className="text-2xl font-bold">Đơn hàng</h1>
        <div className="flex gap-2.5">
          <Input
            className="w-full md:w-[300px]"
            placeholder="Tìm mã đơn, tên, số điện thoại…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {STATUS_FILTERS.map((f) => (
          <Chip key={f.value} active={statusFilter === f.value} onClick={() => setStatusFilter(f.value)}>
            {f.label}
          </Chip>
        ))}
      </div>

      {isLoading ? (
        <Skeleton active paragraph={{ rows: 6 }} />
      ) : !filteredItems.length ? (
        <EmptyState title="Không có đơn hàng phù hợp" />
      ) : (
        <>
          {/* Desktop */}
          <div className="hidden md:block">
            <DataTable gridCols={DESKTOP_COLS} header={["Mã đơn", "Khách hàng", "Tổng tiền", "Trạng thái đơn", "Thanh toán", ""]}>
              {filteredItems.map((o) => (
                <DataTableRow key={o.id} gridCols={DESKTOP_COLS}>
                  <div className="font-mono text-[13px]">{o.orderCode}</div>
                  <div>
                    <div className="text-sm font-medium">{o.customerName}</div>
                    <div className="text-xs text-ink-muted">{o.phone}</div>
                  </div>
                  <div className="text-[15px] font-semibold">{o.subtotal.toLocaleString("vi-VN")}đ</div>
                  <OrderStatusBadge status={o.orderStatus} />
                  {o.payment && <PaymentStatusBadge status={o.payment.status} />}
                  <Link href={`/admin/orders/${o.id}`} className="text-right text-sm font-semibold text-brand-600">
                    Xem chi tiết
                  </Link>
                </DataTableRow>
              ))}
            </DataTable>
          </div>

          {/* Mobile */}
          <div className="flex flex-col gap-3 md:hidden">
            {filteredItems.map((o) => (
              <div key={o.id} className="rounded-xl border border-line bg-white p-3.5">
                <div className="flex items-center justify-between">
                  <div className="font-mono text-[13px]">{o.orderCode}</div>
                  <OrderStatusBadge status={o.orderStatus} />
                </div>
                <div className="mt-2">
                  <div className="text-[15px] font-semibold">{o.customerName}</div>
                  <div className="text-[13px] text-ink-muted">{o.phone}</div>
                </div>
                <div className="mt-2.5 flex items-center justify-between border-t border-line-hairline pt-2.5">
                  <div className="text-lg font-bold text-brand-800">{o.subtotal.toLocaleString("vi-VN")}đ</div>
                  {o.payment && <PaymentStatusBadge status={o.payment.status} />}
                </div>
                <Link
                  href={`/admin/orders/${o.id}`}
                  className="mt-2.5 flex h-11 items-center justify-center rounded-[9px] border border-brand-200 text-sm font-semibold text-brand-800"
                >
                  Xem chi tiết
                </Link>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
