import { z } from "zod";

export const adminLoginSchema = z.object({
  loginName: z.string().min(1, "Vui lòng nhập tên đăng nhập"),
  password: z.string().min(1, "Vui lòng nhập mật khẩu"),
});
export type AdminLoginInput = z.infer<typeof adminLoginSchema>;

export const adminSessionResponseSchema = z.object({
  admin: z.object({
    id: z.string().uuid(),
    loginName: z.string(),
  }),
});
export type AdminSessionResponse = z.infer<typeof adminSessionResponseSchema>;
