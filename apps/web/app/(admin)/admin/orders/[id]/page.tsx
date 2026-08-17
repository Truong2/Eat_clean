"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { Modal, Skeleton, message } from "antd";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getAdminOrder, updateOrderStatus } from "../../../../../lib/api/orders";
import { confirmPayment } from "../../../../../lib/api/payments";
import { ApiError } from "../../../../../lib/api/client";
import { OrderStatusBadge, PaymentStatusBadge } from "../../../../../components/ui/Badge";
import { Button } from "../../../../../components/ui/Button";
import { Textarea } from "../../../../../components/ui/Field";
import { OrderStepper } from "../../../../../components/admin/OrderStepper";
import { ORDER_STATUS_NEXT_ACTION } from "../../../../../lib/status-config";

export default function AdminOrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");

  const { data: order, isLoading } = useQuery({ queryKey: ["admin-order", id], queryFn: () => getAdminOrder(id) });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["admin-order", id] });

  const statusMutation = useMutation({
    mutationFn: (payload: { status: string; reason?: string }) => updateOrderStatus(id, payload as never),
    onSuccess: () => {
      invalidate();
      setCancelOpen(false);
      setCancelReason("");
    },
    onError: (error) => message.error(error instanceof ApiError ? error.message : "Cập nhật thất bại"),
  });

  const confirmMutation = useMutation({
    mutationFn: () => confirmPayment(id),
    onSuccess: invalidate,
    onError: (error) => message.error(error instanceof ApiError ? error.message : "Xác nhận thất bại"),
  });

  if (isLoading) return <Skeleton active paragraph={{ rows: 8 }} />;
  if (!order) return null;

  const nextAction = ORDER_STATUS_NEXT_ACTION[order.orderStatus];
  const canCancel = order.orderStatus !== "COMPLETED" && order.orderStatus !== "CANCELLED";
  const zaloHref = `https://zalo.me/${order.phone.replace(/\D/g, "")}`;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3.5">
          <div className="text-sm text-ink-muted">Đơn hàng /</div>
          <div className="font-mono text-lg font-medium md:text-[22px]">{order.orderCode}</div>
          <OrderStatusBadge status={order.orderStatus} />
        </div>
        <div className="flex gap-2.5">
          {canCancel && (
            <Button variant="danger-outline" onClick={() => setCancelOpen(true)}>
              Hủy đơn
            </Button>
          )}
          {nextAction && (
            <Button variant="brand" loading={statusMutation.isPending} onClick={() => statusMutation.mutate({ status: nextAction.to })}>
              {nextAction.label}
            </Button>
          )}
        </div>
      </div>

      {order.orderStatus === "CANCELLED" ? (
        <div className="rounded-xl border border-danger-border bg-danger-bg px-5 py-4 text-sm text-danger-text">
          Đơn hàng đã bị hủy.
        </div>
      ) : (
        <OrderStepper current={order.orderStatus} />
      )}

      <div className="grid gap-5 md:grid-cols-[1.5fr_1fr]">
        <div className="flex flex-col gap-5">
          <div className="overflow-hidden rounded-xl border border-line bg-white">
            <div className="border-b border-line px-[18px] py-4 text-[15px] font-semibold">Sản phẩm</div>
            <div className="grid grid-cols-[2.2fr_1fr_.6fr_1fr] gap-3.5 bg-surface-muted px-[18px] py-3 text-xs font-semibold text-ink-muted">
              <div>Tên món</div>
              <div>Quy cách</div>
              <div>SL</div>
              <div className="text-right">Thành tiền</div>
            </div>
            {order.items.map((item) => (
              <div key={item.id} className="grid grid-cols-[2.2fr_1fr_.6fr_1fr] items-center gap-3.5 border-b border-line-hairline px-[18px] py-3.5 text-sm">
                <div className="font-medium">{item.productNameSnapshot}</div>
                <div className="text-ink-muted">{[item.variantSnapshot, item.packageSnapshot].filter(Boolean).join(" · ") || "-"}</div>
                <div>{item.quantity}</div>
                <div className="text-right font-semibold">{item.lineTotal.toLocaleString("vi-VN")}đ</div>
              </div>
            ))}
            <div className="flex justify-end gap-10 px-[18px] py-4 text-lg font-bold">
              <div>Tổng cộng</div>
              <div className="text-brand-800">{order.subtotal.toLocaleString("vi-VN")}đ</div>
            </div>
          </div>

          {order.payment?.status === "PENDING" && (
            <div className="flex flex-col gap-3.5 rounded-xl border border-warn-border bg-white p-5">
              <div className="flex items-center justify-between">
                <div className="text-[15px] font-semibold">Xác nhận thanh toán thủ công</div>
                <PaymentStatusBadge status="PENDING" />
              </div>
              <p className="text-sm leading-relaxed text-ink-muted">
                Đối chiếu số tiền {order.subtotal.toLocaleString("vi-VN")}đ với sao kê ngân hàng trước khi xác nhận.
              </p>
              <Button variant="brand" className="w-fit" loading={confirmMutation.isPending} onClick={() => confirmMutation.mutate()}>
                Xác nhận đã nhận tiền
              </Button>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-2.5 rounded-xl border border-line bg-white p-5">
            <div className="text-[15px] font-semibold">Thông tin khách</div>
            <div>
              <div className="text-xs text-ink-muted">Họ tên</div>
              <div className="text-[15px] font-medium">{order.customerName}</div>
            </div>
            <div>
              <div className="text-xs text-ink-muted">Số điện thoại</div>
              <div className="text-[15px] font-medium">{order.phone}</div>
            </div>
            <div>
              <div className="text-xs text-ink-muted">Địa chỉ</div>
              <div className="text-[15px] leading-relaxed">{order.deliveryAddress}</div>
            </div>
            {order.note && (
              <div className="rounded-lg bg-surface-muted p-3 text-sm leading-relaxed text-ink-muted">Ghi chú: {order.note}</div>
            )}
            <div className="flex gap-2.5 pt-1">
              <a href={`tel:${order.phone}`} className="flex-1">
                <Button variant="outline-brand" fullWidth>
                  Gọi
                </Button>
              </a>
              <a href={zaloHref} target="_blank" rel="noreferrer" className="flex-1">
                <Button variant="outline-brand" fullWidth>
                  Zalo
                </Button>
              </a>
            </div>
          </div>
        </div>
      </div>

      <Modal
        title="Hủy đơn hàng"
        open={cancelOpen}
        onCancel={() => setCancelOpen(false)}
        onOk={() => statusMutation.mutate({ status: "CANCELLED", reason: cancelReason })}
        okText="Xác nhận hủy"
        cancelText="Đóng"
        okButtonProps={{ danger: true, disabled: !cancelReason.trim(), loading: statusMutation.isPending }}
      >
        <p className="mb-2 text-sm text-ink-muted">Vui lòng nhập lý do hủy đơn — sẽ được lưu vào lịch sử đơn hàng.</p>
        <Textarea rows={3} value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} placeholder="Ví dụ: khách hủy do đổi ý…" />
      </Modal>
    </div>
  );
}
