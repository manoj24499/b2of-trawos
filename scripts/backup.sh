#!/usr/bin/env bash
# Nightly database backup. Cron example:  0 2 * * * /srv/little-scholars/scripts/backup.sh
# Needs pg_dump and DATABASE_URL in the environment. Keeps 14 days. Copy the folder off the server too.
set -euo pipefail
dir="${BACKUP_DIR:-/var/backups/little-scholars}"
mkdir -p "$dir"
umask 077
pg_dump --format=custom --no-owner "$DATABASE_URL" > "$dir/ls-$(date +%F).dump"
find "$dir" -name 'ls-*.dump' -mtime +14 -delete
