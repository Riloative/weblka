import type { KeyObject } from "node:crypto";
import { z } from "zod";
import { parsePublicKey } from "./seal.js";

const int = (min: number, max: number) => z.coerce.number().int().min(min).max(max);

const envSchema = z.object({
  FORMS_HOST: z.string().default("127.0.0.1"),
  FORMS_PORT: int(1, 65535).default(8787),
  /** Exact origins allowed to post, comma-separated, e.g. the public site's origin. */
  FORMS_ALLOWED_ORIGINS: z.string().min(1),
  /** Origin used in links inside emails. */
  FORMS_SITE_ORIGIN: z.url(),
  FORMS_DATABASE_URL: z.string().min(1),
  FORMS_ALTCHA_HMAC_KEY: z.string().min(32, "use at least 32 random characters"),
  FORMS_REGISTRATION_PUBLIC_KEY: z.string().min(1),
  /**
   * How long registrations are kept. There is deliberately no default: the retention period is a decision of the
   * data controller (open item O3), and the service refuses to start without it.
   */
  FORMS_REGISTRATION_RETENTION_DAYS: int(1, 3650),
  /** Unconfirmed newsletter requests are deleted after this many days. */
  FORMS_NEWSLETTER_PENDING_DAYS: int(1, 30).default(7),
  /** Set to 1 only when the service sits behind our own reverse proxy, which appends the client address. */
  FORMS_TRUST_PROXY: z.enum(["0", "1"]).default("0"),
  FORMS_POW_MAX_NUMBER: int(1000, 5_000_000).default(50_000),
  /** Without SMTP the newsletter form answers "unavailable": we never collect addresses we cannot confirm. */
  FORMS_SMTP_URL: z.string().optional(),
  FORMS_MAIL_FROM: z.string().optional(),
  /** Receives "a new registration arrived" notices. They never contain personal data. */
  FORMS_NOTIFY_TO: z.string().optional(),
});

export interface Config {
  host: string;
  port: number;
  allowedOrigins: Set<string>;
  siteOrigin: string;
  databaseUrl: string;
  altchaKey: string;
  registrationKey: KeyObject;
  registrationRetentionDays: number;
  newsletterPendingDays: number;
  trustProxy: boolean;
  powMaxNumber: number;
  /** A visitor cannot plausibly fill a form faster than this. */
  minFillMs: number;
  challengeTtlMs: number;
  smtpUrl: string | undefined;
  mailFrom: string | undefined;
  notifyTo: string | undefined;
}

export function loadConfig(env: Record<string, string | undefined>): Config {
  const parsed = envSchema.safeParse(env);
  if (!parsed.success) {
    // Names of the settings only; never echo values, they may be secrets.
    const names = [...new Set(parsed.error.issues.map((i) => `${String(i.path[0])}: ${i.message}`))];
    throw new Error(`Invalid forms configuration:\n  ${names.join("\n  ")}`);
  }
  const e = parsed.data;
  if (e.FORMS_SMTP_URL && !e.FORMS_MAIL_FROM)
    throw new Error("FORMS_MAIL_FROM is required when FORMS_SMTP_URL is set");
  return {
    host: e.FORMS_HOST,
    port: e.FORMS_PORT,
    allowedOrigins: new Set(e.FORMS_ALLOWED_ORIGINS.split(",").map((o) => new URL(o.trim()).origin)),
    siteOrigin: new URL(e.FORMS_SITE_ORIGIN).origin,
    databaseUrl: e.FORMS_DATABASE_URL,
    altchaKey: e.FORMS_ALTCHA_HMAC_KEY,
    registrationKey: parsePublicKey(e.FORMS_REGISTRATION_PUBLIC_KEY),
    registrationRetentionDays: e.FORMS_REGISTRATION_RETENTION_DAYS,
    newsletterPendingDays: e.FORMS_NEWSLETTER_PENDING_DAYS,
    trustProxy: e.FORMS_TRUST_PROXY === "1",
    powMaxNumber: e.FORMS_POW_MAX_NUMBER,
    minFillMs: 3000,
    challengeTtlMs: 30 * 60_000,
    smtpUrl: e.FORMS_SMTP_URL,
    mailFrom: e.FORMS_MAIL_FROM,
    notifyTo: e.FORMS_NOTIFY_TO,
  };
}
