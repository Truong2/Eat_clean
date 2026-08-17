# Eat Clean — Bộ tài liệu Foundation (FE / BE / DevOps)

> Nguồn: `SRS-Eat-Clean-v1_0.md` (FR01–FR19, §9–14 Technical Design Annex).
> **v1.1** — cập nhật quyết định stack: BE chuyển từ Express sang **NestJS**; FE dùng **Ant Design (antd)** thay vì shadcn/ui, **Axios** thay vì fetch thuần. Các phần khác (Prisma schema, module map, error code, order flow, security) giữ nguyên vì độc lập với framework.

## 1. Cấu trúc bộ tài liệu

| File | Nội dung |
|---|---|
| `00-README-FOUNDATION.md` | File này — tổng quan, quyết định stack, cấu trúc monorepo |
| `01-BE-FOUNDATION.md` | Backend: NestJS modular monolith, Prisma schema, error codes, guard/pipe/filter, order flow |
| `02-FE-FOUNDATION.md` | Frontend: Next.js App Router (storefront + admin) với antd + Tailwind, Zustand, TanStack Query, Axios |
| `03-DEVOPS-DEPLOY-VPS.md` | Docker, Nginx, GitHub Actions CI/CD, VPS setup, backup, rollback |

## 2. Quyết định tech stack

| Layer | Lựa chọn | Lý do |
|---|---|---|
| BE framework | **NestJS 10** (Express adapter) + TypeScript strict | Theo yêu cầu. Cấu trúc `Module/Controller/Service/Guard/Pipe/Filter` map rất tự nhiên vào 7 module đã định nghĩa ở SRS §9.3 (Auth, Catalog, Order, Payment, Notification, Config, Media) — mỗi module SRS = 1 NestJS `Module` |
| ORM | Prisma + PostgreSQL 16 | Giữ nguyên. NestJS không ép ORM cụ thể (TypeORM là phổ biến trong ecosystem Nest nhưng không bắt buộc); giữ Prisma vì schema đã map 1:1 SRS §10 và cho phép **dùng chung Zod schema giữa FE/BE** — nếu đổi sang TypeORM + class-validator sẽ phải viết 2 bộ validation rule (DTO decorator ở BE, Zod ở FE), dễ lệch contract. Trade-off: mất một số tiện ích Nest-native của TypeORM (Active Record pattern, Nest module `@nestjs/typeorm`), đổi lại validation nhất quán toàn hệ thống — ưu tiên điểm này vì SRS §13 yêu cầu rõ "Enums order/payment/availability phải dùng chung giữa FE DTO types, BE validation và DB mapping" |
| Validation ở BE | **Zod** qua custom `ZodValidationPipe`, KHÔNG dùng `class-validator` DTO mặc định của Nest | Tái dùng schema Zod từ `packages/shared-types` — cùng schema FE dùng cho `react-hook-form` |
| Auth | Session token tự quản lý qua bảng `admin_sessions` (Prisma) + HttpOnly Secure cookie, guard bằng `SessionAuthGuard` | SRS §12 SEC: không JWT/localStorage. Không dùng `express-session` + store adapter (vd `connect-pg-simple`) vì schema `admin_sessions` trong SRS §10 đã tự thiết kế riêng (token_hash/expires_at/revoked_at) — viết guard thủ công đơn giản hơn, tránh 2 tầng session chồng nhau |
| FE framework | Next.js 14 App Router | Giữ nguyên; 1 app, 2 route group (storefront + admin) |
| FE UI kit | **Tailwind CSS + Ant Design (antd v5)** | Theo yêu cầu. antd rất hợp cho **Admin Portal** (Table/Form/Upload/DataEntry có sẵn, khớp SRS §7 UI Inventory phần Admin). Với **Storefront**, antd mang look "enterprise admin" mặc định — cần custom theme token + Tailwind để ra chất "food storefront" thay vì trông như dashboard. Cả hai cùng tồn tại được nhưng **phải tắt Tailwind Preflight** để tránh đè CSS reset của antd (chi tiết ở `02-FE-FOUNDATION.md` §2) |
| FE state | Zustand (guest cart) + TanStack Query (server state) | Giữ nguyên — độc lập với UI kit/HTTP client |
| FE HTTP client | **Axios** (thay fetch thuần) | interceptor tập trung xử lý `withCredentials` (gửi session cookie) và map lỗi BE → `ApiError` |
| FE validation | Zod (dùng chung `packages/shared-types` với BE) | — |
| Object storage | S3-compatible (MinIO tự host trên VPS) | Giữ nguyên |
| Monorepo | pnpm workspaces | Giữ nguyên |
| Containerization | Docker multi-stage + Docker Compose | Giữ nguyên, Dockerfile BE cập nhật cho `nest build` |
| Reverse proxy / TLS | Nginx + Certbot | Giữ nguyên |
| CI/CD | GitHub Actions → GHCR → SSH deploy | Giữ nguyên; BE test runner đổi sang Jest (mặc định Nest CLI) thay vì Vitest |

## 3. Cấu trúc monorepo

```
eat-clean/
├── apps/
│   ├── api/                        # NestJS — modular monolith BE
│   │   ├── src/
│   │   │   ├── modules/
│   │   │   │   ├── auth/            # AuthModule, AuthController, AuthService, SessionAuthGuard
│   │   │   │   ├── catalog/
│   │   │   │   ├── order/
│   │   │   │   ├── payment/
│   │   │   │   ├── notification/
│   │   │   │   ├── config/
│   │   │   │   └── media/
│   │   │   ├── common/
│   │   │   │   ├── errors.ts        # AppError + Errors registry
│   │   │   │   ├── filters/         # AppExceptionFilter
│   │   │   │   ├── pipes/           # ZodValidationPipe
│   │   │   │   ├── guards/          # SessionAuthGuard
│   │   │   │   └── decorators/      # @CurrentAdmin()
│   │   │   ├── prisma/              # PrismaModule, PrismaService
│   │   │   ├── app.module.ts
│   │   │   └── main.ts
│   │   ├── prisma/
│   │   │   ├── schema.prisma
│   │   │   └── migrations/
│   │   ├── test/
│   │   ├── Dockerfile
│   │   └── package.json
│   └── web/                        # Next.js App Router — storefront + admin
│       ├── app/
│       │   ├── (storefront)/
│       │   ├── (admin)/
│       │   ├── AntdRegistry.tsx     # SSR style registry cho antd
│       │   └── layout.tsx
│       ├── components/
│       │   ├── storefront/          # dùng antd component + Tailwind layout
│       │   └── admin/               # antd Table/Form/Upload là chính
│       ├── lib/
│       │   ├── api/                 # axios client + module theo domain
│       │   ├── antd-theme.ts
│       │   └── errors.ts
│       ├── store/
│       │   └── cart.store.ts        # Zustand
│       ├── middleware.ts
│       ├── tailwind.config.js       # preflight: false
│       ├── Dockerfile
│       └── package.json
├── packages/
│   └── shared-types/                # Zod schema + type dùng chung FE/BE
├── infra/
│   ├── docker/docker-compose.prod.yml
│   ├── nginx/nginx.conf
│   └── scripts/{deploy.sh,backup-db.sh}
├── docs/                            # 4 file foundation này
├── .github/workflows/{ci.yml,deploy.yml}
├── pnpm-workspace.yaml
└── package.json
```

## 4. Việc cần làm trước — không block code, nhưng phải track

Không đổi so với v1.0 (thuộc business/NFR, không phụ thuộc framework):

| ID | Vấn đề | Default đang áp dụng trong foundation |
|---|---|---|
| OPEN-01 | SKU nào áp giá 75.000đ/500g | Không hardcode — giá luôn nhập qua Admin UI (FR16) |
| OPEN-02 | Phí giao ngoài 5km: thu trước/bổ sung/COD | Không cộng vào `orders.subtotal`; Admin xử lý ngoài luồng |
| OPEN-03 | Hủy đơn được phép từ trạng thái nào | Cho phép hủy từ NEW/CONFIRMED/PREPARING/DELIVERING (draft) |
| OPEN-04 | Giới hạn dung lượng/định dạng ảnh | Default kỹ thuật: ≤5MB/ảnh, chỉ JPEG/PNG/WebP |
| OPEN-05 | NFR: performance/availability/backup/browser target | Default: backup DB hằng ngày, chưa có SLA/p95 chính thức |

## 5. Đọc tiếp

1. `01-BE-FOUNDATION.md` — bắt đầu code backend (NestJS)
2. `02-FE-FOUNDATION.md` — bắt đầu code frontend (Next.js + antd)
3. `03-DEVOPS-DEPLOY-VPS.md` — dựng VPS + pipeline deploy
