#!/usr/bin/env bash
# Is the website healthy? Prints one line per check and ends with exit code 1 if anything is wrong.
# Meant to be run every few minutes on the server, by cron or by IT's monitoring agent (docs/monitoring.md).
#   deploy/scripts/check.sh            every check, one line each
#   deploy/scripts/check.sh --quiet    only the problems (cron then sends mail only when something is wrong)
# Settings, in deploy/.env or the environment (all optional):
#   MONITOR_SITE_URL            address to test instead of SITE_URL
#   MONITOR_CERT_MIN_DAYS       warn when the certificate has fewer days left (default 14)
#   MONITOR_BACKUP_DIR          folder that backup.sh writes to; without it backups are not checked
#   MONITOR_BACKUP_MAX_HOURS    the newest backup may be this old (default 26)
#   MONITOR_DISK_MIN_FREE       percent of disk that must be free (default 15)
#   MONITOR_SIGNIN_FAILURES     failed sign-ins in the last hour that count as a problem (default 20)
# It prints no secrets and no personal data.
set -uo pipefail
cd "$(dirname "$0")/.."
ENV_FILE=${ENV_FILE:-.env}
QUIET=0
[ "${1:-}" = "--quiet" ] && QUIET=1

compose() { docker compose --env-file "$ENV_FILE" -f compose.yml "$@"; }
# A value from the environment, else from the settings file, else the default. The file is read, never executed.
setting() {
  local name=$1 fallback=${2:-} value
  if [ -n "${!name:-}" ]; then echo "${!name}"; return; fi
  value=$(grep -E "^$name=" "$ENV_FILE" 2>/dev/null | tail -1 | cut -d= -f2-)
  echo "${value:-$fallback}"
}

problems=0
ok() { [ $QUIET = 1 ] || echo "ok: $*"; }
problem() { echo "PROBLEM: $*"; problems=$((problems + 1)); }
status() { curl -s -o /dev/null -w '%{http_code}' --max-time 15 "$@" 2>/dev/null || true; }

# 1. Every part is running.
states=$(compose ps --all --format '{{.Service}} {{.State}} {{.Health}}' 2>/dev/null)
for service in web forms db cms builder analytics gate auth; do
  line=$(echo "$states" | grep -E "^$service " | head -1)
  set -- $line
  if [ "${2:-}" != running ]; then problem "$service is not running (${2:-missing})"
  elif [ "${3:-}" = unhealthy ]; then problem "$service is running but does not answer its health check"
  else ok "$service is running${3:+ ($3)}"; fi
done

# 2. The public site answers, and the forms service answers through it.
site=$(setting MONITOR_SITE_URL "$(setting SITE_URL)")
site=${site%/}
code=$(status "$site/")
if [ "$code" = 200 ]; then ok "home page answers"; else problem "home page answered ${code:-nothing} at $site/"; fi
code=$(status "$site/api/forms/challenge")
if [ "$code" = 200 ]; then ok "forms service answers"; else problem "forms service answered ${code:-nothing}"; fi

# 3. Publishing works: a release is live, it is fresh, and the last build was published.
if out=$(compose exec -T builder node dist/cli.js status 2>/dev/null); then
  [ $QUIET = 1 ] || echo "$out"
else
  problems=$((problems + 1))
  echo "${out:-PROBLEM: the builder could not be asked}" | grep -v '^ok:'
fi

# 4. The certificate is not about to run out.
case "$site" in
https://*)
  host=${site#https://}; host=${host%%/*}; name=${host%%:*}
  port=443; case "$host" in *:*) port=${host##*:} ;; esac
  days=$(setting MONITOR_CERT_MIN_DAYS 14)
  cert=$(echo | openssl s_client -connect "$name:$port" -servername "$name" 2>/dev/null)
  if ! echo "$cert" | openssl x509 -noout >/dev/null 2>&1; then problem "could not read the certificate of $name"
  elif echo "$cert" | openssl x509 -noout -checkend $((days * 86400)) >/dev/null; then ok "certificate of $name is valid for more than $days days"
  else problem "the certificate of $name runs out within $days days"; fi
  ;;
*) ok "certificate not checked ($site is not https)" ;;
esac

# 5. There is a recent backup.
backups=$(setting MONITOR_BACKUP_DIR)
if [ -n "$backups" ]; then
  hours=$(setting MONITOR_BACKUP_MAX_HOURS 26)
  newest=$(find "$backups" -maxdepth 1 -type d -name 'weblka-*' -mmin "-$((hours * 60))" 2>/dev/null | sort | tail -1)
  if [ -z "$newest" ]; then problem "no backup in the last $hours hours in $backups"
  elif [ ! -s "$newest/SHA256SUMS" ]; then problem "the newest backup is incomplete: $newest"
  else ok "newest backup: $(basename "$newest")"; fi
else
  ok "backups not checked (MONITOR_BACKUP_DIR is not set)"
fi

# 6. The disks are not filling up.
min=$(setting MONITOR_DISK_MIN_FREE 15)
for dir in "$(docker info --format '{{.DockerRootDir}}' 2>/dev/null)" "$backups"; do
  [ -n "$dir" ] && [ -d "$dir" ] || continue
  used=$(df -P "$dir" | awk 'NR==2 { sub("%", "", $5); print $5 }')
  if [ $((100 - used)) -lt "$min" ]; then problem "only $((100 - used))% of the disk is free at $dir"
  else ok "$((100 - used))% of the disk is free at $dir"; fi
done

# 7. Nobody is hammering the editors' sign-in.
limit=$(setting MONITOR_SIGNIN_FAILURES 20)
failures=$(compose logs --no-color --since 1h auth 2>/dev/null | grep -ci 'unsuccessful .* authentication attempt' || true)
if [ "${failures:-0}" -ge "$limit" ]; then problem "$failures failed sign-ins to the editors' entrance in the last hour"
else ok "${failures:-0} failed sign-ins in the last hour"; fi

if [ $problems -gt 0 ]; then
  echo "$problems problem(s) found."
  exit 1
fi
[ $QUIET = 1 ] || echo "All checks passed."
