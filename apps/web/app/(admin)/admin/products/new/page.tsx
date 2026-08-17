"use client";

import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { message } from "antd";
import { createProductSchema, type CreateProductInput } from "@eat-clean/shared-types";
import { apiClient, ApiError } from "../../../../../lib/api/client";
import { Button } from "../../../../../components/ui/Button";
import { FormField, Input, Textarea } from "../../../../../components/ui/Field";

async function createProduct(payload: CreateProductInput) {
  const { data } = await apiClient.post<{ id: string }>("/admin/products", payload);
  return data;
}

export default function AdminNewProductPage() {
  const router = useRouter();
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateProductInput>({ resolver: zodResolver(createProductSchema) });

  const createMutation = useMutation({
    mutationFn: createProduct,
    onSuccess: (product) => {
      message.success("Đã tạo sản phẩm — tiếp tục thêm biến thể, giá và ảnh.");
      router.push(`/admin/products/${product.id}`);
    },
    onError: (error) => message.error(error instanceof ApiError ? error.message : "Tạo sản phẩm thất bại"),
  });

  return (
    <div className="max-w-xl">
      <h1 className="mb-5 text-2xl font-bold">Thêm sản phẩm</h1>
      <form
        onSubmit={handleSubmit((data) => createMutation.mutate(data))}
        className="flex flex-col gap-5 rounded-xl border border-line bg-white p-5 md:p-[22px]"
      >
        <FormField label="Tên sản phẩm" required error={errors.name?.message}>
          <Controller
            name="name"
            control={control}
            render={({ field }) => <Input {...field} error={!!errors.name} placeholder="Cơm gạo lứt ức gà áp chảo" />}
          />
        </FormField>
        <FormField label="Mô tả" hint="Mô tả ngắn hiển thị ở trang chi tiết sản phẩm.">
          <Controller name="description" control={control} render={({ field }) => <Textarea {...field} rows={4} />} />
        </FormField>
        <div className="flex gap-2.5">
          <Button type="button" variant="outline" onClick={() => router.push("/admin/products")}>
            Hủy
          </Button>
          <Button type="submit" variant="brand" loading={createMutation.isPending}>
            Tạo sản phẩm & tiếp tục
          </Button>
        </div>
      </form>
    </div>
  );
}
