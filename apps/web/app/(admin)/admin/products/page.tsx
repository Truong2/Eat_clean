"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { message, Skeleton } from "antd";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useProducts } from "../../../../hooks/useProducts";
import { apiClient, ApiError } from "../../../../lib/api/client";
import { Button } from "../../../../components/ui/Button";
import { Input } from "../../../../components/ui/Field";
import { Toggle } from "../../../../components/ui/Toggle";
import { DataTable, DataTableRow } from "../../../../components/ui/Table";
import { EmptyState } from "../../../../components/ui/EmptyState";

const DESKTOP_COLS = "72px 2.4fr 1fr 1.3fr .9fr";

export default function AdminProductsPage() {
  const { data: products, isLoading } = useProducts();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");

  const availabilityMutation = useMutation({
    mutationFn: ({ productId, checked }: { productId: string; checked: boolean }) =>
      apiClient.patch(`/admin/products/${productId}/availability`, {
        scope: "PRODUCT",
        targetId: productId,
        availabilityStatus: checked ? "AVAILABLE" : "OUT_OF_STOCK",
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["products"] }),
    onError: (error) => message.error(error instanceof ApiError ? error.message : "Cập nhật thất bại"),
  });

  const filtered = useMemo(() => {
    if (!products) return [];
    const q = search.trim().toLowerCase();
    return q ? products.filter((p) => p.name.toLowerCase().includes(q)) : products;
  }, [products, search]);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-2xl font-bold">
          Sản phẩm <span className="text-base font-medium text-ink-muted">· {products?.length ?? 0} món</span>
        </div>
        <div className="flex gap-2.5">
          <Input placeholder="Tìm tên món…" value={search} onChange={(e) => setSearch(e.target.value)} className="w-[220px]" />
          <Link href="/admin/products/new">
            <Button variant="brand">+ Thêm sản phẩm</Button>
          </Link>
        </div>
      </div>

      {isLoading ? (
        <Skeleton active paragraph={{ rows: 6 }} />
      ) : !filtered.length ? (
        <EmptyState title="Chưa có sản phẩm nào" />
      ) : (
        <>
          <div className="hidden md:block">
            <DataTable gridCols={DESKTOP_COLS} header={["Ảnh", "Tên món", "Giá", "Trạng thái", ""]}>
              {filtered.map((p) => (
                <DataTableRow key={p.id} gridCols={DESKTOP_COLS}>
                  <div className="h-14 w-14 overflow-hidden rounded-[9px] bg-surface-muted">
                    {p.primaryImageUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.primaryImageUrl} alt={p.name} className="h-full w-full object-cover" />
                    )}
                  </div>
                  <div className="text-[15px] font-semibold">{p.name}</div>
                  <div className="text-[15px] font-semibold">{p.fromPrice ? `${p.fromPrice.toLocaleString("vi-VN")}đ` : "—"}</div>
                  <div className="flex items-center gap-2.5">
                    <Toggle
                      checked={p.availabilityStatus === "AVAILABLE"}
                      onChange={(checked) => availabilityMutation.mutate({ productId: p.id, checked })}
                    />
                    <span className={p.availabilityStatus === "AVAILABLE" ? "text-sm font-semibold text-brand-800" : "text-sm font-semibold text-danger-text"}>
                      {p.availabilityStatus === "AVAILABLE" ? "Còn hàng" : "Hết hàng"}
                    </span>
                  </div>
                  <Link href={`/admin/products/${p.id}`} className="text-right text-sm font-semibold text-brand-600">
                    Sửa
                  </Link>
                </DataTableRow>
              ))}
            </DataTable>
          </div>

          <div className="grid grid-cols-2 gap-3 md:hidden">
            {filtered.map((p) => (
              <div key={p.id} className="overflow-hidden rounded-xl border border-line bg-white">
                <div className="h-24 bg-surface-muted">
                  {p.primaryImageUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.primaryImageUrl} alt={p.name} className="h-full w-full object-cover" />
                  )}
                </div>
                <div className="flex flex-col gap-2 p-3">
                  <div className="text-[13px] font-semibold leading-snug">{p.name}</div>
                  <div className="text-sm font-bold text-brand-800">{p.fromPrice ? `${p.fromPrice.toLocaleString("vi-VN")}đ` : "—"}</div>
                  <div className="flex items-center justify-between">
                    <span className={p.availabilityStatus === "AVAILABLE" ? "text-xs font-semibold text-brand-800" : "text-xs font-semibold text-danger-text"}>
                      {p.availabilityStatus === "AVAILABLE" ? "Còn hàng" : "Hết hàng"}
                    </span>
                    <Toggle
                      size="sm"
                      checked={p.availabilityStatus === "AVAILABLE"}
                      onChange={(checked) => availabilityMutation.mutate({ productId: p.id, checked })}
                    />
                  </div>
                  <Link href={`/admin/products/${p.id}`} className="flex h-11 items-center justify-center rounded-[9px] border border-brand-200 text-sm font-semibold text-brand-800">
                    Sửa
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
