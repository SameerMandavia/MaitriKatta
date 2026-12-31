#!/usr/bin/env bash
# Puts a copy from /backups back: restore.sh 2027-01-31
# Everything that happened after that copy is lost, so what is there now is saved first.
set -euo pipefail

BACKUPS=${BACKUPS:-/backups}
UPLOADS=${UPLOADS:-/uploads}
file="$BACKUPS/${1:?Which day? For example: 2027-01-31}.sql.gz"

if [ ! -f "$file" ]; then
  echo "There is no $file. There are:" >&2
  ls -1 "$BACKUPS" >&2
  exit 1
fi
gzip -t "$file"

umask 077
login() { printf '[client]\nhost="%s"\nport=%s\nuser="%s"\npassword="%s"\n' "$DB_HOST" "${DB_PORT:-3306}" "$DB_USERNAME" "$DB_PASSWORD"; }

saved="$BACKUPS/before-restore-$(date -u +%Y%m%dT%H%M%S).sql.gz"
if ! mysqldump --defaults-extra-file=<(login) --single-transaction --no-tablespaces --set-gtid-purged=OFF --hex-blob "$DB_NAME" | gzip > "$saved"; then
  rm -f "$saved"
  if [ "${2:-}" != "--without-saving" ]; then
    echo "What is there now could not be saved, so nothing was changed. To go on anyway, add: --without-saving" >&2
    exit 1
  fi
fi

# A new database, as tables that are younger than the copy would be in the way of the next start
mysql --defaults-extra-file=<(login) -e "DROP DATABASE IF EXISTS \`$DB_NAME\`; CREATE DATABASE \`$DB_NAME\` CHARACTER SET utf8mb4"
gzip -dc "$file" | mysql --defaults-extra-file=<(login) "$DB_NAME"
if [ -d "$BACKUPS/uploads" ]; then
  cp -Ru "$BACKUPS/uploads/." "$UPLOADS/"
  chown -R --reference="$UPLOADS" "$UPLOADS" # to the API again, not to whoever runs this
fi
echo "Restored $file."
if [ -f "$saved" ]; then echo "What was there before is in $saved"; fi
