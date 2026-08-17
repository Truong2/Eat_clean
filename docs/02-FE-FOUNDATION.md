# Frontend Foundation — Eat Clean Web (`apps/web`)

Tham chiếu: SRS §7 (UI/Screen Inventory), §9.2 (FE Architecture), §13 (FE–BE Contract Rules).

Stack: Next.js 14 App Router, TypeScript strict, **Tailwind CSS + Ant Design (antd v5)**, Zustand, TanStack Query, **Axios**, Zod.

## 1. Quyết định cấu trúc

Một app Next.js duy nhất, 2 route group dùng chung design token/component library (SRS §9.2: *"Hai route domain: Customer Storefront và Admin Portal, dùng chung Design Tokens/Component Library"*):

- `(storefront)` — public, mobile-first, không auth
- `(admin)` — protected bằng session cookie, desktop-first nhưng usable trên tablet

```
apps/web/
├── app/
│   ├── (storefront)/
│   │   ├── layout.tsx
│   │   ├── page.tsx                    # SCR_CAT_001 Home/Catalog — FR03
│   │   ├── products/[slug]/page.tsx    # SCR_CAT_002 Product Detail — FR04/FR05
│   │   ├── cart/page.tsx               # SCR_CART_002 Cart — FR07
│   │   ├── checkout/page.tsx           # SCR_CART_003 Checkout — FR08
│   │   ├── orders/[orderCode]/page.tsx # SCR_PAY_001 QR Payment / Order status — FR09
│   │   └── contact/page.tsx            # SCR_CONTACT_001 — FR19
│   ├── (admin)/
│   │   └── admin/
│   │       ├── layout.tsx              # route guard + shell (antd Layout/Sider/Header)
│   │       ├── login/page.tsx          # SCR_EXP_002 — FR02
│   │       ├── page.tsx                # SCR_ORDER_003 Home/Notifications — FR14
│   │       ├── orders/page.tsx         # SCR_ORDER_002 Orders list — FR13 (antd Table)
│   │       ├── orders/[id]/page.tsx    # Order detail + confirm payment — FR11/FR13
│   │       ├── products/page.tsx       # Product list (antd Table)
│   │       ├── products/[id]/page.tsx  # SCR_ADMIN_001/002/003 edit — FR15/FR16/FR17/FR18
│   │       └── payment-settings/page.tsx # SCR_PAY_002 QR settings — FR10 (antd Upload)
│   ├── AntdRegistry.tsx                 # SSR style registry — bắt buộc cho antd v5 + App Router
│   ├── layout.tsx                       # root layout — ConfigProvider theme, font, providers
│   └── globals.css
├── components/
│   ├── storefront/                      # ProductCard, SellOptionPicker, CartDrawer — antd + Tailwind
│   └── admin/                           # OrderStatusTag, NotificationBell, DataTable wrapper — antd là chính
├── lib/
│   ├── api/
│   │   ├── client.ts                    # axios instance + interceptor error mapping
│   │   ├── catalog.ts
│   │   ├── orders.ts
│   │   ├── payments.ts
│   │   └── admin-auth.ts
│   ├── antd-theme.ts                    # ThemeConfig — đồng bộ token với tailwind.config.js
│   ├── errors.ts                        # ERROR_CODE → thông báo tiếng Việt
│   └── query-client.ts
├── store/
│   └── cart.store.ts                    # Zustand — guest cart
├── hooks/
│   ├── useCart.ts
│   └── useProducts.ts
├── middleware.ts                        # guard route /admin/**
├── tailwind.config.js                   # corePlugins.preflight = false
├── Dockerfile
└── package.json
```

## 2. Tailwind + Ant Design — cách phối hợp

antd v5 tự inject CSS reset qua CSS-in-JS (`@ant-design/cssinjs`), **xung đột với Tailwind Preflight** (cả 2 đều reset margin/border/form-element style). Quy tắc:

- Tắt Preflight trong Tailwind, để antd làm chủ reset cho component chrome (button/input/table):
  ```js
  // apps/web/tailwind.config.js
  module.exports = {
    corePlugins: { preflight: false },
    content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
    theme: {
      extend: {
        colors: { primary: "#2E7D32" }, // phải khớp antd-theme.ts bên dưới
      },
    },
  };
  ```
- Đồng bộ màu/border-radius/font giữa 2 hệ thống token — 1 nguồn duy nhất (`lib/antd-theme.ts`), Tailwind chỉ tham chiếu lại giá trị đó, tránh lệch màu giữa nút antd và div Tailwind cạnh nhau.
- **Trade-off cần lưu ý:** antd default style thiên hướng "enterprise dashboard" — rất hợp cho **Admin Portal** (Table/Form/Upload/Steps có sẵn, đúng nhu cầu SRS §7 phần Admin). Với **Customer Storefront**, nếu dùng antd nguyên bản (Card/Button mặc định) dễ trông như trang quản trị chứ không phải storefront bán đồ ăn — nên custom `ConfigProvider theme.token` mạnh tay hơn ở route group `(storefront)`, hoặc dùng Tailwind cho phần layout/marketing (hero, product grid) và chỉ mượn antd cho phần tương tác (Drawer giỏ hàng, Steps checkout, Form).

```ts
// apps/web/lib/antd-theme.ts
import type { ThemeConfig } from "antd";

export const theme: ThemeConfig = {
  token: {
    colorPrimary: "#2E7D32",
    borderRadius: 8,
    fontFamily: "var(--font-sans)",
  },
};
```

```tsx
// apps/web/app/AntdRegistry.tsx — bắt buộc để tránh FOUC khi SSR với App Router
"use client";

import { useServerInsertedHTML } from "next/navigation";
import { createCache, extractStyle, StyleProvider } from "@ant-design/cssinjs";
import { useState } from "react";

export default function AntdRegistry({ children }: { children: React.ReactNode }) {
  const [cache] = useState(() => createCache());
  useServerInsertedHTML(() => (
    <style id="antd" dangerouslySetInnerHTML={{ __html: extractStyle(cache, true) }} />
  ));
  return <StyleProvider cache={cache}>{children}</StyleProvider>;
}
```

```tsx
// apps/web/app/layout.tsx
import { ConfigProvider } from "antd";
import AntdRegistry from "./AntdRegistry";
import { theme } from "../lib/antd-theme";
import "./globals.css";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body>
        <AntdRegistry>
          <ConfigProvider theme={theme}>{children}</ConfigProvider>
        </AntdRegistry>
      </body>
    </html>
  );
}
```

> Có thể thay `AntdRegistry.tsx` tự viết bằng package chính thức `@ant-design/nextjs-registry` (`pnpm --filter web add @ant-design/nextjs-registry`) nếu muốn ít code hơn — hành vi tương đương.

## 3. State management

| Loại state | Công cụ | Lý do |
|---|---|---|
| Guest cart (khách chưa checkout) | **Zustand** + `persist` middleware (localStorage) | Client state thuần, độc lập UI kit; SRS §9.2: *"guest cart là client state có local persistence"* |
| Catalog, product detail, order list/detail, notifications | **TanStack Query** | Server state — cache/refetch/loading/error chuẩn hóa cho UI states ở §7 (`default/loading/empty/error`) |
| Admin session | Không lưu client state — session nằm ở HttpOnly cookie, FE chỉ biết "authenticated hay không" qua response 401 (`AUTH_002`) | SRS §12 SEC |

### Zustand cart store

```ts
// apps/web/store/cart.store.ts
import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface CartItem {
  sellOptionId: string;
  productName: string;
  variantLabel?: string;
  packageLabel?: string;
  unitPrice: number; // chỉ để hiển thị tạm — KHÔNG dùng làm nguồn sự thật khi checkout (SRS §13)
  quantity: number;
}

interface CartState {
  items: CartItem[];
  addItem: (item: CartItem) => void;
  updateQuantity: (sellOptionId: string, quantity: number) => void;
  removeItem: (sellOptionId: string) => void;
  clear: () => void;
  displaySubtotal: () => number;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      addItem: (item) =>
        set((state) => {
          const existing = state.items.find((i) => i.sellOptionId === item.sellOptionId);
          if (existing) {
            // AC_CART_001_03: cùng sell_option_id thì tăng quantity thay vì tạo dòng trùng
            return {
              items: state.items.map((i) =>
                i.sellOptionId === item.sellOptionId ? { ...i, quantity: i.quantity + item.quantity } : i,
              ),
            };
          }
          return { items: [...state.items, item] };
        }),
      updateQuantity: (sellOptionId, quantity) =>
        set((state) => ({
          items:
            quantity < 1
              ? state.items.filter((i) => i.sellOptionId !== sellOptionId) // AC_CART_002_01
              : state.items.map((i) => (i.sellOptionId === sellOptionId ? { ...i, quantity } : i)),
        })),
      removeItem: (sellOptionId) =>
        set((state) => ({ items: state.items.filter((i) => i.sellOptionId !== sellOptionId) })),
      clear: () => set({ items: [] }),
      displaySubtotal: () => get().items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0),
    }),
    { name: "eat-clean-guest-cart" },
  ),
);
```

⚠️ `displaySubtotal()` **chỉ để hiển thị UI**. Khi submit checkout, request chỉ gửi `{ sellOptionId, quantity }[]` — BE tự resolve giá thật (§13, khớp `01-BE-FOUNDATION.md` §8).

## 4. API client — Axios + error mapping

```ts
// apps/web/lib/api/client.ts
import axios, { type AxiosError } from "axios";
import { ErrorMessages } from "../errors";

export class ApiError extends Error {
  constructor(public code: string, public status: number, public details?: unknown) {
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
```

```ts
// apps/web/lib/errors.ts
export const ErrorMessages: Record<string, string> = {
  AUTH_001: "Sai tên đăng nhập hoặc mật khẩu.",
  AUTH_002: "Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.",
  VAL_001: "Vui lòng kiểm tra lại thông tin đã nhập.",
  CART_001: "Giỏ hàng của bạn đang trống.",
  PRODUCT_001: "Không tìm thấy sản phẩm.",
  PRODUCT_002: "Lựa chọn này hiện đã hết hàng.",
  PRODUCT_003: "Tổ hợp lựa chọn không hợp lệ.",
  PAYMENT_001: "Cửa hàng chưa cấu hình mã QR thanh toán, vui lòng liên hệ trực tiếp.",
  PAYMENT_002: "Đơn hàng này đã được xác nhận thanh toán.",
  PAYMENT_003: "Không thể xác nhận thanh toán ở trạng thái hiện tại.",
  ORDER_001: "Không tìm thấy đơn hàng.",
  ORDER_002: "Một số sản phẩm trong giỏ đã thay đổi hoặc hết hàng, vui lòng kiểm tra lại.",
  ORDER_003: "Không thể chuyển sang trạng thái này.",
  ORDER_004: "Đơn hàng đã được ghi nhận trước đó.",
  MEDIA_001: "Tải ảnh lên thất bại, vui lòng thử lại.",
};
```

```ts
// apps/web/lib/api/orders.ts
import { apiClient } from "./client";
import type { CreateOrderInput } from "@eat-clean/shared-types";

export async function createOrder(payload: CreateOrderInput) {
  const { data } = await apiClient.post("/public/orders", payload);
  return data;
}

export async function getOrderByCode(orderCode: string) {
  const { data } = await apiClient.get(`/public/orders/${orderCode}`);
  return data;
}
```

TanStack Query mutation kết hợp antd `message` cho toast lỗi (không tự chế toast riêng):

```ts
// apps/web/hooks/useCreateOrder.ts
import { useMutation } from "@tanstack/react-query";
import { message } from "antd";
import { createOrder } from "../lib/api/orders";
import { ApiError } from "../lib/api/client";

export function useCreateOrder() {
  return useMutation({
    mutationFn: createOrder,
    onError: (error) => {
      if (error instanceof ApiError) message.error(error.message);
    },
  });
}
```

## 5. Admin route guard

`middleware.ts` chỉ kiểm tra **sự tồn tại** của session cookie (không giải mã — opaque cookie do BE quản lý); validate thật xảy ra ở mỗi request tới API (BE trả `AUTH_002` nếu invalid, FE redirect `/admin/login`).

```ts
// apps/web/middleware.ts
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const SESSION_COOKIE_NAME = "eat_clean_admin_session";

export function middleware(req: NextRequest) {
  const isAdminRoute = req.nextUrl.pathname.startsWith("/admin") && req.nextUrl.pathname !== "/admin/login";
  if (!isAdminRoute) return NextResponse.next();

  const hasSession = req.cookies.has(SESSION_COOKIE_NAME);
  if (!hasSession) {
    const loginUrl = new URL("/admin/login", req.url);
    loginUrl.searchParams.set("next", req.nextUrl.pathname);
    return NextResponse.redirect(loginUrl);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/admin/:path*"] };
```

Ngoài middleware, mọi Server Component fetch admin data nên `try/catch` bắt `AUTH_002` → `redirect("/admin/login")` (defense in depth, vì middleware chỉ check cookie tồn tại chứ không check hết hạn).

## 6. Shared types (`packages/shared-types`) — Zod dùng chung FE/BE

```ts
// packages/shared-types/src/order.ts
import { z } from "zod";

export const createOrderItemSchema = z.object({
  sellOptionId: z.string().uuid(),
  quantity: z.number().int().min(1),
});

export const createOrderSchema = z.object({
  customerName: z.string().min(1).max(100),
  phone: z.string().min(8).max(20),
  deliveryAddress: z.string().min(1).max(500),
  note: z.string().max(1000).optional(),
  items: z.array(createOrderItemSchema).min(1),
  idempotencyKey: z.string().uuid(),
});
export type CreateOrderInput = z.infer<typeof createOrderSchema>;

export const orderStatusEnum = z.enum(["NEW", "CONFIRMED", "PREPARING", "DELIVERING", "COMPLETED", "CANCELLED"]);
export const paymentStatusEnum = z.enum(["PENDING", "PAID"]);
export const availabilityStatusEnum = z.enum(["AVAILABLE", "OUT_OF_STOCK"]);

export const adminLoginSchema = z.object({
  loginName: z.string().min(1),
  password: z.string().min(1),
});
export type AdminLoginInput = z.infer<typeof adminLoginSchema>;
```

Dùng ở FE (`react-hook-form` + `zodResolver(createOrderSchema)` cho form checkout — form components render bằng antd `Form.Item` + `Controller`) và BE (`ZodValidationPipe` — xem `01-BE-FOUNDATION.md` §5) — cùng 1 nguồn sự thật, tránh lệch validation rule 2 phía (SRS §13).

```tsx
// Ví dụ tối giản form checkout: antd Form + react-hook-form + Zod
import { Form, Input, Button } from "antd";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createOrderSchema, type CreateOrderInput } from "@eat-clean/shared-types";

export function CheckoutForm({ onSubmit }: { onSubmit: (data: CreateOrderInput) => void }) {
  const { control, handleSubmit, formState: { errors } } = useForm<CreateOrderInput>({
    resolver: zodResolver(createOrderSchema),
  });

  return (
    <Form layout="vertical" onFinish={handleSubmit(onSubmit)}>
      <Form.Item label="Họ tên" validateStatus={errors.customerName ? "error" : ""} help={errors.customerName?.message}>
        <Controller name="customerName" control={control} render={({ field }) => <Input {...field} />} />
      </Form.Item>
      <Button type="primary" htmlType="submit">Đặt hàng & tiếp tục thanh toán</Button>
    </Form>
  );
}
```

## 7. Data fetching pattern

- **Server Components**: fetch catalog/product detail/storefront config (public, không cần interactivity phức tạp) — giảm client JS, tốt cho SEO storefront.
- **Client Components + TanStack Query + Axios**: nơi cần re-fetch theo action — Cart, Checkout submit, Admin Orders (antd `Table` với `pagination`/`filter` server-side), Admin Notifications (poll định kỳ, không có realtime/WS trong MVP).
- Admin notification: `useQuery` với `refetchInterval` (15–30s) thay vì WebSocket — khớp SRS §14 Usability: *"không mô phỏng realtime bank detection"*.

## 8. Environment variables

```bash
NEXT_PUBLIC_API_BASE_URL=https://api.eatclean.example.com/api/v1
NEXT_PUBLIC_SITE_NAME=Eat Clean
```

## 9. Testing

- Unit/component: Vitest + Testing Library — `SellOptionPicker` (disable option OUT_OF_STOCK — AC_CAT_003_03), `CartDrawer` (quantity min = 1), `NotificationBell` (unread count). antd component test được bằng Testing Library bình thường (render DOM thật, không cần mock riêng).
- E2E: Playwright — cover minimum regression set SRS §15 chạy trên FE thật + BE thật (Docker Compose test stack): guest checkout không gặp login gate, add-to-cart option hết hàng bị chặn, double-submit checkout, QR missing state, order status transition hiển thị đúng theo state machine.

## 10. UI states bắt buộc

Mọi màn hình liệt kê ở SRS §7 phải implement đủ state khai báo (`default/loading/empty/error/disabled/success`). Tận dụng sẵn có của antd: `Skeleton` (loading), `Empty` (empty state), `Result`/`Alert` (error state), `Button loading` prop (submit disabled trong lúc xử lý) — tránh mỗi trang tự chế 1 kiểu loading khác nhau.
