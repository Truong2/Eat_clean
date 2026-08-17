#!/usr/bin/env bash
set -euo pipefail
BACKUP_DIR="/opt/eat-clean/backups"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
mkdir -p "$BACKUP_DIR"

docker compose -f /opt/eat-clean/docker-compose.prod.yml exec -T postgres \
  pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB" | gzip > "$BACKUP_DIR/eatclean_${TIMESTAMP}.sql.gz"

# Giữ 14 ngày gần nhất
find "$BACKUP_DIR" -name "*.sql.gz" -mtime +14 -delete
