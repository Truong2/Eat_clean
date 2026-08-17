"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { message, Skeleton } from "antd";
import {
  updateProductSchema,
  upsertSellOptionsSchema,
  type UpdateProductInput,
  type UpsertSellOptionsInput,
} from "@eat-clean/shared-types";
import { apiClient, ApiError } from "../../../../../lib/api/client";
import { Button } from "../../../../../components/ui/Button";
import { FormField, Input, Textarea } from "../../../../../components/ui/Field";
import { Toggle } from "../../../../../components/ui/Toggle";

interface AdminSellOption {
  id: string;
  variantId: string | null;
  packageId: string | null;
  price: number;
  availabilityStatus: "AVAILABLE" | "OUT_OF_STOCK";
}
interface AdminProductDetail {
  id: string;
  name: string;
  description: string | null;
  availabilityStatus: "AVAILABLE" | "OUT_OF_STOCK";
  images: { id: string; publicUrl: string; isPrimary: boolean }[];
  variants: { id: string; name: string }[];
  packages: { id: string; label: string }[];
  sellOptions: AdminSellOption[];
}

/** Dòng biến thể đơn giản hóa cho UI: 1 biến thể ↔ 1 mức giá, không dùng package (quy cách nhiều lớp)
 *  — khớp cách vận hành thực tế của menu Eat Clean (mỗi món khác nhau theo vị/khối lượng, không tổ hợp 2 chiều). */
interface VariantRow {
  tempId: string; // khóa tương quan — dùng variantId thật nếu đã tồn tại, id ngẫu nhiên nếu là dòng mới
  variantId?: string; // id thật của ProductVariant
  sellOptionId?: string; // id thật của ProductSellOption — KHÁC variantId, không được gộp chung
  name: string;
  price: number;
  available: boolean;
}

async function getAdminProduct(id: string): Promise<AdminProductDetail> {
  const { data } = await apiClient.get(`/admin/products/${id}`);
  return data;
}

export default function AdminProductEditPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: product, isLoading } = useQuery({ queryKey: ["admin-product", id], queryFn: () => getAdminProduct(id) });
  const [rows, setRows] = useState<VariantRow[]>([]);

  useEffect(() => {
    if (!product) return;
    const initial: VariantRow[] = product.variants
      .map((v): VariantRow | null => {
        const so = product.sellOptions.find((s) => s.variantId === v.id && s.packageId === null);
        if (!so) return null;
        return {
          tempId: v.id,
          variantId: v.id,
          sellOptionId: so.id,
          name: v.name,
          price: so.price,
          available: so.availabilityStatus === "AVAILABLE",
        };
      })
      .filter((r): r is VariantRow => r !== null);
    // Re-seeds the locally-editable rows whenever the fetched product changes; not a
    // derived-during-render value since rows are mutated independently afterward by the admin.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRows(initial);
  }, [product]);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["admin-product", id] });

  const {
    control,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<UpdateProductInput>({ resolver: zodResolver(updateProductSchema) });

  useEffect(() => {
    if (product) reset({ name: product.name, description: product.description ?? undefined });
  }, [product, reset]);

  const updateInfoMutation = useMutation({
    mutationFn: (values: UpdateProductInput) => apiClient.put(`/admin/products/${id}`, values),
    onSuccess: () => {
      message.success("Đã lưu thông tin sản phẩm");
      invalidate();
    },
    onError: (error) => message.error(error instanceof ApiError ? error.message : "Lưu thất bại"),
  });

  const availabilityMutation = useMutation({
    mutationFn: (checked: boolean) =>
      apiClient.patch(`/admin/products/${id}/availability`, {
        scope: "PRODUCT",
        targetId: id,
        availabilityStatus: checked ? "AVAILABLE" : "OUT_OF_STOCK",
      }),
    onSuccess: invalidate,
  });

  const saveVariantsMutation = useMutation({
    mutationFn: (payload: UpsertSellOptionsInput) => apiClient.put(`/admin/products/${id}/sell-options`, payload),
    onSuccess: () => {
      message.success("Đã lưu biến thể & giá");
      invalidate();
    },
    onError: (error) => message.error(error instanceof ApiError ? error.message : "Lưu biến thể thất bại"),
  });

  const uploadImageMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("file", file);
      await apiClient.post(`/admin/products/${id}/images`, formData, { headers: { "Content-Type": "multipart/form-data" } });
    },
    onSuccess: invalidate,
    onError: (error) => message.error(error instanceof ApiError ? error.message : "Tải ảnh thất bại"),
  });

  const deleteImageMutation = useMutation({
    mutationFn: (imageId: string) => apiClient.delete(`/admin/products/${id}/images/${imageId}`),
    onSuccess: invalidate,
  });

  function saveVariants() {
    const payload = upsertSellOptionsSchema.parse({
      variants: rows.map((r) => ({ tempId: r.tempId, id: r.variantId, name: r.name, displayOrder: 0 })),
      packages: [],
      sellOptions: rows.map((r) => ({
        id: r.sellOptionId,
        variantTempId: r.tempId,
        packageTempId: null,
        price: r.price,
      })),
    });
    saveVariantsMutation.mutate(payload);
  }

  if (isLoading || !product) return <Skeleton active paragraph={{ rows: 10 }} />;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-2xl font-bold">Sửa sản phẩm</div>
          <div className="text-sm text-ink-muted">{product.name}</div>
        </div>
        <Button variant="outline" onClick={() => router.push("/admin/products")}>
          ← Danh sách sản phẩm
        </Button>
      </div>

      <div className="grid gap-5 md:grid-cols-[1.5fr_1fr]">
        <div className="flex flex-col gap-5">
          <form
            onSubmit={handleSubmit((data) => updateInfoMutation.mutate(data))}
            className="flex flex-col gap-4 rounded-xl border border-line bg-white p-5 md:p-[22px]"
          >
            <div className="text-[15px] font-semibold">Thông tin cơ bản</div>
            <FormField label="Tên sản phẩm" required error={errors.name?.message}>
              <Controller name="name" control={control} render={({ field }) => <Input {...field} error={!!errors.name} />} />
            </FormField>
            <FormField label="Mô tả">
              <Controller name="description" control={control} render={({ field }) => <Textarea {...field} rows={4} />} />
            </FormField>
            <Button type="submit" variant="brand" className="w-fit" loading={updateInfoMutation.isPending}>
              Lưu thông tin
            </Button>
          </form>

          <div className="flex flex-col gap-4 rounded-xl border border-line bg-white p-5 md:p-[22px]">
            <div className="flex items-center justify-between">
              <div className="text-[15px] font-semibold">Biến thể & giá</div>
              <Button
                variant="outline-brand"
                size="sm"
                onClick={() => setRows((r) => [...r, { tempId: crypto.randomUUID(), name: "", price: 0, available: true }])}
              >
                + Thêm dòng
              </Button>
            </div>
            <div className="overflow-hidden rounded-lg border border-line">
              <div className="grid grid-cols-[1.6fr_1fr_1fr_44px] gap-3.5 bg-surface-muted px-3.5 py-3 text-xs font-semibold text-ink-muted">
                <div>Tên biến thể</div>
                <div>Giá (đ)</div>
                <div>Còn hàng</div>
                <div />
              </div>
              {rows.map((row, i) => (
                <div key={row.tempId} className="grid grid-cols-[1.6fr_1fr_1fr_44px] items-center gap-3.5 border-t border-line-hairline px-3.5 py-3">
                  <Input
                    value={row.name}
                    onChange={(e) => setRows((r) => r.map((x, xi) => (xi === i ? { ...x, name: e.target.value } : x)))}
                    placeholder="VD: Hộp 450g"
                    className="h-[42px]"
                  />
                  <Input
                    type="number"
                    value={row.price}
                    onChange={(e) => setRows((r) => r.map((x, xi) => (xi === i ? { ...x, price: Number(e.target.value) } : x)))}
                    className="h-[42px]"
                  />
                  <div className="flex items-center gap-2.5">
                    <Toggle
                      checked={row.available}
                      onChange={(v) => setRows((r) => r.map((x, xi) => (xi === i ? { ...x, available: v } : x)))}
                    />
                    <span className={row.available ? "text-xs font-semibold text-brand-800" : "text-xs font-semibold text-danger-text"}>
                      {row.available ? "Còn hàng" : "Hết hàng"}
                    </span>
                  </div>
                  <button
                    type="button"
                    aria-label="Xóa dòng"
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-line text-ink-faint"
                    onClick={() => setRows((r) => r.filter((_, xi) => xi !== i))}
                  >
                    ×
                  </button>
                </div>
              ))}
              {!rows.length && <div className="p-4 text-sm text-ink-muted">Chưa có biến thể nào — bấm &quot;+ Thêm dòng&quot; để tạo.</div>}
            </div>
            <Button variant="brand" className="w-fit" loading={saveVariantsMutation.isPending} onClick={saveVariants}>
              Lưu biến thể & giá
            </Button>
          </div>
        </div>

        <div className="flex flex-col gap-4 rounded-xl border border-line bg-white p-5 md:p-[22px]">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[14px] font-semibold">Hiển thị trên thực đơn</div>
              <div className="text-xs text-ink-muted">Tắt để ẩn tạm thời</div>
            </div>
            <Toggle checked={product.availabilityStatus === "AVAILABLE"} onChange={(v) => availabilityMutation.mutate(v)} />
          </div>

          <div className="border-t border-line pt-4">
            <div className="mb-2 text-[14px] font-semibold">Ảnh sản phẩm</div>
            <p className="mb-3 text-xs leading-relaxed text-ink-muted">Ảnh đầu tiên là ảnh bìa.</p>
            <div className="grid grid-cols-2 gap-2.5">
              {product.images.map((img) => (
                <div key={img.id} className="relative h-[110px] overflow-hidden rounded-[10px]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img.publicUrl} alt="" className="h-full w-full object-cover" />
                  {img.isPrimary && (
                    <span className="absolute left-1.5 top-1.5 rounded-[5px] bg-brand-800 px-2 py-0.5 text-[10px] font-semibold text-white">
                      Bìa
                    </span>
                  )}
                  <button
                    type="button"
                    aria-label="Xóa ảnh"
                    onClick={() => deleteImageMutation.mutate(img.id)}
                    className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-white text-[13px] text-ink-muted"
                  >
                    ×
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex h-[110px] flex-col items-center justify-center gap-1.5 rounded-[10px] border-[1.5px] border-dashed border-brand-200 bg-[#F7FBF8] text-brand-600"
              >
                {uploadImageMutation.isPending ? (
                  <span className="text-xs">Đang tải…</span>
                ) : (
                  <>
                    <span className="text-xl">+</span>
                    <span className="font-mono text-[10px] text-ink-muted">THÊM ẢNH</span>
                  </>
                )}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) uploadImageMutation.mutate(file);
                  e.target.value = "";
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
