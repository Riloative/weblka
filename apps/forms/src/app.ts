import { createChallenge, extractParams, verifySolution } from "altcha-lib/v1";
import { Hono, type Context } from "hono";
import { bodyLimit } from "hono/body-limit";
import { createHash, randomBytes } from "node:crypto";
import type { z } from "zod";
import type { Config } from "./config.js";
import { RateLimiter, ReplayCache, originAllowed } from "./guards.js";
import { confirmationMail, contactNotice, registrationNotice, type Mailer } from "./mailer.js";
import { contactSchema, fieldErrors, newsletterSchema, ratingSchema, registrationSchema } from "./schemas.js";
import { seal } from "./seal.js";
import type { Store } from "./store.js";

export interface Deps {
  config: Config;
  store: Store;
  /** `null` when SMTP is not configured. */
  mailer: Mailer | null;
  /** The client's network address, used only in memory for rate limiting; never stored or logged. */
  clientIp: (c: Context) => string;
  /** Structured log sink. Events carry no personal data: no addresses, no field values. */
  log?: (event: Record<string, unknown>) => void;
  now?: () => number;
}

type Fail =
  "origin" | "content_type" | "rate" | "body" | "challenge" | "too_fast" | "validation" | "unavailable";
const STATUS: Record<Fail, 400 | 403 | 415 | 422 | 429 | 503> = {
  origin: 403,
  content_type: 415,
  rate: 429,
  body: 400,
  challenge: 400,
  too_fast: 400,
  validation: 422,
  unavailable: 503,
};
const sha256 = (s: string) => createHash("sha256").update(s).digest();

export function createApp(deps: Deps): Hono {
  const { config, store, mailer } = deps;
  const now = deps.now ?? Date.now;
  const log = deps.log ?? (() => undefined);
  const challengeLimit = new RateLimiter(30, 10 * 60_000, now);
  const submitLimit = new RateLimiter(5, 10 * 60_000, now);
  const replay = new ReplayCache(now);

  const app = new Hono({ strict: false }).basePath("/api/forms");

  app.use(async (c, next) => {
    await next();
    c.header("Cache-Control", "no-store");
    c.header("X-Content-Type-Options", "nosniff");
    c.header("Referrer-Policy", "no-referrer");
    // Answers are JSON. If a browser were ever tricked into showing one as a page, nothing in it may run.
    c.header("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'");
  });
  app.onError((err, c) => {
    // The message of an unexpected error may quote input, so only its class is logged.
    // Error codes (database, network) are safe and tell operations what failed.
    const code = (err as { code?: unknown }).code;
    log({
      event: "error",
      path: c.req.path,
      kind: err.constructor.name,
      ...(typeof code === "string" && { code }),
    });
    return c.json({ ok: false, error: "server" }, 500);
  });
  app.notFound((c) => c.json({ ok: false, error: "not_found" }, 404));

  const limit = (maxSize: number) =>
    bodyLimit({ maxSize, onError: (c) => c.json({ ok: false, error: "too_large" }, 413) });

  const fail = (c: Context, form: string, error: Fail, extra: Record<string, unknown> = {}) => {
    log({ event: "rejected", form, error });
    return c.json({ ok: false, error, ...extra }, STATUS[error]);
  };

  app.get("/health", async (c) => {
    await store.ping();
    return c.json({ ok: true });
  });

  /** A proof-of-work challenge. Solving it costs a browser a moment and a spammer real computing time per post. */
  app.get("/challenge", async (c) => {
    const wait = challengeLimit.check(`c:${deps.clientIp(c)}`);
    if (wait) {
      c.header("Retry-After", String(wait));
      return fail(c, "challenge", "rate");
    }
    const challenge = await createChallenge({
      hmacKey: config.altchaKey,
      maxnumber: config.powMaxNumber,
      expires: new Date(now() + config.challengeTtlMs),
      params: { iat: String(now()) },
    });
    return c.json(challenge);
  });

  /**
   * Shared checks for every form post, in order of cost: origin, content type, size, rate limit, JSON shape,
   * honeypot, proof of work (valid, not too fast, not replayed), then field validation.
   */
  async function receive<S extends z.ZodType>(
    c: Context,
    form: string,
    schema: S,
  ): Promise<{ data: z.output<S>; spend: () => boolean } | { response: Response }> {
    if (!originAllowed(c.req.raw.headers, config.allowedOrigins))
      return { response: fail(c, form, "origin") };
    if (!/^application\/json\b/i.test(c.req.header("content-type") ?? "")) {
      return { response: fail(c, form, "content_type") };
    }
    const wait = submitLimit.check(`${form}:${deps.clientIp(c)}`);
    if (wait) {
      c.header("Retry-After", String(wait));
      return { response: fail(c, form, "rate") };
    }
    let body: unknown;
    try {
      body = await c.req.json();
    } catch {
      return { response: fail(c, form, "body") };
    }
    if (typeof body !== "object" || body === null || Array.isArray(body))
      return { response: fail(c, form, "body") };
    const { altcha, website, ...fields } = body as Record<string, unknown>;

    // Honeypot: a field people cannot see. A bot that fills it gets a normal-looking answer and nothing is stored.
    if (typeof website === "string" && website !== "") {
      log({ event: "honeypot", form });
      return { response: c.json({ ok: true }) };
    }

    if (
      typeof altcha !== "string" ||
      altcha.length > 2000 ||
      !(await verifySolution(altcha, config.altchaKey))
    ) {
      return { response: fail(c, form, "challenge") };
    }
    const issuedAt = Number(extractParams(altcha).iat);
    if (!Number.isFinite(issuedAt)) return { response: fail(c, form, "challenge") };
    if (now() - issuedAt < config.minFillMs) return { response: fail(c, form, "too_fast") };
    const id = sha256(altcha).toString("base64url");
    if (replay.has(id)) return { response: fail(c, form, "challenge") };

    const parsed = schema.safeParse(fields);
    if (!parsed.success)
      return { response: fail(c, form, "validation", { fields: fieldErrors(parsed.error) }) };
    // The solution is spent only when the post is accepted, so a visitor can correct a field without re-solving.
    return { data: parsed.data, spend: () => replay.add(id, issuedAt + config.challengeTtlMs) };
  }

  app.post("/registration", limit(16 * 1024), async (c) => {
    const got = await receive(c, "registration", registrationSchema);
    if ("response" in got) return got.response;
    if (!got.spend()) return fail(c, "registration", "unavailable");
    const { locale, ...person } = got.data;
    await store.addRegistration({
      locale,
      sealed: seal(
        config.registrationKey,
        JSON.stringify({ ...person, submittedAt: new Date(now()).toISOString() }),
      ),
      retentionDays: config.registrationRetentionDays,
    });
    log({ event: "accepted", form: "registration" });
    if (mailer && config.notifyTo) {
      // A failed notice must not fail the registration, which is already stored.
      await mailer.send(registrationNotice(config.notifyTo)).catch(() => log({ event: "notice_failed" }));
    }
    return c.json({ ok: true });
  });

  app.post("/newsletter", limit(4 * 1024), async (c) => {
    // Double opt-in needs email. Without it we refuse instead of collecting addresses we could never confirm.
    if (!mailer) return fail(c, "newsletter", "unavailable");
    const got = await receive(c, "newsletter", newsletterSchema);
    if ("response" in got) return got.response;
    if (!got.spend()) return fail(c, "newsletter", "unavailable");
    const { locale, email, list } = got.data;
    const token = randomBytes(32).toString("base64url");
    await store.addNewsletterRequest({
      email,
      lists: list,
      locale,
      tokenHash: sha256(token),
      pendingDays: config.newsletterPendingDays,
    });
    const page = locale === "lt" ? "/naujienlaiskis/patvirtinimas/" : "/en/newsletter/confirm/";
    // The token travels in the fragment, which browsers do not send to servers or write to access logs.
    const link = `${config.siteOrigin}${page}#${token}`;
    try {
      await mailer.send(confirmationMail(email, locale, link, config.newsletterPendingDays));
    } catch {
      log({ event: "confirmation_mail_failed" });
      return fail(c, "newsletter", "unavailable");
    }
    log({ event: "accepted", form: "newsletter" });
    // The same answer whether or not the address was already subscribed: no way to probe who subscribes.
    return c.json({ ok: true });
  });

  /**
   * Confirms a subscription. It is a POST made by a button on the confirmation page, not a GET link, so that
   * mail scanners which open every link cannot confirm on someone's behalf.
   */
  app.post("/newsletter/confirm", limit(1024), async (c) => {
    const form = "newsletter_confirm";
    if (!originAllowed(c.req.raw.headers, config.allowedOrigins)) return fail(c, form, "origin");
    if (!/^application\/json\b/i.test(c.req.header("content-type") ?? ""))
      return fail(c, form, "content_type");
    const wait = submitLimit.check(`${form}:${deps.clientIp(c)}`);
    if (wait) {
      c.header("Retry-After", String(wait));
      return fail(c, form, "rate");
    }
    const body: unknown = await c.req.json().catch(() => null);
    const token = (body as { token?: unknown } | null)?.token;
    if (typeof token !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(token)) return fail(c, form, "validation");
    const ok = await store.confirmNewsletter(sha256(token));
    log({ event: ok ? "accepted" : "rejected", form });
    return ok ? c.json({ ok: true }) : c.json({ ok: false, error: "expired" }, 410);
  });

  app.post("/contact", limit(24 * 1024), async (c) => {
    // Switched off until a key holder and a retention period exist: we do not collect what nobody can read.
    const contact = config.contact;
    if (!contact) return fail(c, "contact", "unavailable");
    const got = await receive(c, "contact", contactSchema);
    if ("response" in got) return got.response;
    if (!got.spend()) return fail(c, "contact", "unavailable");
    const { locale, topic, ...message } = got.data;
    await store.addContactMessage({
      locale,
      topic,
      sealed: seal(contact.key, JSON.stringify({ ...message, submittedAt: new Date(now()).toISOString() })),
      retentionDays: contact.retentionDays,
    });
    log({ event: "accepted", form: "contact", topic });
    if (mailer && contact.notifyTo) {
      await mailer.send(contactNotice(contact.notifyTo, topic)).catch(() => log({ event: "notice_failed" }));
    }
    return c.json({ ok: true });
  });

  app.post("/rating", limit(2 * 1024), async (c) => {
    const got = await receive(c, "rating", ratingSchema);
    if ("response" in got) return got.response;
    // Only services the site actually describes can be rated, so the table cannot be filled with invented names.
    if (!config.ratingServices.has(got.data.service))
      return fail(c, "rating", "validation", { fields: { service: "invalid" } });
    if (!got.spend()) return fail(c, "rating", "unavailable");
    await store.addRating({ service: got.data.service, helpful: got.data.helpful === "yes" });
    log({ event: "accepted", form: "rating" });
    return c.json({ ok: true });
  });

  return app;
}
