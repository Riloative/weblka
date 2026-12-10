#!/usr/bin/env bash
# Starts the whole stack with throwaway secrets and checks, from the outside, that it is wired as intended:
# the public site answers, the forms API works through the web server, and the CMS cannot be reached
# without signing in. Used in CI and before changing anything in deploy/. Nothing here is a real secret.
set -euo pipefail
cd "$(dirname "$0")/.."

WORK=$(mktemp -d)
ENV="$WORK/env"
export COMPOSE_PROJECT_NAME=weblka-smoke
WEB=127.0.0.1:18080
ADMIN_HOST=cms.weblka.test
ADMIN=127.0.0.1:18443
rand() { head -c 48 /dev/urandom | base64 | tr -d '+/=\n' | head -c 48; }
compose() { docker compose --env-file "$ENV" -f compose.yml "$@"; }

cat >"$ENV" <<VARS
SITE_ADDRESS=:80
SITE_URL=http://$WEB
SITE_ROBOTS=noindex, nofollow
SITE_ALIASES=http://old.weblka.test
REDIRECTS_FILE=$WORK/redirects.caddy
WEB_HTTP_BIND=$WEB
WEB_HTTPS_BIND=127.0.0.1:18444
ADMIN_HOST=$ADMIN_HOST
ADMIN_URL=https://$ADMIN_HOST:18443
ADMIN_BIND=$ADMIN
STATS_BIND=127.0.0.1:18445
ADMIN_TLS=internal
AUTH_USERS_FILE=$WORK/users.yml
AUTH_SESSION_SECRET=$(rand)
AUTH_STORAGE_KEY=$(rand)
AUTH_JWT_SECRET=$(rand)
DB_SUPERUSER_PASSWORD=$(rand)
CMS_DB_PASSWORD=$(rand)
FORMS_API_DB_PASSWORD=$(rand)
FORMS_READER_DB_PASSWORD=$(rand)
ANALYTICS_DB_PASSWORD=$(rand)
ANALYTICS_APP_SECRET=$(rand)
PAYLOAD_SECRET=$(rand)
BUILDER_HOOK_SECRET=$(rand)
CMS_API_KEY=
BUILDER_REQUIRE_CMS=0
SECURITY_CONTACT=security@example.test
FORMS_ALTCHA_HMAC_KEY=$(rand)
FORMS_REGISTRATION_PUBLIC_KEY=$(head -c 32 /dev/urandom | base64 | tr '+/' '-_' | tr -d '=\n')
FORMS_REGISTRATION_RETENTION_DAYS=1
VARS
# A test table of old addresses, in the format `pnpm redirects` writes.
cat >"$WORK/redirects.caddy" <<'TABLE'
map {path} {moved_to} {
	"/lt/senas-puslapis.html" "/stojantiesiems/"
	`~^/uploads/Seni dokumentai/2011 m/[^/]+$` "/administracine-informacija/"
	default ""
}
TABLE
chmod 644 "$WORK/redirects.caddy"
cp authelia/users.example.yml "$WORK/users.yml"
chmod 644 "$WORK/users.yml"

cleanup() {
  code=$?
  if [ $code -ne 0 ]; then compose logs --no-color --tail 40 || true; fi
  docker rm -f weblka-smoke-trim >/dev/null 2>&1 || true
  # SMOKE_KEEP=1 leaves the stack running for a closer look. Remove it with the command printed here.
  if [ "${SMOKE_KEEP:-0}" = 1 ]; then
    echo "Stack kept. Remove with: COMPOSE_PROJECT_NAME=$COMPOSE_PROJECT_NAME docker compose --env-file $ENV -f $PWD/compose.yml down --volumes"
    exit $code
  fi
  compose down --volumes --remove-orphans >/dev/null 2>&1 || true
  rm -rf "$WORK"
  exit $code
}
trap cleanup EXIT

# SMOKE_BUILD=0 uses images that are already built (weblka-forms, weblka-cms, weblka-builder).
if [ "${SMOKE_BUILD:-1}" = 1 ]; then compose build --quiet; fi
compose up --detach --quiet-pull

fail() { echo "FAIL: $*" >&2; exit 1; }
ok() { echo "ok: $*"; }
status() { curl -s --noproxy '*' -o /dev/null -w '%{http_code}' --max-time 10 "$@" || true; }
admin() { curl -sk --noproxy '*' --max-time 10 --resolve "$ADMIN_HOST:18443:127.0.0.1" "$@"; }

echo "Waiting for the first build of the site..."
for i in $(seq 1 90); do
  [ "$(status "http://$WEB/")" = 200 ] && break
  [ "$i" = 90 ] && fail "the site did not come up"
  sleep 4
done
ok "home page is served"

page=$(curl -s "http://$WEB/")
echo "$page" | grep -q '<html lang="lt"' || fail "home page is not the Lithuanian page"
[ "$(status "http://$WEB/en/")" = 200 ] || fail "English home page"
[ "$(status "http://$WEB/pagefind/pagefind.js")" = 200 ] || fail "search index"
[ "$(status "http://$WEB/no-such-page/")" = 404 ] || fail "missing page should answer 404"
curl -s "http://$WEB/no-such-page/" | grep -q '<html' || fail "missing page should show the site's error page"
[ "$(status "http://$WEB/.env")" = 404 ] || fail "hidden files must not be served"
ok "pages, search index, error page"

headers=$(curl -sI "http://$WEB/")
for h in "x-content-type-options: nosniff" "strict-transport-security:" "referrer-policy:" "permissions-policy:" \
  "content-security-policy:" "x-robots-tag: noindex"; do
  echo "$headers" | grep -qi "^$h" || fail "missing header: $h"
done
echo "$headers" | grep -qi '^server:' && fail "the Server header should be removed"
asset=$(echo "$page" | grep -o '/_astro/[^"]*\.css' | head -1)
curl -sI "http://$WEB$asset" | grep -qi 'cache-control: .*immutable' || fail "fingerprinted files should be cached for good"
echo "$headers" | grep -i '^content-security-policy:' | grep -q "default-src 'none'; script-src 'self'" || fail "full content security policy"
echo "$headers" | grep -i '^content-security-policy:' | grep -q "unsafe-inline" && fail "the policy must not allow inline code"
curl -s --noproxy '*' "http://$WEB/.well-known/security.txt" | grep -q '^Contact: mailto:security@example.test' || fail "security.txt"
curl -s --noproxy '*' -D - -o /dev/null "http://$WEB/api/forms/challenge" | grep -qi "^content-security-policy: default-src 'none'" || fail "forms API policy"
ok "security and cache headers, content security policy, security.txt"

moved=$(curl -s --noproxy '*' -o /dev/null -w '%{http_code} %{redirect_url}' "http://$WEB/lt/senas-puslapis.html?x=1")
[ "$moved" = "301 http://$WEB/stojantiesiems/" ] || fail "old address should move for good to the new page (got $moved)"
moved=$(curl -s --noproxy '*' -o /dev/null -w '%{http_code} %{redirect_url}' "http://$WEB/uploads/Seni%20dokumentai/2011%20m/ataskaita%20I.pdf")
[ "$moved" = "301 http://$WEB/administracine-informacija/" ] || fail "a file in an old document folder should move to its page (got $moved)"
[ "$(status "http://$WEB/uploads/Seni%20dokumentai/2011%20m/gilyn/a.pdf")" = 404 ] || fail "a sub-folder of an old document folder must not be redirected"
alias=$(curl -s --noproxy '*' -o /dev/null -w '%{http_code} %{redirect_url}' -H 'Host: old.weblka.test' "http://$WEB/apie/?a=1")
[ "$alias" = "301 http://$WEB/apie/?a=1" ] || fail "another name of the site should send to the main address (got $alias)"
for pair in "/2026-m/sena-naujiena/ /naujienos/2026/sena-naujiena/" "/naujienos-2024-m/kita-naujiena /naujienos/2024/kita-naujiena/" "/renginiai/senas-renginys/ /renginiai/" "/renginiai/senas-renginys /renginiai/"; do
  moved=$(curl -s --noproxy '*' -o /dev/null -w '%{http_code} %{redirect_url}' "http://$WEB${pair%% *}")
  [ "$moved" = "301 http://$WEB${pair##* }" ] || fail "old news or event address ${pair%% *} should move to ${pair##* } (got $moved)"
done
[ "$(status "http://$WEB/renginiai/")" = 200 ] || fail "the events page itself must not be redirected"
ok "redirects: old address, old document folder, old news and event addresses, other site name"

[ "$(status "http://$WEB/api/forms/health")" = 404 ] || fail "forms health check must not be public"
[ "$(status "http://$WEB/api/forms/challenge")" = 200 ] || fail "forms API through the web server"
code=$(status -X POST -H 'Content-Type: application/json' -H 'Origin: https://attacker.example' \
  -d '{}' "http://$WEB/api/forms/registration")
[ "$code" = 403 ] || fail "a post from another website should be refused (got $code)"
ok "forms API: reachable, health hidden, foreign origin refused"

for path in /admin /api/users /admin/login; do
  code=$(status -k --resolve "$ADMIN_HOST:18443:127.0.0.1" "https://$ADMIN_HOST:18443$path")
  case "$code" in 302 | 401) ;; *) fail "CMS $path answered $code without sign-in" ;; esac
done
admin -I "https://$ADMIN_HOST:18443/admin" | grep -qi "^content-security-policy: frame-ancestors 'none'" || fail "editors' entrance headers"
admin -I "https://$ADMIN_HOST:18443/admin" | grep -i '^location:' | grep -q '/authelia/' ||
  fail "the CMS should send visitors to the sign-in page"
[ "$(admin -o /dev/null -w '%{http_code}' "https://$ADMIN_HOST:18443/authelia/")" = 200 ] || fail "sign-in page"
state=$(admin "https://$ADMIN_HOST:18443/authelia/api/state")
echo "$state" | grep -q '"authentication_level":0' || fail "sign-in service state"
ok "CMS is behind the sign-in gate"

# The CMS itself is up (asked from inside its own network) and still refuses anonymous readers.
code=$(compose exec -T cms node -e "fetch('http://127.0.0.1:3100/api/news').then(r=>console.log(r.status))")
[ "$code" = 403 ] || fail "CMS should refuse anonymous API readers (got $code)"
# The public web server has no route to the CMS, the database or the builder.
for target in cms:3100 builder:8788 db:5432 auth:9091; do
  if compose exec -T web wget -q -T 3 -O /dev/null "http://$target/" 2>/dev/null; then
    fail "the public web server can reach $target"
  fi
  compose exec -T web sh -c "nslookup ${target%%:*} >/dev/null 2>&1" && fail "the public web server can see $target"
done
ok "the public web server is cut off from the CMS, builder, database and sign-in service"

# The file import's second container (import-content.sh --files) sees the mounted crawl folder and reaches the
# CMS, which refuses a key it does not know.
mkdir -p "$WORK/crawl/files"
: >"$WORK/crawl/files-done.jsonl"
echo '{"news":[]}' >"$WORK/import.json"
chmod -R a+rX "$WORK/crawl" "$WORK/import.json"
out=$(ENV_FILE=$ENV CMS_IMPORT_KEY=not-a-real-key scripts/import-content.sh "$WORK/import.json" --files "$WORK/crawl" --dry-run 2>&1 || true)
case "$out" in *"The key was not accepted"*) ;; *) fail "the file import did not reach the CMS: $out" ;; esac
out=$(ENV_FILE=$ENV CMS_IMPORT_KEY=not-a-real-key scripts/import-content.sh "$WORK/import.json" --dry-run 2>&1 || true)
case "$out" in *"The key was not accepted"*) ;; *) fail "the text import did not reach the CMS: $out" ;; esac
ok "the text and file imports reach the CMS and are refused without a valid key"

# Rebuild request: refused without the secret, accepted with it, and the new release goes live.
before=$(compose exec -T builder node dist/cli.js list | grep live)
code=$(compose exec -T cms node -e "fetch('http://builder:8788/hook',{method:'POST'}).then(r=>console.log(r.status))")
[ "$code" = 401 ] || fail "rebuild request without the secret should be refused (got $code)"
code=$(compose exec -T cms node -e \
  "fetch(process.env.CMS_BUILD_HOOK_URL,{method:'POST',headers:{Authorization:'Bearer '+process.env.CMS_BUILD_HOOK_SECRET}}).then(r=>console.log(r.status))")
[ "$code" = 202 ] || fail "rebuild request with the secret (got $code)"
for i in $(seq 1 60); do
  after=$(compose exec -T builder node dist/cli.js list | grep live)
  [ "$after" != "$before" ] && break
  [ "$i" = 60 ] && fail "the rebuild did not go live"
  sleep 4
done
[ "$(status "http://$WEB/")" = 200 ] || fail "site after rebuild"
compose exec -T builder node dist/cli.js rollback >/dev/null
[ "$(compose exec -T builder node dist/cli.js list | grep live)" = "$before" ] || fail "rollback"
[ "$(status "http://$WEB/")" = 200 ] || fail "site after rollback"
ENV_FILE="$ENV" bash scripts/rebuild-site.sh >/dev/null || fail "rebuild-site.sh"
ok "rebuild on request, then rollback; rebuild-site.sh"

# Visitor statistics: a page view sent through the public web server is counted; nothing else of the service is public.
node_in() { compose exec -T "$1" node --input-type=module -e "$2"; }
for i in $(seq 1 45); do
  node_in analytics "process.exit((await fetch('http://127.0.0.1:3000/api/heartbeat').catch(() => ({}))).ok ? 0 : 1)" && break
  [ "$i" = 45 ] && fail "the statistics service did not come up"
  sleep 4
done
site_id=$(node_in analytics "
  const api = 'http://127.0.0.1:3000/api';
  const json = { 'Content-Type': 'application/json' };
  const login = await (await fetch(api + '/auth/login', { method: 'POST', headers: json,
    body: JSON.stringify({ username: 'admin', password: 'umami' }) })).json();
  const site = await (await fetch(api + '/websites', { method: 'POST',
    headers: { ...json, Authorization: 'Bearer ' + login.token },
    body: JSON.stringify({ name: 'smoke', domain: 'weblka.test' }) })).json();
  console.log(site.id);
" | tr -d '\r\n') || fail "could not sign in to the statistics service"
[ ${#site_id} = 36 ] || fail "could not add a test website to the statistics service"
views() { compose exec -T db psql -U postgres -d weblka -Atc "select count(*) from analytics.website_event" | tr -d '\r\n'; }
view='{"type":"event","payload":{"website":"'$site_id'","hostname":"weblka.test","language":"lt","screen":"390x844","title":"Smoke","url":"/stojantiesiems/","referrer":""}}'
agent='Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36'
code=$(status -X POST -H 'Content-Type: application/json' -A "$agent" -d "$view" "http://$WEB/api/stats")
[ "$code" = 200 ] || fail "a page view should be accepted (got $code)"
[ "$(views)" = 1 ] || fail "the page view was not counted"
[ "$(status "http://$WEB/api/stats")" = 404 ] || fail "the statistics address must accept page views only"
for path in /api/stats/ /api/stats/auth/login /api/stats/../auth/login /api/auth/login /api/send /script.js; do
  code=$(status --path-as-is -X POST -H 'Content-Type: application/json' -d '{}' "http://$WEB$path")
  case "$code" in 404 | 405) ;; *) fail "the statistics service answered $code at $path on the public site" ;; esac
done
stored=$(compose exec -T db psql -U postgres -d weblka -Atc "select count(*) from information_schema.columns where table_schema = 'analytics' and column_name ~* '(^|_)ip(_|$)|address'" | tr -d '\r\n')
[ "$stored" = 0 ] || fail "the statistics tables have a column for visitors' addresses"
code=$(status -k --resolve "$ADMIN_HOST:18445:127.0.0.1" "https://$ADMIN_HOST:18445/")
case "$code" in 302 | 401) ;; *) fail "the statistics pages answered $code without sign-in" ;; esac
# The rule that cuts off the end of a visitor's address, taken from the real configuration and tried on its own.
{
  printf '{\n\tadmin off\n\tservers {\n\t\ttrusted_proxies static private_ranges\n\t}\n}\n:80 {\n'
  sed -n '/map {client_ip} {stats_ip} {/,/^\t}/p' caddy/web.Caddyfile
  printf '\trespond "{stats_ip}"\n}\n'
} >"$WORK/trim.Caddyfile"
chmod 644 "$WORK/trim.Caddyfile"
docker rm -f weblka-smoke-trim >/dev/null 2>&1 || true
docker run -d --name weblka-smoke-trim -p 127.0.0.1:18446:80 \
  -v "$WORK/trim.Caddyfile:/etc/caddy/Caddyfile:ro" caddy:2.11-alpine >/dev/null
trimmed() { curl -s --noproxy '*' --retry 8 --retry-all-errors --retry-delay 1 -H "X-Forwarded-For: $1" http://127.0.0.1:18446/ || true; }
v4=$(trimmed 203.0.113.77)
v6=$(trimmed 2001:db8:abcd:12:34:56:78:9a)
docker rm -f weblka-smoke-trim >/dev/null
[ "$v4" = 203.0.113.0 ] || fail "IPv4 addresses should lose their last part before reaching statistics (got $v4)"
[ "$v6" = 2001:db8:abcd:: ] || fail "IPv6 addresses should be cut to their first three groups (got $v6)"
ok "visitor statistics: page view counted, service not public, pages behind the sign-in gate"

# Monitoring: the check script is content with this stack and with a fresh backup, and notices a missing one.
ENV_FILE="$ENV" bash scripts/backup.sh "$WORK/backups" >/dev/null || fail "backup"
ENV_FILE="$ENV" MONITOR_BACKUP_DIR="$WORK/backups" bash scripts/check.sh || fail "the health check found problems in a healthy stack"
mkdir "$WORK/none"
if ENV_FILE="$ENV" MONITOR_BACKUP_DIR="$WORK/none" bash scripts/check.sh --quiet >"$WORK/check.out"; then
  fail "the health check did not notice a missing backup"
fi
grep -q '^PROBLEM: no backup' "$WORK/check.out" || fail "the health check should name the missing backup"
compose stop forms >/dev/null 2>&1
if ENV_FILE="$ENV" bash scripts/check.sh --quiet >"$WORK/check.out"; then fail "the health check did not notice a stopped service"; fi
grep -q '^PROBLEM: forms is not running' "$WORK/check.out" || fail "the health check should name the stopped service"
ok "monitoring: healthy stack passes; missing backup and stopped service are reported"

echo "All deployment checks passed."
