#!/usr/bin/env bash
# Release on the server (first time and every update):  cd /srv/little-scholars && bash deploy/deploy.sh
set -euo pipefail
cd "$(dirname "$0")/.."
[ -f .env ] || { echo ".env missing: copy deploy/env.production.example"; exit 1; }

git pull --ff-only
npm ci
npx prisma migrate deploy          # applies only new migrations; never resets data
npm run build

# Take a safety copy before switching, if the backup tool is configured
if command -v pg_dump >/dev/null; then set -a; . ./.env; set +a; bash scripts/backup.sh || echo "backup skipped"; fi

pm2 startOrReload deploy/ecosystem.config.cjs --update-env
pm2 save
sleep 3
curl -fsS http://127.0.0.1:3200/api/health && echo " <- healthy"
