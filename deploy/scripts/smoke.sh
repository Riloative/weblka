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
ADMIN_TLS=internal
AUTH_USERS_FILE=$WORK/users.yml
AUTH_SESSION_SECRET=$(rand)
AUTH_STORAGE_KEY=$(rand)
AUTH_JWT_SECRET=$(rand)
DB_SUPERUSER_PASSWORD=$(rand)
CMS_DB_PASSWORD=$(rand)
FORMS_API_DB_PASSWORD=$(rand)
FORMS_READER_DB_PASSWORD=$(rand)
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
	default ""
}
TABLE
chmod 644 "$WORK/redirects.caddy"
cp authelia/users.example.yml "$WORK/users.yml"
chmod 644 "$WORK/users.yml"

cleanup() {
  code=$?
  if [ $code -ne 0 ]; then compose logs --no-color --tail 40 || true; fi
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
alias=$(curl -s --noproxy '*' -o /dev/null -w '%{http_code} %{redirect_url}' -H 'Host: old.weblka.test' "http://$WEB/apie/?a=1")
[ "$alias" = "301 http://$WEB/apie/?a=1" ] || fail "another name of the site should send to the main address (got $alias)"
ok "redirects: old address, other site name"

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
ok "rebuild on request, then rollback"

echo "All deployment checks passed."
