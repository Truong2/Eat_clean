"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createOrderSchema, type CreateOrderInput } from "@eat-clean/shared-types";
import { useCart } from "../../../hooks/useCart";
import { useCreateOrder } from "../../../hooks/useCreateOrder";
import { Button } from "../../../components/ui/Button";
import { FormField, Input, Textarea } from "../../../components/ui/Field";
import { EmptyState } from "../../../components/ui/EmptyState";

export default function CheckoutPage() {
  const router = useRouter();
  const { items, clear, displaySubtotal } = useCart();
  const createOrder = useCreateOrder();
  const [summaryOpen, setSummaryOpen] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateOrderInput>({
    resolver: zodResolver(createOrderSchema),
    defaultValues: { idempotencyKey: crypto.randomUUID() },
  });

  if (!items.length) {
    return (
      <EmptyState title="Giỏ hàng đang trống" description="Vui lòng thêm món trước khi thanh toán." />
    );
  }

  const subtotal = displaySubtotal();

  const onSubmit = handleSubmit((data) => {
    createOrder.mutate(
      { ...data, items: items.map((i) => ({ sellOptionId: i.sellOptionId, quantity: i.quantity })) },
      {
        onSuccess: (res) => {
          clear();
          router.push(`/orders/${res.order.orderCode}?token=${res.publicAccessToken}`);
        },
      },
    );
  });

  const summary = (
    <div className="flex flex-col gap-3.5 rounded-card border border-line bg-white p-5 md:p-6">
      <div className="text-[17px] font-bold">Tóm tắt đơn</div>
      {items.map((item) => (
        <div key={item.sellOptionId} className="flex items-center gap-3">
          <div className="flex-1">
            <div className="text-sm font-semibold">{item.productName}</div>
            <div className="text-xs text-ink-muted">
              {[item.variantLabel, item.packageLabel].filter(Boolean).join(" / ")} × {item.quantity}
            </div>
          </div>
          <div className="text-sm font-semibold">{(item.unitPrice * item.quantity).toLocaleString("vi-VN")}đ</div>
        </div>
      ))}
      <div className="flex flex-col gap-2 border-t border-line pt-3.5">
        <div className="flex justify-between text-sm text-ink-muted">
          <div>Tạm tính</div>
          <div>{subtotal.toLocaleString("vi-VN")}đ</div>
        </div>
        <div className="flex justify-between text-sm text-ink-muted">
          <div>Phí giao hàng</div>
          <div className="font-semibold text-brand-600">Miễn phí</div>
        </div>
        <div className="flex justify-between text-lg font-bold">
          <div>Tổng cộng</div>
          <div className="text-brand-800">{subtotal.toLocaleString("vi-VN")}đ</div>
        </div>
      </div>
      <Button variant="accent" size="lg" fullWidth loading={createOrder.isPending} onClick={onSubmit} type="button">
        Đặt hàng & chuyển sang QR
      </Button>
      <p className="text-center text-xs text-ink-muted">Thanh toán chuyển khoản qua QR sau khi đặt hàng.</p>
    </div>
  );

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold md:text-[26px]">Thông tin nhận hàng</h1>
      <div className="grid gap-9 md:grid-cols-[1.35fr_.95fr]">
        <form onSubmit={onSubmit} className="flex flex-col gap-5 rounded-card border border-line bg-white p-5 md:p-6">
          {/* Tóm tắt gấp gọn — mobile only */}
          <button
            type="button"
            onClick={() => setSummaryOpen((v) => !v)}
            className="flex items-center justify-between rounded-xl border border-line bg-white p-3.5 md:hidden"
          >
            <div className="text-left">
              <div className="text-sm font-semibold">Tóm tắt đơn · {items.length} món</div>
              <div className="text-[13px] font-bold text-brand-800">{subtotal.toLocaleString("vi-VN")}đ</div>
            </div>
            <span className="text-ink-muted">{summaryOpen ? "︿" : "⌄"}</span>
          </button>
          {summaryOpen && <div className="md:hidden">{summary}</div>}

          <div className="grid gap-5 md:grid-cols-2">
            <FormField label="Họ và tên" required error={errors.customerName?.message}>
              <Controller
                name="customerName"
                control={control}
                render={({ field }) => <Input {...field} error={!!errors.customerName} placeholder="Nguyễn Thu Hà" />}
              />
            </FormField>
            <FormField label="Số điện thoại" required error={errors.phone?.message}>
              <Controller
                name="phone"
                control={control}
                render={({ field }) => <Input {...field} error={!!errors.phone} placeholder="09xx xxx xxx" />}
              />
            </FormField>
          </div>

          <FormField
            label="Địa chỉ giao hàng"
            required
            error={errors.deliveryAddress?.message}
            hint="Ghi rõ số nhà / ngõ để shipper dễ tìm."
          >
            <Controller
              name="deliveryAddress"
              control={control}
              render={({ field }) => (
                <Input {...field} error={!!errors.deliveryAddress} placeholder="Xóm Trại, Song Liễu, Thuận Thành, Bắc Ninh" />
              )}
            />
          </FormField>

          <FormField label="Ghi chú">
            <Controller
              name="note"
              control={control}
              render={({ field }) => <Textarea {...field} rows={3} placeholder="Ví dụ: ít muối, gọi trước khi tới…" />}
            />
          </FormField>

          <div className="flex gap-3 rounded-xl bg-brand-100 p-3.5">
            <span className="mt-0.5 h-5 w-5 flex-none rounded-full bg-brand-600" />
            <p className="text-[13px] leading-relaxed text-brand-800">
              Miễn phí giao hàng trong bán kính 5km quanh Song Liễu. Ngoài khu vực này, nhân viên sẽ gọi lại để xác nhận
              phí giao.
            </p>
          </div>
        </form>

        <div className="hidden md:block">{summary}</div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-white p-3.5 md:hidden">
        <Button variant="accent" fullWidth loading={createOrder.isPending} onClick={onSubmit}>
          Đặt hàng · {subtotal.toLocaleString("vi-VN")}đ
        </Button>
      </div>
    </div>
  );
}
