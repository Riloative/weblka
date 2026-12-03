import { createHash, timingSafeEqual } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { BuildQueue } from "./queue.js";
import { currentRelease } from "./releases.js";

/** Compare secrets without leaking, through timing, how much of a guess was right. */
export function sameSecret(given: string, expected: string): boolean {
  const a = createHash("sha256").update(given).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

function send(res: ServerResponse, status: number, body: unknown): void {
  res.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
  res.end(JSON.stringify(body));
}

/**
 * The builder's only interface, reachable on the internal network alone:
 *   POST /hook    with the shared secret: ask for a rebuild (the CMS calls this after a publish)
 *   GET  /health  whether a site is live and how the last build went
 */
export function createHandler(deps: { queue: BuildQueue; hookSecret: string; siteRoot: string }) {
  return (req: IncomingMessage, res: ServerResponse): void => {
    const url = (req.url ?? "").split("?")[0];
    if (req.method === "GET" && url === "/health") {
      const live = currentRelease(deps.siteRoot);
      send(res, live ? 200 : 503, { live, busy: deps.queue.busy, last: deps.queue.last });
      return;
    }
    if (url === "/hook") {
      if (req.method !== "POST") return send(res, 405, { error: "method" });
      const auth = req.headers.authorization ?? "";
      const given = auth.startsWith("Bearer ") ? auth.slice(7) : "";
      if (!sameSecret(given, deps.hookSecret)) return send(res, 401, { error: "unauthorized" });
      // The body is not needed and never read: nothing a caller sends can influence the build.
      req.resume();
      deps.queue.request("content changed");
      return send(res, 202, { queued: true });
    }
    send(res, 404, { error: "not found" });
  };
}
