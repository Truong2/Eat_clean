import { apiClient } from "./client";
import type { PaymentQrConfig } from "@eat-clean/shared-types";

export async function confirmPayment(orderId: string) {
  const { data } = await apiClient.post(`/admin/orders/${orderId}/payment/confirm`);
  return data;
}

export async function getActiveQrConfig(): Promise<PaymentQrConfig | null> {
  const { data } = await apiClient.get<PaymentQrConfig | null>("/admin/payment-settings/qr");
  return data;
}

export async function uploadQrConfig(file: File): Promise<PaymentQrConfig> {
  const formData = new FormData();
  formData.append("file", file);
  const { data } = await apiClient.put<PaymentQrConfig>("/admin/payment-settings/qr", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}
