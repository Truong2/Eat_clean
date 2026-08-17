import { useQuery } from "@tanstack/react-query";
import { getProducts, getProductBySlug } from "../lib/api/catalog";

export function useProducts() {
  return useQuery({ queryKey: ["products"], queryFn: getProducts });
}

export function useProductDetail(slug: string) {
  return useQuery({ queryKey: ["product", slug], queryFn: () => getProductBySlug(slug), enabled: !!slug });
}
