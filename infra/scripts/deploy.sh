#!/usr/bin/env bash
# Chạy trên VPS (thường được gọi từ .github/workflows/deploy.yml qua SSH).
# Yêu cầu: đã cd /opt/eat-clean, đã set IMAGE_TAG + GHCR_NAMESPACE trong env trước khi gọi.
set -euo pipefail

docker compose -f docker-compose.prod.yml pull
docker compose -f docker-compose.prod.yml run --rm api node_modules/.bin/prisma migrate deploy
docker compose -f docker-compose.prod.yml up -d --remove-orphans
docker image prune -f
