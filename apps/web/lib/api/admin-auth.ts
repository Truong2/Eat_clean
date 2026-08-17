import { apiClient } from "./client";
import type { AdminLoginInput } from "@eat-clean/shared-types";

export async function adminLogin(payload: AdminLoginInput) {
  const { data } = await apiClient.post("/admin/auth/login", payload);
  return data;
}

export async function adminLogout() {
  const { data } = await apiClient.post("/admin/auth/logout");
  return data;
}

export async function getCurrentAdmin() {
  const { data } = await apiClient.get("/admin/auth/me");
  return data;
}
