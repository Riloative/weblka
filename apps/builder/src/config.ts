export interface Config {
  host: string;
  port: number;
  /** Shared secret the CMS sends with a rebuild request. */
  hookSecret: string;
  /** Where releases are kept; the web server serves <siteRoot>/current. */
  siteRoot: string;
  /** The repository checkout that contains apps/web. */
  repoDir: string;
  keepReleases: number;
  minPages: number;
  debounceMs: number;
  buildTimeoutMs: number;
  dailyAt: string;
  /** In production the builder must never publish the built-in sample content: refuse to build without the CMS. */
  requireCms: boolean;
  cmsConfigured: boolean;
  timeZone: string;
}

const number = (
  env: Record<string, string | undefined>,
  name: string,
  fallback: number,
  min: number,
  max: number,
) => {
  const raw = env[name];
  if (raw === undefined || raw === "") return fallback;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < min || n > max)
    throw new Error(`${name} must be a whole number from ${min} to ${max}`);
  return n;
};

export function loadConfig(env: Record<string, string | undefined>): Config {
  const hookSecret = env.BUILDER_HOOK_SECRET ?? "";
  // Names only in error messages; never echo values.
  if (hookSecret.length < 32) throw new Error("BUILDER_HOOK_SECRET must be at least 32 random characters");
  const dailyAt = env.BUILDER_DAILY_AT ?? "00:05";
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(dailyAt)) throw new Error("BUILDER_DAILY_AT must look like 00:05");
  return {
    host: env.BUILDER_HOST ?? "127.0.0.1",
    port: number(env, "BUILDER_PORT", 8788, 1, 65535),
    hookSecret,
    siteRoot: env.BUILDER_SITE_ROOT ?? "/srv/site",
    repoDir: env.BUILDER_REPO_DIR ?? "/repo",
    keepReleases: number(env, "BUILDER_KEEP_RELEASES", 5, 2, 50),
    minPages: number(env, "BUILDER_MIN_PAGES", 40, 1, 100_000),
    debounceMs: number(env, "BUILDER_DEBOUNCE_SECONDS", 20, 0, 600) * 1000,
    buildTimeoutMs: number(env, "BUILDER_TIMEOUT_MINUTES", 15, 1, 120) * 60_000,
    dailyAt,
    requireCms: (env.BUILDER_REQUIRE_CMS ?? "1") !== "0",
    cmsConfigured: Boolean(env.CMS_URL && env.CMS_API_KEY),
    timeZone: env.BUILDER_TIME_ZONE ?? "Europe/Vilnius",
  };
}
