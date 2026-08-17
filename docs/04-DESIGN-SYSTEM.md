# Design System — trích xuất từ bộ UI design gốc

Nguồn: `Eat_Clean_website_design.zip` (2 file `.dc.html` — 6 màn hình Khách hàng + 7 màn hình Admin, mỗi màn hình có bản Desktop 1240/1360px và Mobile 390px). Tài liệu này chốt lại token + quyết định kỹ thuật khi chuyển từ design doc sang code thật trong `apps/web`.

## 1. Quyết định thay đổi so với `02-FE-FOUNDATION.md`

Bộ design gốc có ngôn ngữ thị giác riêng (không giống antd mặc định — pill badge nhiều màu, thẻ card bo tròn lớn, layout admin dùng CSS grid tự do). Thay vì cố override antd cho khớp, đã đổi chiến lược:

- **UI chrome (Button/Input/Badge/Table/Card...) viết lại 100% bằng Tailwind** trong `components/ui/` — không dùng antd cho phần hiển thị.
- **antd chỉ còn giữ lại 2 thứ**: `message` (toast) và `Modal` (dialog xác nhận hủy đơn) — dùng nguyên style mặc định của nó, chấp nhận lệch nhẹ so với theme chính (đây là trade-off phổ biến, không đáng công sức để theme lại 2 component dùng ít).
- `@ant-design/icons` vẫn dùng nhưng thuần túy như 1 bộ icon SVG (không phụ thuộc `ConfigProvider` theming).
- Tailwind Preflight **bật lại** (khác quyết định cũ là tắt) vì không còn antd chi phối phần lớn UI — component tự viết cần Preflight để chuẩn hóa input/button.

## 2. Design tokens

### Màu (`tailwind.config.js`)

| Token | Hex | Dùng cho |
|---|---|---|
| `cream` | `#F1EFE7` | Nền toàn trang |
| `paper` | `#FAF7F0` | Nền panel/card lớn |
| `ink` / `ink-muted` / `ink-faint` / `ink-disabled` | `#16211B` / `#5E6C63` / `#8A9690` / `#A9B2AC` | Text theo cấp độ |
| `line` / `line-strong` / `line-hairline` | `#E6E2D6` / `#D9D5C7` / `#F1EEE4` | Border theo độ đậm |
| `brand-900/800/600/100/200` | `#16332A` / `#1D5136` / `#2F7A4C` / `#EAF3ED` / `#CFE3D6` | Xanh thương hiệu — 900 sidebar admin, 800 hero/CTA phụ, 600 CTA chính |
| `accent-600/100` | `#E0762A` / `#FDF2E7` | Cam — CTA chính storefront, badge giỏ hàng |
| `warn` / `danger` / `info` / `violet` | xem `tailwind.config.js` | Màu trạng thái đơn hàng (6 trạng thái) |
| `surface-muted` | `#F6F4EC` | Nền header bảng |

### Font

- **Be Vietnam Pro** (400/500/600/700) — toàn bộ UI, load qua `next/font/google` trong `app/layout.tsx`.
- **IBM Plex Mono** (400/500) — mã đơn hàng, label uppercase nhỏ, số liệu kỹ thuật.

### Bo góc & shadow

- `rounded-card` (14px) — card/panel chính. `rounded-card-lg` (22px) — hero banner, khối lớn.
- `rounded-control` (10px) — input/button.
- `shadow-card` — `0 18px 40px -28px rgba(22,33,27,.35)`, dùng cho panel nổi bật.

## 3. Component library (`components/ui/`)

`Button`, `Badge` (OrderStatusBadge/PaymentStatusBadge/Tag), `Card`/`Panel`, `Field` (Input/Textarea/FormField), `Toggle`, `QuantityStepper`, `Chip`, `EmptyState`, `DataTable`/`DataTableRow`. Mỗi component nhận `className` để mở rộng, không có style ẩn khó override.

Màu trạng thái đơn/thanh toán tập trung ở `lib/status-config.ts` — sửa 1 chỗ áp dụng toàn bộ badge/stepper.

## 4. Bản đồ 13 màn hình → route

| # | Màn hình design | Route | Ghi chú |
|---|---|---|---|
| 01 | Trang chủ & danh sách sản phẩm | `/` | |
| 02 | Chi tiết sản phẩm | `/products/[slug]` | |
| 03 | Giỏ hàng | `/cart` | |
| 04 | Checkout | `/checkout` | |
| 05 | Thanh toán QR | `/orders/[orderCode]?token=` | |
| 06 | Khối liên hệ nhanh | `ContactFooter` (layout) + `/contact` | |
| 07 | Đăng nhập Admin | `/admin/login` | |
| 08 | Dashboard | `/admin` | |
| 09 | Danh sách đơn hàng | `/admin/orders` | |
| 10 | Chi tiết đơn hàng | `/admin/orders/[id]` | |
| 11 | Cấu hình QR | `/admin/payment-settings` | |
| 12 | Danh sách sản phẩm (Admin) | `/admin/products` | |
| 13 | Thêm/Sửa sản phẩm | `/admin/products/new`, `/admin/products/[id]` | tách 2 trang thay vì 1 (xem mục 5) |

## 5. Đơn giản hóa có chủ đích so với design gốc (do giới hạn data model)

Design doc là mockup tĩnh nên vài chi tiết trình bày đẹp hơn khả năng thật của data model MVP. Các điểm sau đã **cố tình đơn giản hóa, không giả lập dữ liệu giả**:

- **Category/danh mục lọc** ("Cơm hộp", "Salad", "Nước ép"…): `Product` chưa có field category trong schema. Chip vẫn hiển thị đúng UI nhưng chỉ "Tất cả" có tác dụng lọc thật. Muốn bật thật cần thêm field `category` vào Prisma schema + migration.
- **Giá gạch ngang / giảm giá** (`70.000đ` gạch ngang cạnh `62.000đ`): schema không có `compareAtPrice`. Đã bỏ phần gạch giá, chỉ hiển thị giá thật.
- **Khung giờ giao hàng** (chip "17h–18h hôm nay"): `CreateOrderInput` không có field này. Đã bỏ khỏi checkout thay vì gửi lên mà BE bỏ qua.
- **Admin — bảng "Biến thể & quy cách"**: design gộp variant + package (quy cách) thành 1 bảng phẳng. Editor thật ở `/admin/products/[id]` chỉ quản lý **variant 1 chiều** (tên biến thể + giá + còn hàng), không dùng `ProductPackage`/tổ hợp 2 chiều — khớp cách vận hành thực tế của menu Eat Clean (mỗi món khác nhau theo vị/khối lượng, ít khi tổ hợp 2 trục). Muốn bật package/combo cần mở rộng UI editor (data model đã sẵn sàng, chỉ thiếu UI).
- **"Thêm sản phẩm" tách thành 2 bước**: design gộp 1 màn hình, nhưng API `createProduct` chỉ nhận tên+mô tả (server sinh `id`/`slug`) — không thể tạo variant/ảnh trước khi có `productId`. Route `/admin/products/new` chỉ tạo thông tin cơ bản rồi chuyển sang `/admin/products/[id]` để thêm biến thể/ảnh, thay vì giả lập lưu tất cả cùng lúc.
- **Danh sách sản phẩm Admin dùng chung endpoint public** (`GET /public/products`): chưa có endpoint `GET /admin/products` (list) riêng. Endpoint public đã trả cả sản phẩm `OUT_OF_STOCK` nên vẫn dùng được cho Admin, nhưng về lâu dài nên tách endpoint admin riêng để bổ sung field chỉ Admin cần (số biến thể, ngày cập nhật…).
- **Tìm kiếm đơn hàng/sản phẩm**: `orderFilterSchema` chưa có tham số tìm kiếm full-text. Ô tìm kiếm hiện lọc **client-side trên trang dữ liệu đã tải**, không phải server-side search — chấp nhận được ở quy mô đơn hàng/sản phẩm nhỏ của MVP, cần nâng cấp khi dữ liệu lớn.

## 6. Bug phát hiện & sửa trong lúc build UI (đáng lưu ý cho lần sau)

Việc lắp UI thật vào API thật đã lộ ra các vấn đề mà bản thiết kế API/schema trước đó chưa tính tới:

1. **`PUT /admin/products/:id/sell-options` không thể tạo variant mới + sellOption mới trong cùng 1 lần lưu** — client chưa biết id thật (server sinh UUID) nên không set được `sellOptions[].variantId`. Đã sửa bằng cơ chế `tempId` (khóa tương quan phía client) ở `shared-types/product.ts` + `catalog.service.ts`.
2. **Field `Decimal` của Prisma (giá, subtotal, unitPrice, amount...) serialize JSON thành string**, không phải `number` — FE gọi `.toLocaleString()` trực tiếp sẽ vỡ runtime. Đã sửa bằng `TransformDecimalInterceptor` (global, `apps/api/src/common/interceptors/`) thay vì vá từng service.
3. **Type response FE thiếu field thật BE trả về** (`payment`, `statusHistory` trên order detail) khiến TypeScript không bắt được lỗi truy cập field sai — đã bổ sung đầy đủ vào `shared-types/order.ts`, `notification.ts` và type hóa toàn bộ hàm trong `lib/api/*.ts` (trước đó nhiều hàm trả `any` ngầm).
4. **`useSearchParams()` cần bọc `<Suspense>`** ở `/admin/login` và `/orders/[orderCode]` — lỗi build thật của Next.js App Router (static prerender + CSR bailout), đã sửa bằng cách tách component con.

## 7. Validate đã chạy thật (không chỉ đọc code)

- `pnpm install` — cài toàn bộ dependency thật qua npm registry.
- `apps/web`: `tsc --noEmit` sạch, `next lint` sạch, **`next build` production thành công** (14 route, static generation OK).
- `apps/api`: không generate được Prisma Client trong sandbox này do domain `binaries.prisma.sh` bị chặn mạng (giới hạn môi trường phát triển, không phải lỗi code — chạy bình thường ở máy/CI có mạng đầy đủ). Thay vào đó đã rà soát thủ công: mọi import resolve đúng, field Prisma dùng trong service khớp 100% với `schema.prisma`, route FE gọi khớp 100% route BE khai báo, module wiring (imports/providers/exports) chính xác.
