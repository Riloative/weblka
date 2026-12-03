#!/usr/bin/env bash
# Makes one dated backup of everything that cannot be rebuilt from Git:
#   the database (CMS content, form submissions), CMS uploads, and the sign-in service's data.
# Usage: deploy/scripts/backup.sh /path/to/backup/folder     (run on the server, as a user who may use Docker)
# The result contains personal data. Where it is kept, for how long, and off-site copies are decided with IT (O10).
set -euo pipefail
DEST=${1:?Usage: backup.sh /path/to/backup/folder}
cd "$(dirname "$0")/.."
umask 077
STAMP=$(date -u +%Y%m%dT%H%M%SZ)
OUT="$DEST/weblka-$STAMP"
mkdir -p "$OUT"
compose() { docker compose --env-file "${ENV_FILE:-.env}" -f compose.yml "$@"; }

# Database: one consistent snapshot, taken while everything keeps running.
compose exec -T db pg_dump -U postgres --format=custom weblka >"$OUT/database.dump"

# Files, copied out of the running containers.
compose exec -T cms tar -C /data -cf - . >"$OUT/cms-uploads.tar"
compose exec -T auth tar -C /config -cf - . >"$OUT/sign-in.tar"

# Refuse to call an empty backup a success.
for f in database.dump cms-uploads.tar sign-in.tar; do
  [ -s "$OUT/$f" ] || { echo "Backup failed: $f is empty" >&2; exit 1; }
done
(cd "$OUT" && sha256sum database.dump cms-uploads.tar sign-in.tar >SHA256SUMS)
echo "Backup written to $OUT"
