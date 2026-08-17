import axios, { type AxiosError } from "axios";
import { ErrorMessages } from "../errors";

export class ApiError extends Error {
  constructor(
    public code: string,
    public status: number,
    public details?: unknown,
  ) {
    super(ErrorMessages[code] ?? "Đã có lỗi xảy ra, vui lòng thử lại.");
  }
}

export const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_BASE_URL,
  withCredentials: true, // gửi kèm HttpOnly session cookie cho Admin routes
  headers: { "Content-Type": "application/json" },
});

apiClient.interceptors.response.use(
  (res) => res,
  (error: AxiosError<{ error?: { code: string; details?: unknown } }>) => {
    const code = error.response?.data?.error?.code ?? "SYS_001";
    const status = error.response?.status ?? 500;
    return Promise.reject(new ApiError(code, status, error.response?.data?.error?.details));
  },
);
