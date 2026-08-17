import { apiClient } from "./client";
import type { ProductListItem, ProductDetail } from "@eat-clean/shared-types";

export async function getProducts(): Promise<ProductListItem[]> {
  const { data } = await apiClient.get<ProductListItem[]>("/public/products");
  return data;
}

export async function getProductBySlug(slug: string): Promise<ProductDetail> {
  const { data } = await apiClient.get<ProductDetail>(`/public/products/${slug}`);
  return data;
}
