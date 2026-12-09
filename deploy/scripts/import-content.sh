#!/usr/bin/env bash
# Loads old content into the CMS (docs/migration.md, "Importing"): news stories and events as drafts, a video
# list, and, with --files, the pictures and PDF documents that go with them.
#   deploy/scripts/import-content.sh <import file> [--files <crawl folder>] [--dry-run]
# The import file is made by tools/make-cms-import.py and must stay out of the repository.
# The crawl folder is the one crawl-old-site.py wrote: it holds files-done.jsonl and files/.
# Asks for the API key of a CMS user with the role "author"; the key is not stored or printed.
set -euo pipefail
usage='Usage: import-content.sh <import file> [--files <crawl folder>] [--dry-run]'
file='' files='' dry=''
while [ $# -gt 0 ]; do
  case $1 in
    --files) files=${2:?"$usage"}; shift ;;
    --dry-run) dry=--dry-run ;;
    -*) echo "$usage" >&2; exit 2 ;;
    *) file=$1 ;;
  esac
  shift
done
[ -n "$file" ] || { echo "$usage" >&2; exit 2; }
[ -f "$file" ] || { echo "No such file: $file" >&2; exit 1; }
file=$(cd "$(dirname "$file")" && pwd)/$(basename "$file")
if [ -n "$files" ]; then
  [ -f "$files/files-done.jsonl" ] || { echo "No files-done.jsonl in $files" >&2; exit 1; }
  files=$(cd "$files" && pwd)
fi
cd "$(dirname "$0")/.."
compose() { docker compose --env-file "${ENV_FILE:-.env}" -f compose.yml "$@"; }

if [ -z "${CMS_IMPORT_KEY:-}" ]; then
  read -r -s -p "API key of the import account: " CMS_IMPORT_KEY
  echo
fi
export CMS_IMPORT_KEY
loader=$(cat ../tools/cms-import.mjs)

if [ -z "$files" ]; then
  # The CMS container has no route in from outside, so the loader runs inside it. /tmp there is memory only.
  compose exec -T cms sh -c 'cat > /tmp/cms-import.json' <"$file"
  trap 'compose exec -T cms rm -f /tmp/cms-import.json' EXIT
  compose exec -T -e CMS_IMPORT_KEY cms node --input-type=module -e "$loader" -- \
    http://127.0.0.1:3100 /tmp/cms-import.json $dry
else
  # Pictures and documents are too many for memory: a second, short-lived container of the same image sees the
  # crawl folder read-only and talks to the running CMS over the CMS's own networks.
  compose run --rm --no-deps -T -e CMS_IMPORT_KEY \
    -v "$file":/import/cms-import.json:ro -v "$files":/import/crawl:ro \
    cms node --input-type=module -e "$loader" -- \
    http://cms:3100 /import/cms-import.json --files /import/crawl $dry
fi
