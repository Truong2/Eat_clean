# Eat Clean — Monorepo Source Base

Source scaffold cho dự án Eat Clean (SRS-Eat-Clean-v1.0), dựng theo pnpm workspaces:

```
apps/api           NestJS + Prisma + PostgreSQL (modular monolith)
apps/web           Next.js 14 App Router + antd + Tailwind + Zustand + TanStack Query + Axios
packages/shared-types  Zod schema dùng chung FE/BE
infra/              Docker Compose, Nginx, script deploy/backup
.github/workflows/  CI (test) + Deploy (build image, SSH lên VPS)
docs/               4 tài liệu foundation gốc (kiến trúc, quyết định stack, checklist)
```

Đọc `docs/00-README-FOUNDATION.md` trước để hiểu toàn bộ quyết định kiến trúc; `docs/01-BE-FOUNDATION.md`,
`docs/02-FE-FOUNDATION.md`, `docs/03-DEVOPS-DEPLOY-VPS.md` đi sâu từng phần, `docs/04-DESIGN-SYSTEM.md` mô tả
design token/component library và các đơn giản hóa có chủ đích khi lắp UI thật vào API thật.

## Quick start (local dev)

```bash
# 1. Cài dependency toàn bộ workspace
pnpm install

# 2. Chạy Postgres + MinIO cho local dev
docker compose -f infra/docker/docker-compose.dev.yml up -d

# 3. Copy env mẫu và chỉnh nếu cần
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local

# 4. Build package dùng chung + migrate + seed dữ liệu (tạo admin mặc định)
pnpm --filter shared-types build
pnpm --filter api prisma:generate
pnpm --filter api prisma:migrate:dev
pnpm --filter api prisma:seed

# 5. Chạy song song 2 terminal
pnpm dev:api   # http://localhost:4000/api/v1
pnpm dev:web   # http://localhost:3000
```

Đăng nhập Admin mặc định sau khi seed: `admin` / giá trị `SEED_ADMIN_PASSWORD` trong `apps/api/.env`
(mặc định `ChangeMe123!` — **đổi ngay** trước khi dùng thật).

## Build & test toàn repo

```bash
pnpm -r typecheck
pnpm -r lint
pnpm -r test
pnpm build   # build tất cả app + package
```

## Deploy production lên VPS

Xem chi tiết đầy đủ ở `docs/03-DEVOPS-DEPLOY-VPS.md` — tóm tắt luồng:

1. Chuẩn bị VPS (Docker, Nginx, Certbot, firewall) — mục 6 trong doc.
2. Push code lên `main` → GitHub Actions (`ci.yml` rồi `deploy.yml`) tự build image, push GHCR, SSH vào VPS chạy
   `infra/scripts/deploy.sh` (pull image mới, `prisma migrate deploy`, `docker compose up -d`).
3. `.env.production` trên VPS tạo thủ công 1 lần tại `/opt/eat-clean/.env.production` — **không commit vào git**.

## Việc còn dang dở / cần BA xác nhận

Xem mục 4 trong `docs/00-README-FOUNDATION.md` (OPEN-01 → OPEN-05): giá SKU cụ thể, chính sách phí ship ngoài
5km, luồng hủy đơn, giới hạn upload ảnh, và các chỉ tiêu NFR (performance/backup/SLA) chưa được khách hàng chốt —
foundation đang dùng default kỹ thuật tạm để code chạy được.

## Ghi chú kỹ thuật quan trọng

- **Auth Admin**: session token tự quản lý qua bảng `admin_sessions` + cookie HttpOnly/Secure — không JWT, không
  lưu gì nhạy cảm ở localStorage (SRS §12 SEC).
- **Order pricing**: BE luôn đọc lại giá/availability từ DB khi tạo đơn — FE chỉ gửi `sellOptionId + quantity`,
  không bao giờ tin số liệu từ client (`apps/api/src/modules/order/order.service.ts`).
- **UI/Design system**: toàn bộ UI hiện dựng từ design token + component Tailwind tự viết (`apps/web/components/ui`),
  khớp bộ UI design gốc. antd chỉ còn giữ `message`/`Modal`. Preflight Tailwind **đang bật** (đổi so với quyết định
  tắt trước đó khi còn định dùng antd làm UI chính) — chi tiết đầy đủ ở `docs/04-DESIGN-SYSTEM.md`.
- `apps/web` đã chạy thật `pnpm install` + `tsc --noEmit` + `next lint` + `next build` — sạch, không lỗi.
  `apps/api` không generate được Prisma Client trong môi trường build tài liệu này (mạng ra ngoài bị chặn tới
  `binaries.prisma.sh`) — chạy `pnpm --filter api prisma:generate` ngay khi mở project ở máy có mạng đầy đủ.
