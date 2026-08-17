"use client";

import Link from "next/link";
import { useCart } from "../../../hooks/useCart";
import { Button } from "../../../components/ui/Button";
import { QuantityStepper } from "../../../components/ui/QuantityStepper";
import { EmptyState } from "../../../components/ui/EmptyState";
import { DataTable, DataTableRow } from "../../../components/ui/Table";

const DESKTOP_COLS = "2.4fr 1fr .9fr .9fr 48px";

export default function CartPage() {
  const { items, updateQuantity, removeItem, displaySubtotal } = useCart();

  if (!items.length) {
    return (
      <EmptyState
        title="Giỏ hàng của bạn đang trống"
        description="Chọn món yêu thích trong thực đơn Eat Clean nhé."
        action={
          <Link href="/">
            <Button variant="accent">Tiếp tục mua sắm</Button>
          </Link>
        }
      />
    );
  }

  const subtotal = displaySubtotal();

  return (
    <div>
      <h1 className="mb-5 text-2xl font-bold md:text-[26px]">Giỏ hàng ({items.length} món)</h1>

      {/* Desktop */}
      <div className="hidden md:block">
        <DataTable gridCols={DESKTOP_COLS} header={["Sản phẩm", "Lựa chọn", "Số lượng", "Thành tiền", ""]}>
          {items.map((item) => (
            <DataTableRow key={item.sellOptionId} gridCols={DESKTOP_COLS}>
              <div className="flex items-center gap-3.5">
                <div className="text-[15px] font-semibold">{item.productName}</div>
              </div>
              <div className="text-sm text-ink-muted">
                {[item.variantLabel, item.packageLabel].filter(Boolean).join(" / ") || "-"}
              </div>
              <QuantityStepper value={item.quantity} onChange={(v) => updateQuantity(item.sellOptionId, v)} />
              <div className="text-right text-base font-bold text-brand-800">
                {(item.unitPrice * item.quantity).toLocaleString("vi-VN")}đ
              </div>
              <button
                type="button"
                aria-label="Xóa"
                onClick={() => removeItem(item.sellOptionId)}
                className="flex h-9 w-9 items-center justify-center rounded-[9px] border border-line text-ink-faint hover:border-danger-border hover:text-danger-text"
              >
                ×
              </button>
            </DataTableRow>
          ))}
        </DataTable>

        <div className="mt-6 flex items-end justify-between gap-8">
          <p className="text-sm leading-relaxed text-ink-muted">
            Giao khu vực Song Liễu và lân cận trong 5km
            <br />
            Miễn phí giao hàng · đặt trước 20h
          </p>
          <div className="flex w-[360px] flex-col gap-2.5">
            <div className="flex justify-between text-sm text-ink-muted">
              <div>Tạm tính</div>
              <div>{subtotal.toLocaleString("vi-VN")}đ</div>
            </div>
            <div className="flex justify-between text-sm text-ink-muted">
              <div>Phí giao hàng</div>
              <div className="font-semibold text-brand-600">Miễn phí</div>
            </div>
            <div className="flex justify-between border-t border-line pt-3 text-xl font-bold">
              <div>Tổng cộng</div>
              <div className="text-brand-800">{subtotal.toLocaleString("vi-VN")}đ</div>
            </div>
            <Link href="/checkout" className="mt-1.5">
              <Button variant="accent" size="lg" fullWidth>
                Tiến hành thanh toán
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Mobile */}
      <div className="flex flex-col gap-3 pb-24 md:hidden">
        {items.map((item) => (
          <div key={item.sellOptionId} className="rounded-xl border border-line bg-white p-3">
            <div className="flex items-start justify-between gap-2">
              <div className="text-sm font-semibold leading-snug">{item.productName}</div>
              <button type="button" aria-label="Xóa" className="text-ink-faint" onClick={() => removeItem(item.sellOptionId)}>
                ×
              </button>
            </div>
            <div className="mt-1 text-xs text-ink-muted">
              {[item.variantLabel, item.packageLabel].filter(Boolean).join(" / ") || "-"}
            </div>
            <div className="mt-2.5 flex items-center justify-between">
              <QuantityStepper value={item.quantity} onChange={(v) => updateQuantity(item.sellOptionId, v)} />
              <div className="text-base font-bold text-brand-800">
                {(item.unitPrice * item.quantity).toLocaleString("vi-VN")}đ
              </div>
            </div>
          </div>
        ))}
        <div className="rounded-xl border border-line bg-white p-3.5">
          <div className="flex justify-between text-sm text-ink-muted">
            <div>Tạm tính</div>
            <div>{subtotal.toLocaleString("vi-VN")}đ</div>
          </div>
          <div className="mt-1.5 flex justify-between text-sm text-ink-muted">
            <div>Phí giao</div>
            <div className="font-semibold text-brand-600">Miễn phí (5km)</div>
          </div>
        </div>
      </div>
      <div className="fixed inset-x-0 bottom-[64px] z-10 flex flex-col gap-2.5 border-t border-line bg-white p-3.5 md:hidden">
        <div className="flex items-baseline justify-between">
          <div className="text-[13px] text-ink-muted">Tổng cộng</div>
          <div className="text-lg font-bold text-brand-800">{subtotal.toLocaleString("vi-VN")}đ</div>
        </div>
        <Link href="/checkout">
          <Button variant="accent" fullWidth>
            Tiến hành thanh toán
          </Button>
        </Link>
      </div>
    </div>
  );
}
