#!/usr/bin/env bash
# Loads old news stories and events, or a video list, into the CMS as drafts (docs/migration.md, "Importing news
# and events").
#   deploy/scripts/import-content.sh <import file> [--dry-run]
# The import file is made by tools/make-cms-import.py and must stay out of the repository.
# Asks for the API key of a CMS user with the role "author"; the key is not stored or printed.
set -euo pipefail
file=${1:?"Usage: import-content.sh <import file> [--dry-run]"}
[ -f "$file" ] || { echo "No such file: $file" >&2; exit 1; }
file=$(cd "$(dirname "$file")" && pwd)/$(basename "$file")
cd "$(dirname "$0")/.."
compose() { docker compose --env-file "${ENV_FILE:-.env}" -f compose.yml "$@"; }

if [ -z "${CMS_IMPORT_KEY:-}" ]; then
  read -r -s -p "API key of the import account: " CMS_IMPORT_KEY
  echo
fi
export CMS_IMPORT_KEY

# The CMS container has no route in from outside, so the loader runs inside it. /tmp there is memory only.
compose exec -T cms sh -c 'cat > /tmp/cms-import.json' <"$file"
trap 'compose exec -T cms rm -f /tmp/cms-import.json' EXIT
compose exec -T -e CMS_IMPORT_KEY cms node --input-type=module -e "$(cat ../tools/cms-import.mjs)" -- \
  http://127.0.0.1:3100 /tmp/cms-import.json "${2:-}"
