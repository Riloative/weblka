import { createServer } from "node:http";
import { createHandler } from "./app.js";
import { createBuild } from "./build.js";
import { loadConfig } from "./config.js";
import { BuildQueue } from "./queue.js";
import { currentRelease } from "./releases.js";
import { msUntil } from "./schedule.js";

const config = loadConfig(process.env);
const log = (event: Record<string, unknown>) =>
  console.log(JSON.stringify({ time: new Date().toISOString(), ...event }));

const queue = new BuildQueue(createBuild(config), config.debounceMs, (r) =>
  log({
    event: r.ok ? "published" : "build_failed",
    release: r.release,
    reason: r.reason,
    problems: r.problems,
  }),
);

const server = createServer(
  createHandler({ queue, hookSecret: config.hookSecret, siteRoot: config.siteRoot }),
);
server.requestTimeout = 10_000;
server.listen(config.port, config.host, () => log({ event: "listening", port: config.port }));

// Nothing live yet (first start): build straight away.
if (!currentRelease(config.siteRoot)) queue.request("first start");

// Nightly: "upcoming" events and scheduled content depend on the date, so the site is rebuilt once a day regardless.
const nightly = () =>
  setTimeout(
    () => {
      queue.request("nightly");
      nightly();
    },
    msUntil(config.dailyAt, config.timeZone, new Date()),
  );
nightly();

const shutdown = () => {
  queue.stop();
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 5000).unref();
};
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
