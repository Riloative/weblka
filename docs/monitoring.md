# Monitoring

**Status: the checks are built and tested. Nobody is alerted yet**: that needs LKA IT to say where alerts go (open item O10).

## What exists

### 1. Health checks inside the stack

`docker compose ps` shows each service as healthy or not: database, forms, CMS, builder, statistics, sign-in service.

### 2. One script that checks everything on the server

```bash
deploy/scripts/check.sh           # every check, one line each
deploy/scripts/check.sh --quiet   # only problems
```

Exit code 1 when anything is wrong. It checks:

| Check | Problem when |
|---|---|
| Services | any of the eight is stopped or fails its health check |
| Public site | the home page does not answer 200 |
| Forms | the forms service does not answer through the public site |
| Publishing | no release is live; the live one is older than 26 hours (the nightly build did not run); the last build was not published |
| Certificate | fewer than 14 days left |
| Backup | no complete backup in the last 26 hours (only when `MONITOR_BACKUP_DIR` is set) |
| Disk | less than 15% free where Docker and the backups live |
| Sign-in | 20 or more failed sign-ins to the editors' entrance in an hour |

The limits can be changed (`MONITOR_…` settings, listed at the top of the script). The output contains no secrets and no personal data.

### 3. Publishing status alone

```bash
docker compose exec builder node dist/cli.js status
```

## Wiring it up (LKA IT)

Simplest, with cron on the server. Cron sends mail only when there is output, and `--quiet` prints only problems:

```
MAILTO=<the address that should be alerted>
*/5 * * * *  /path/to/weblka/deploy/scripts/check.sh --quiet
30 1 * * *   /path/to/weblka/deploy/scripts/backup.sh /path/to/backups >/dev/null
```

This needs the server to be able to send mail. If LKA runs a monitoring system (Zabbix, Nagios, PRTG…), point it at the script instead: it follows the usual convention of exit code and one line per finding.

## What this cannot do

- **It runs on the server, so it cannot tell you the server is down or unreachable.** That needs a check from outside: any uptime monitor requesting the home page every minute. Whether an outside service may be used is IT's decision.
- It does not watch the old-address 404s, mail delivery, or the content itself.
- It does not restart anything. Docker restarts a crashed container by itself; a container that runs but answers wrongly is reported, not fixed.
- Failed sign-ins are counted from the last hour of the sign-in service's log. Five wrong passwords already lock an account for half an hour (`docs/deployment.md`).

## Tests

`deploy/scripts/smoke.sh` runs the script against a healthy stack (must pass), with no backup (must report it), and with the forms service stopped (must report it). The builder's status rules have unit tests.
