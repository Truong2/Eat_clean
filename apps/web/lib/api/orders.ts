import { apiClient } from "./client";
import type {
  CreateOrderInput,
  CreateOrderResponse,
  OrderDTO,
  OrderFilterInput,
  OrderListResponse,
  UpdateOrderStatusInput,
} from "@eat-clean/shared-types";

export async function createOrder(payload: CreateOrderInput): Promise<CreateOrderResponse> {
  const { data } = await apiClient.post<CreateOrderResponse>("/public/orders", payload);
  return data;
}

export async function getPublicOrder(orderCode: string, token: string): Promise<OrderDTO> {
  const { data } = await apiClient.get<OrderDTO>(`/public/orders/${orderCode}`, { params: { token } });
  return data;
}

export async function listAdminOrders(filter: Partial<OrderFilterInput>): Promise<OrderListResponse> {
  const { data } = await apiClient.get<OrderListResponse>("/admin/orders", { params: filter });
  return data;
}

export async function getAdminOrder(id: string): Promise<OrderDTO> {
  const { data } = await apiClient.get<OrderDTO>(`/admin/orders/${id}`);
  return data;
}

export async function updateOrderStatus(id: string, payload: UpdateOrderStatusInput): Promise<OrderDTO> {
  const { data } = await apiClient.patch<OrderDTO>(`/admin/orders/${id}/status`, payload);
  return data;
}
