import { useQuery } from "@tanstack/react-query";
import { apiClient } from "../lib/api/client";
import type { StorefrontConfig } from "@eat-clean/shared-types";

export function useStorefrontConfig() {
  return useQuery({
    queryKey: ["storefront-config"],
    queryFn: async () => (await apiClient.get<StorefrontConfig>("/public/storefront-config")).data,
  });
}
