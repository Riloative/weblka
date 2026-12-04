import { serve } from "@hono/node-server";
import { getConnInfo } from "@hono/node-server/conninfo";
import pg from "pg";
import { createApp } from "./app.js";
import { loadConfig } from "./config.js";
import { forwardedClient } from "./guards.js";
import { smtpMailer } from "./mailer.js";
import { PgStore } from "./store.js";

const config = loadConfig(process.env);
const pool = new pg.Pool({ connectionString: config.databaseUrl, max: 5 });
const store = new PgStore(pool);
const log = (event: Record<string, unknown>) =>
  console.log(JSON.stringify({ time: new Date().toISOString(), ...event }));

const app = createApp({
  config,
  store,
  mailer: config.smtpUrl && config.mailFrom ? smtpMailer(config.smtpUrl, config.mailFrom) : null,
  clientIp: (c) =>
    (config.trustProxy ? forwardedClient(c.req.raw.headers) : undefined) ??
    getConnInfo(c).remote.address ??
    "unknown",
  log,
});

// Retention: delete what has passed its date, at start and then hourly.
const purge = () =>
  store.purgeExpired().then(
    (n) => n > 0 && log({ event: "purged", rows: n }),
    () => log({ event: "purge_failed" }),
  );
void purge();
const timer = setInterval(() => void purge(), 60 * 60_000);

const server = serve({ fetch: app.fetch, hostname: config.host, port: config.port }, (info) =>
  log({ event: "listening", port: info.port }),
);

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    clearInterval(timer);
    server.close(() => void pool.end().then(() => process.exit(0)));
  });
}
