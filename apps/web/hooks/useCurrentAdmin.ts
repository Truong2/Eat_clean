import { useQuery } from "@tanstack/react-query";
import { getCurrentAdmin } from "../lib/api/admin-auth";

export function useCurrentAdmin() {
  return useQuery({ queryKey: ["current-admin"], queryFn: getCurrentAdmin, retry: false });
}
