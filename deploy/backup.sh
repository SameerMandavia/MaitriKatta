#!/usr/bin/env bash
# Writes one copy of the database a day to /backups, and copies uploaded photos there.
#   backup.sh         runs for ever, and makes the copy of a day as soon as that day (UTC) starts
#   backup.sh now     makes a copy now, in place of the one of today
#   backup.sh check   fails when there is no recent copy
set -euo pipefail

BACKUPS=${BACKUPS:-/backups}
UPLOADS=${UPLOADS:-/uploads}
KEEP_DAYS=${KEEP_DAYS:-14}
umask 077 # the copies hold names, phone numbers and addresses

# For the page about backups in the dashboard
record() {
  mysql --defaults-extra-file=<(printf '[client]\npassword="%s"\n' "$DB_PASSWORD") \
    --host="$DB_HOST" --port="${DB_PORT:-3306}" --user="$DB_USERNAME" "$DB_NAME" -e "
      REPLACE INTO backups (day, finished_at, size_bytes) VALUES (UTC_DATE(), UTC_TIMESTAMP(6), $1);
      DELETE FROM backups WHERE day <= UTC_DATE() - INTERVAL $KEEP_DAYS DAY;"
}

make_copy() {
  local file="$BACKUPS/$(date -u +%F).sql.gz"
  mysqldump --defaults-extra-file=<(printf '[client]\npassword="%s"\n' "$DB_PASSWORD") \
    --host="$DB_HOST" --port="${DB_PORT:-3306}" --user="$DB_USERNAME" \
    --single-transaction --no-tablespaces --set-gtid-purged=OFF --hex-blob "$DB_NAME" | gzip > "$file.part"
  gzip -dc "$file.part" | tail -n 1 | grep -q 'Dump completed' # or else the copy is cut off
  mv "$file.part" "$file"
  record "$(stat -c %s "$file")" || echo "The dashboard could not be told about this copy." >&2
  # Photos never change once they are uploaded. Deleted ones stay, as older copies of the database need them.
  mkdir -p "$BACKUPS/uploads"
  cp -Ru "$UPLOADS/." "$BACKUPS/uploads/"
  ls -1 "$BACKUPS" | grep -E '^[0-9]{4}-[0-9]{2}-[0-9]{2}\.sql\.gz$' | sort -r | tail -n "+$((KEEP_DAYS + 1))" \
    | while read -r old; do rm -- "$BACKUPS/$old"; done
  echo "Saved $file"
}

case "${1:-}" in
  now) make_copy ;;
  check) [ -f "$BACKUPS/$(date -u +%F).sql.gz" ] || [ -f "$BACKUPS/$(date -u -d yesterday +%F).sql.gz" ] ;;
  *)
    trap 'exit 0' TERM INT
    while true; do
      if [ ! -f "$BACKUPS/$(date -u +%F).sql.gz" ]; then
        # A process of its own, as "set -e" does nothing inside "||"
        bash "$0" now || echo "The backup FAILED. The next try is in 10 minutes." >&2
      fi
      sleep 600 & wait $!
    done
    ;;
esac
