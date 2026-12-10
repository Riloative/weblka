/** Fixed-window counter per key (client address + action). In memory: the service runs as a single instance. */
export class RateLimiter {
  private hits = new Map<string, { count: number; resetAt: number }>();
  constructor(
    private limit: number,
    private windowMs: number,
    private now: () => number = Date.now,
    private maxKeys = 50_000,
  ) {}

  /** Returns 0 when allowed, otherwise the number of seconds to wait. */
  check(key: string): number {
    const t = this.now();
    const hit = this.hits.get(key);
    if (!hit || hit.resetAt <= t) {
      if (this.hits.size >= this.maxKeys) this.sweep(t);
      // Still full after a sweep: under a flood from many addresses, fail closed rather than grow without bound.
      if (this.hits.size >= this.maxKeys) return Math.ceil(this.windowMs / 1000);
      this.hits.set(key, { count: 1, resetAt: t + this.windowMs });
      return 0;
    }
    hit.count += 1;
    return hit.count > this.limit ? Math.max(1, Math.ceil((hit.resetAt - t) / 1000)) : 0;
  }

  private sweep(t: number): void {
    for (const [k, v] of this.hits) if (v.resetAt <= t) this.hits.delete(k);
  }
}

/** Remembers used proof-of-work solutions until they expire, so one solution cannot be replayed. */
export class ReplayCache {
  private used = new Map<string, number>();
  constructor(
    private now: () => number = Date.now,
    private maxEntries = 100_000,
  ) {}

  has(id: string): boolean {
    const exp = this.used.get(id);
    return exp !== undefined && exp > this.now();
  }
  /** Returns false when the cache is full of live entries; the caller must then refuse the request. */
  add(id: string, expiresAt: number): boolean {
    if (this.used.size >= this.maxEntries) {
      const t = this.now();
      for (const [k, v] of this.used) if (v <= t) this.used.delete(k);
      if (this.used.size >= this.maxEntries) return false;
    }
    this.used.set(id, expiresAt);
    return true;
  }
}

/** Cross-site requests are refused: browsers always send Origin on POST, and Sec-Fetch-Site where supported. */
export function originAllowed(headers: Headers, allowed: Set<string>): boolean {
  const origin = headers.get("origin");
  if (!origin || !allowed.has(origin)) return false;
  const site = headers.get("sec-fetch-site");
  return site === null || site === "same-origin" || site === "same-site";
}

/** The client address as seen by our own proxy: the last X-Forwarded-For entry, which the proxy appends itself. */
export function forwardedClient(headers: Headers): string | undefined {
  const last = headers.get("x-forwarded-for")?.split(",").at(-1)?.trim();
  return last === "" ? undefined : last;
}
