# DevOps Foundation — Build & Deploy lên VPS

Mục tiêu: build Docker image cho `apps/api` (NestJS) + `apps/web` (Next.js), deploy lên 1 VPS (Ubuntu 22.04) qua Nginx reverse proxy + TLS, pipeline CI/CD tự động qua GitHub Actions.

## 1. Kiến trúc deploy

```
Internet
   │  :443/:80
   ▼
┌────────────────────────────────────────────┐
│ Nginx (host, systemd)                       │
│  - eatclean.example.com     → web:3000      │
│  - api.eatclean.example.com → api:4000      │
│  - media.eatclean.example.com → minio:9000  │
└────────────────────────────────────────────┘
        │              │              │
   ┌────▼───┐     ┌────▼───┐     ┌────▼────┐
   │  web   │     │  api   │     │  minio  │
   │(Next)  │     │(NestJS)│     │(object  │
   └────────┘     └────┬───┘     │ storage)│
                        │         └─────────┘
                   ┌────▼─────┐
                   │ postgres │
                   └──────────┘
```

Tất cả service (trừ Nginx + Certbot chạy trên host) nằm trong `docker-compose.prod.yml`, cùng 1 Docker network nội bộ; chỉ Nginx expose ra ngoài.

## 2. Dockerfile — API NestJS (`apps/api/Dockerfile`)

```dockerfile
# ---- deps ----
FROM node:20-alpine AS deps
WORKDIR /app
RUN corepack enable
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml ./
COPY apps/api/package.json apps/api/package.json
COPY packages/shared-types/package.json packages/shared-types/package.json
RUN pnpm install --frozen-lockfile --filter api...

# ---- build ----
FROM node:20-alpine AS build
WORKDIR /app
RUN corepack enable
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN pnpm --filter shared-types build
RUN pnpm --filter api prisma:generate
RUN pnpm --filter api build
# `nest build` → xuất ra apps/api/dist/main.js

# ---- production ----
FROM node:20-alpine AS production
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup -S app && adduser -S app -G app
RUN corepack enable
COPY --from=build /app/apps/api/dist ./dist
COPY --from=build /app/apps/api/prisma ./prisma
COPY --from=build /app/apps/api/package.json ./package.json
COPY --from=build /app/node_modules ./node_modules
USER app
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s \
  CMD wget -qO- http://localhost:4000/api/v1/health || exit 1
CMD ["node", "dist/main.js"]
```

⚠️ `HealthController` (`GET /health`, không auth, không đụng DB nặng — chỉ trả `{ status: "ok" }`) đăng ký trong `AppModule`; vì `main.ts` đặt `app.setGlobalPrefix("api/v1")` nên path thật là `/api/v1/health` — healthcheck ở Dockerfile và uptime checker ngoài (mục 11) phải trỏ đúng path này.

## 3. Dockerfile — Web Next.js (`apps/web/Dockerfile`)

Dùng Next.js `output: "standalone"` (`next.config.js`) để image nhỏ gọn.

```dockerfile
# ---- deps ----
FROM node:20-alpine AS deps
WORKDIR /app
RUN corepack enable
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml ./
COPY apps/web/package.json apps/web/package.json
COPY packages/shared-types/package.json packages/shared-types/package.json
RUN pnpm install --frozen-lockfile --filter web...

# ---- build ----
FROM node:20-alpine AS build
WORKDIR /app
RUN corepack enable
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ARG NEXT_PUBLIC_API_BASE_URL
ENV NEXT_PUBLIC_API_BASE_URL=$NEXT_PUBLIC_API_BASE_URL
RUN pnpm --filter shared-types build
RUN pnpm --filter web build

# ---- production ----
FROM node:20-alpine AS production
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup -S app && adduser -S app -G app
COPY --from=build /app/apps/web/.next/standalone ./
COPY --from=build /app/apps/web/.next/static ./.next/static
COPY --from=build /app/apps/web/public ./public
USER app
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s \
  CMD wget -qO- http://localhost:3000/ || exit 1
CMD ["node", "server.js"]
```

`NEXT_PUBLIC_*` bị bake vào bundle lúc build → phải truyền qua `--build-arg` trong CI, không set runtime-only.

## 4. Docker Compose production (`infra/docker/docker-compose.prod.yml`)

```yaml
name: eat-clean
services:
  postgres:
    image: postgres:16-alpine
    restart: unless-stopped
    environment:
      POSTGRES_USER: ${POSTGRES_USER}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
      POSTGRES_DB: ${POSTGRES_DB}
    volumes:
      - pgdata:/var/lib/postgresql/data
    networks: [internal]
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${POSTGRES_USER}"]
      interval: 10s
      timeout: 5s
      retries: 5

  minio:
    image: minio/minio:latest
    restart: unless-stopped
    command: server /data --console-address ":9001"
    environment:
      MINIO_ROOT_USER: ${S3_ACCESS_KEY_ID}
      MINIO_ROOT_PASSWORD: ${S3_SECRET_ACCESS_KEY}
    volumes:
      - miniodata:/data
    networks: [internal]
    ports:
      - "127.0.0.1:9001:9001"   # console — chỉ bind localhost, KHÔNG expose public

  api:
    image: ghcr.io/${GHCR_NAMESPACE}/eat-clean-api:${IMAGE_TAG}
    restart: unless-stopped
    env_file: .env.production
    depends_on:
      postgres: { condition: service_healthy }
    networks: [internal]
    ports:
      - "127.0.0.1:4000:4000"   # chỉ Nginx trên host mới reach được

  web:
    image: ghcr.io/${GHCR_NAMESPACE}/eat-clean-web:${IMAGE_TAG}
    restart: unless-stopped
    env_file: .env.production
    depends_on: [api]
    networks: [internal]
    ports:
      - "127.0.0.1:3000:3000"

networks:
  internal:
    driver: bridge

volumes:
  pgdata:
  miniodata:
```

Nguyên tắc: **không publish port DB/MinIO console ra ngoài** — chỉ Nginx (chạy trên host, không trong network `internal`) forward vào `127.0.0.1:3000`/`127.0.0.1:4000`.

## 5. Nginx (`infra/nginx/nginx.conf`, cài trên host VPS)

```nginx
# /etc/nginx/sites-available/eatclean.conf

map $http_upgrade $connection_upgrade {
    default upgrade;
    ''      close;
}

server {
    listen 80;
    server_name eatclean.example.com api.eatclean.example.com media.eatclean.example.com;
    location /.well-known/acme-challenge/ { root /var/www/certbot; }
    location / { return 301 https://$host$request_uri; }
}

server {
    listen 443 ssl http2;
    server_name eatclean.example.com;

    ssl_certificate     /etc/letsencrypt/live/eatclean.example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/eatclean.example.com/privkey.pem;

    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;

    gzip on;
    gzip_types text/css application/javascript application/json image/svg+xml;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection $connection_upgrade;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}

server {
    listen 443 ssl http2;
    server_name api.eatclean.example.com;

    ssl_certificate     /etc/letsencrypt/live/api.eatclean.example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/api.eatclean.example.com/privkey.pem;

    client_max_body_size 8m; # cho phép upload ảnh sản phẩm/QR (OPEN-04 default ≤5MB)

    location / {
        proxy_pass http://127.0.0.1:4000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cookie_path / "/; secure; HttpOnly; SameSite=Lax";
    }
}

server {
    listen 443 ssl http2;
    server_name media.eatclean.example.com;

    ssl_certificate     /etc/letsencrypt/live/media.eatclean.example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/media.eatclean.example.com/privkey.pem;

    location / {
        proxy_pass http://127.0.0.1:9000; # MinIO API port, expose thêm trong compose nếu dùng subdomain riêng cho media
        proxy_set_header Host $host;
    }
}
```

CORS: NestJS (`app.enableCors({ origin: process.env.WEB_ORIGIN, credentials: true })` trong `main.ts`) chỉ allow origin `https://eatclean.example.com` — không dùng `*` vì Admin auth dựa vào cookie.

## 6. Chuẩn bị VPS lần đầu (Ubuntu 22.04)

```bash
# 1. Tạo user riêng, không dùng root cho vận hành hằng ngày
adduser deploy
usermod -aG sudo deploy
rsync --archive --chown=deploy:deploy ~/.ssh /home/deploy

# 2. Firewall — chỉ mở SSH, HTTP, HTTPS
sudo apt update && sudo apt install -y ufw fail2ban unattended-upgrades
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable

# 3. Swap (VPS RAM thấp, tránh OOM khi build)
sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile
sudo mkswap /swapfile && sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab

# 4. Docker + Compose plugin
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker deploy
sudo apt install -y docker-compose-plugin

# 5. Nginx + Certbot
sudo apt install -y nginx certbot python3-certbot-nginx
sudo certbot --nginx -d eatclean.example.com -d api.eatclean.example.com -d media.eatclean.example.com

# 6. Thư mục deploy
sudo mkdir -p /opt/eat-clean && sudo chown deploy:deploy /opt/eat-clean
```

`/opt/eat-clean/` trên VPS chứa: `docker-compose.prod.yml`, `.env.production` (không commit, tạo thủ công 1 lần qua SSH), thư mục `backups/`.

## 7. GitHub Actions — CI (`.github/workflows/ci.yml`)

```yaml
name: CI
on:
  pull_request:
  push:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:16-alpine
        env:
          POSTGRES_USER: test
          POSTGRES_PASSWORD: test
          POSTGRES_DB: eatclean_test
        ports: ["5432:5432"]
        options: >-
          --health-cmd "pg_isready -U test" --health-interval 10s --health-timeout 5s --health-retries 5
    env:
      DATABASE_URL: postgresql://test:test@localhost:5432/eatclean_test
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
        with: { version: 9 }
      - uses: actions/setup-node@v4
        with: { node-version: 20, cache: "pnpm" }
      - run: pnpm install --frozen-lockfile
      - run: pnpm --filter shared-types build
      - run: pnpm --filter api prisma:generate
      - run: pnpm --filter api prisma migrate deploy
      - run: pnpm -r typecheck
      - run: pnpm -r lint
      - run: pnpm --filter api test          # Jest (NestJS mặc định)
      - run: pnpm --filter api test:e2e       # Jest + supertest
      - run: pnpm --filter web test           # Vitest
```

## 8. GitHub Actions — Build & Deploy (`.github/workflows/deploy.yml`)

```yaml
name: Deploy
on:
  push:
    branches: [main]

permissions:
  contents: read
  packages: write

jobs:
  build-and-push:
    runs-on: ubuntu-latest
    outputs:
      tag: ${{ steps.meta.outputs.tag }}
    steps:
      - uses: actions/checkout@v4
      - id: meta
        run: echo "tag=$(echo ${GITHUB_SHA} | cut -c1-8)" >> "$GITHUB_OUTPUT"
      - uses: docker/setup-buildx-action@v3
      - uses: docker/login-action@v3
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}

      - name: Build & push API image
        uses: docker/build-push-action@v6
        with:
          context: .
          file: apps/api/Dockerfile
          push: true
          tags: ghcr.io/${{ github.repository_owner }}/eat-clean-api:${{ steps.meta.outputs.tag }}
          cache-from: type=gha
          cache-to: type=gha,mode=max

      - name: Build & push Web image
        uses: docker/build-push-action@v6
        with:
          context: .
          file: apps/web/Dockerfile
          push: true
          build-args: |
            NEXT_PUBLIC_API_BASE_URL=${{ vars.NEXT_PUBLIC_API_BASE_URL }}
          tags: ghcr.io/${{ github.repository_owner }}/eat-clean-web:${{ steps.meta.outputs.tag }}
          cache-from: type=gha
          cache-to: type=gha,mode=max

  deploy:
    needs: build-and-push
    runs-on: ubuntu-latest
    steps:
      - name: SSH deploy to VPS
        uses: appleboy/ssh-action@v1
        with:
          host: ${{ secrets.VPS_HOST }}
          username: ${{ secrets.VPS_USER }}
          key: ${{ secrets.VPS_SSH_KEY }}
          script: |
            set -e
            cd /opt/eat-clean
            export IMAGE_TAG=${{ needs.build-and-push.outputs.tag }}
            export GHCR_NAMESPACE=${{ github.repository_owner }}
            echo "${{ secrets.GHCR_TOKEN }}" | docker login ghcr.io -u ${{ github.actor }} --password-stdin
            docker compose -f docker-compose.prod.yml pull
            docker compose -f docker-compose.prod.yml run --rm api node_modules/.bin/prisma migrate deploy
            docker compose -f docker-compose.prod.yml up -d --remove-orphans
            docker image prune -f
```

### GitHub Secrets cần tạo

| Secret | Mô tả |
|---|---|
| `VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY` | Thông tin SSH vào VPS (dùng deploy key riêng, không dùng key cá nhân) |
| `GHCR_TOKEN` | PAT hoặc `GITHUB_TOKEN` scope `packages:read` để VPS pull image private |
| Repository variable `NEXT_PUBLIC_API_BASE_URL` | Baked vào FE build lúc CI |

`.env.production` trên VPS **không** đi qua GitHub Actions — set thủ công 1 lần qua SSH, chứa `DATABASE_URL`, `SESSION_SECRET`, `S3_*`, v.v. như liệt kê ở `01-BE-FOUNDATION.md` §11.

## 9. Zero-downtime & rollback

- Image tag theo Git SHA (không dùng `latest`) → mỗi lần deploy pull đúng bản mới, VPS vẫn giữ image cũ trong local cache.
- Rollback nhanh: SSH vào VPS, `export IMAGE_TAG=<sha_cu> && docker compose -f docker-compose.prod.yml up -d` (image cũ vẫn còn cache, không cần build lại).
- `docker compose up -d` chỉ recreate container có image thay đổi — Postgres/MinIO không bị restart nếu image không đổi.
- Scope MVP nhỏ (1 VPS, không multi-instance) → downtime lúc restart `api`/`web` chỉ vài giây, chấp nhận được. Cần zero-downtime thật thì nâng cấp sau bằng blue-green (2 container + Nginx switch upstream) khi traffic tăng.

## 10. Database backup

`infra/scripts/backup-db.sh`, chạy qua `cron` trên VPS (không phải trong container, để không mất khi container bị recreate):

```bash
#!/usr/bin/env bash
set -euo pipefail
BACKUP_DIR="/opt/eat-clean/backups"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
mkdir -p "$BACKUP_DIR"

docker compose -f /opt/eat-clean/docker-compose.prod.yml exec -T postgres \
  pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB" | gzip > "$BACKUP_DIR/eatclean_${TIMESTAMP}.sql.gz"

# Giữ 14 ngày gần nhất, xóa bản cũ hơn
find "$BACKUP_DIR" -name "*.sql.gz" -mtime +14 -delete
```

```cron
# crontab -e (user deploy)
0 2 * * * /opt/eat-clean/infra/scripts/backup-db.sh >> /opt/eat-clean/backups/backup.log 2>&1
```

Khuyến nghị bổ sung khi có budget: rsync/rclone backup file `.sql.gz` này sang object storage ngoài VPS (S3/R2 khác region) để không mất dữ liệu nếu VPS chết hẳn — SRS OPEN-05 chưa chốt retention/SLA nên đây là default kỹ thuật, cần BA xác nhận.

## 11. Monitoring & logging (mức tối thiểu cho MVP)

- `docker compose logs -f api web` để xem log trực tiếp; cấu hình `logging.driver: json-file` với `max-size`/`max-file` trong compose để log không phình ổ đĩa.
- Healthcheck endpoint `GET /api/v1/health` (đã khai trong `HealthController`, Dockerfile mục 2) — dùng ngay với uptime checker ngoài (UptimeRobot, Better Uptime — free tier) ping mỗi 5 phút, alert Telegram/email khi down.
- Không log password/token plaintext (SRS §12 REL) — dùng `Logger` mặc định của Nest (nâng cấp `nest-winston`/pino khi cần structured log) để audit các action quan trọng: login, product update, QR update, payment confirm, order status update.
- Khi traffic lớn hơn, nâng cấp lên Prometheus + Grafana hoặc Better Stack — chưa cần cho MVP scope 19 FR.

## 12. Security checklist trước khi go-live

- [ ] HTTPS bắt buộc toàn bộ traffic (Nginx redirect 80→443) — SRS §12 SEC
- [ ] Session cookie: `HttpOnly`, `Secure`, `SameSite=Lax`, không lưu gì nhạy cảm ở localStorage
- [ ] CSRF token active trên mọi Admin mutation endpoint
- [ ] `@nestjs/throttler` bật cho `/admin/auth/login` (chống brute-force) và `/public/orders` (chống spam tạo đơn)
- [ ] Postgres/MinIO console **không** expose port ra internet — chỉ bind `127.0.0.1`
- [ ] `.env.production` không commit vào git, quyền file `600`, chỉ user `deploy` đọc được
- [ ] Backup DB chạy hằng ngày + đã test thử **restore** ít nhất 1 lần
- [ ] `ufw` chỉ mở 22/80/443; `fail2ban` bật cho SSH
- [ ] Docker container chạy user non-root (đã set `USER app` trong Dockerfile)
- [ ] Image tag theo git SHA, có quy trình rollback đã test thử
