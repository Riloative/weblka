#!/usr/bin/env bash
# Asks the builder for a fresh build of the public site and waits until it is live.
# Use after updating the code (docs/deployment.md, "Updating"); publishing in the CMS does this by itself.
#   deploy/scripts/rebuild-site.sh
set -euo pipefail
cd "$(dirname "$0")/.."
compose() { docker compose --env-file "${ENV_FILE:-.env}" -f compose.yml "$@"; }
live() { compose exec -T builder node dist/cli.js list | grep live || true; }

before=$(live)
# The request is sent from the CMS container, which already holds the shared secret; nothing is printed.
code=$(compose exec -T cms node -e \
  "fetch(process.env.CMS_BUILD_HOOK_URL,{method:'POST',headers:{Authorization:'Bearer '+process.env.CMS_BUILD_HOOK_SECRET}}).then(r=>console.log(r.status),()=>console.log('no answer'))" | tr -d '\r\n')
[ "$code" = 202 ] || { echo "The builder did not accept the request ($code)." >&2; exit 1; }
echo "Build requested. Waiting for it to go live (usually under two minutes)..."
for _ in $(seq 1 90); do
  sleep 4
  after=$(live)
  if [ -n "$after" ] && [ "$after" != "$before" ]; then
    echo "Live release: $after"
    exit 0
  fi
done
echo "No new release after six minutes. The reason is in: docker compose logs --tail 80 builder" >&2
compose exec -T builder node dist/cli.js status || true
exit 1
