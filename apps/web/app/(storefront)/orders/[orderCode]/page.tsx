"use client";

import { Suspense } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Skeleton } from "antd";
import { getPublicOrder } from "../../../../lib/api/orders";
import { useStorefrontConfig } from "../../../../hooks/useStorefrontConfig";
import { Button } from "../../../../components/ui/Button";
import { EmptyState } from "../../../../components/ui/EmptyState";

function OrderStatusContent() {
  const { orderCode } = useParams<{ orderCode: string }>();
  const token = useSearchParams().get("token") ?? "";
  const { data: config } = useStorefrontConfig();

  const { data: order, isLoading } = useQuery({
    queryKey: ["public-order", orderCode, token],
    queryFn: () => getPublicOrder(orderCode, token),
    enabled: !!orderCode && !!token,
  });

  if (isLoading) return <Skeleton active paragraph={{ rows: 6 }} />;
  if (!order) return <EmptyState title="Không tìm thấy đơn hàng" description="Đường dẫn có thể đã hết hạn hoặc không đúng." />;

  const isPaid = order.payment?.status === "PAID";
  const qrUrl = order.payment?.qrConfig?.imageUrl;
  const phone = config?.phone ?? "cửa hàng";

  return (
    <div className="mx-auto flex max-w-xl flex-col items-center gap-5 rounded-card-lg border border-line bg-white px-5 py-9 text-center md:px-8">
      <span
        className="inline-flex items-center gap-2 rounded-full border px-4 py-2"
        style={{
          background: isPaid ? "#EAF3ED" : "#FEF7E6",
          borderColor: isPaid ? "#CFE3D6" : "#EBD79A",
        }}
      >
        <span className="h-2 w-2 rounded-full" style={{ background: isPaid ? "#2F7A4C" : "#D9A521" }} />
        <span className="text-[13px] font-semibold" style={{ color: isPaid ? "#1D5136" : "#8A6A12" }}>
          {isPaid ? "Đã thanh toán" : "Chờ thanh toán"}
        </span>
      </span>

      <h1 className="text-2xl font-bold md:text-[28px]">
        {isPaid ? "Cảm ơn bạn đã đặt hàng!" : "Quét mã để chuyển khoản"}
      </h1>
      <p className="max-w-md text-[15px] leading-relaxed text-ink-muted">
        {isPaid
          ? "Đơn hàng đã được xác nhận thanh toán. Cửa hàng sẽ chuẩn bị và giao hàng theo thời gian đã hẹn."
          : "Đơn hàng được giữ trong 30 phút. Sau khi chuyển khoản, cửa hàng sẽ xác nhận và gọi lại cho bạn."}
      </p>

      {!isPaid && (
        <div className="w-full rounded-card border border-line bg-white p-6 md:p-7">
          {qrUrl ? (
            <div className="flex flex-col items-center gap-5 md:flex-row md:items-center md:justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qrUrl} alt="QR thanh toán" className="h-[280px] w-[280px] rounded-xl border border-line object-contain" />
              <div className="flex flex-col items-center gap-3.5 md:min-w-[240px] md:items-start">
                <div className="text-center md:text-left">
                  <div className="text-[13px] text-ink-muted">Số tiền</div>
                  <div className="text-3xl font-bold text-brand-800">{order.subtotal.toLocaleString("vi-VN")}đ</div>
                </div>
                <div className="text-center md:text-left">
                  <div className="text-[13px] text-ink-muted">Mã đơn hàng</div>
                  <div className="font-mono text-lg">{order.orderCode}</div>
                </div>
                <Button variant="outline-brand" fullWidth>
                  Tôi đã chuyển khoản
                </Button>
                <p className="text-[13px] text-ink-muted">
                  Cần hỗ trợ? Gọi <span className="font-semibold text-ink">{phone}</span> hoặc nhắn Zalo.
                </p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-line-strong bg-cream/40 p-5">
              <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-faint">Trạng thái thay thế</div>
              <div className="text-[15px] font-semibold">Chưa cấu hình mã QR</div>
              <p className="text-sm leading-relaxed text-ink-muted">
                Cửa hàng chưa bật thanh toán QR. Vui lòng gọi {phone} để thanh toán khi nhận hàng.
              </p>
              {config?.phone && (
                <a href={`tel:${config.phone}`} className="w-full">
                  <Button variant="brand-dark" fullWidth>
                    Gọi cửa hàng
                  </Button>
                </a>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function OrderStatusPage() {
  return (
    <Suspense fallback={<Skeleton active paragraph={{ rows: 6 }} />}>
      <OrderStatusContent />
    </Suspense>
  );
}
