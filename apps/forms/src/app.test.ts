import { solveChallenge } from "altcha-lib/v1";
import { describe, expect, it } from "vitest";
import { createApp } from "./app.js";
import { loadConfig } from "./config.js";
import type { Mail } from "./mailer.js";
import { generateKeys, open, parsePrivateKey } from "./seal.js";
import { MemoryStore } from "./store.js";

const ORIGIN = "https://www.example.test";
const keys = generateKeys();

function setup(opts: { mail?: boolean; failMail?: boolean } = {}) {
  let clock = Date.now();
  const config = loadConfig({
    FORMS_ALLOWED_ORIGINS: ORIGIN,
    FORMS_SITE_ORIGIN: ORIGIN,
    FORMS_DATABASE_URL: "unused",
    FORMS_ALTCHA_HMAC_KEY: "test-key-test-key-test-key-test-key",
    FORMS_REGISTRATION_PUBLIC_KEY: keys.publicKey,
    FORMS_REGISTRATION_RETENTION_DAYS: "30",
    FORMS_POW_MAX_NUMBER: "1000",
    FORMS_NOTIFY_TO: "notify@example.test",
  });
  const store = new MemoryStore(() => clock);
  const sent: Mail[] = [];
  const events: Record<string, unknown>[] = [];
  let ip = "192.0.2.1";
  const app = createApp({
    config,
    store,
    mailer:
      opts.mail === false
        ? null
        : {
            send: (m) => {
              if (opts.failMail) return Promise.reject(new Error("smtp down"));
              sent.push(m);
              return Promise.resolve();
            },
          },
    clientIp: () => ip,
    log: (e) => events.push(e),
    now: () => clock,
  });

  /** Fetches and solves a challenge, then lets `waitMs` pass, as a person filling the form would. */
  async function solved(waitMs = 5000): Promise<string> {
    const ch = (await (await app.request("/api/forms/challenge")).json()) as {
      algorithm: string;
      challenge: string;
      salt: string;
      signature: string;
      maxnumber: number;
    };
    const solution = await solveChallenge(ch.challenge, ch.salt, ch.algorithm, ch.maxnumber).promise;
    clock += waitMs;
    return btoa(
      JSON.stringify({
        algorithm: ch.algorithm,
        challenge: ch.challenge,
        number: solution?.number,
        salt: ch.salt,
        signature: ch.signature,
      }),
    );
  }
  const post = (path: string, body: unknown, headers: Record<string, string> = {}) =>
    app.request(`/api/forms/${path}`, {
      method: "POST",
      headers: { Origin: ORIGIN, "Content-Type": "application/json", ...headers },
      body: typeof body === "string" ? body : JSON.stringify(body),
    });
  return {
    app,
    store,
    sent,
    events,
    solved,
    post,
    advance: (ms: number) => (clock += ms),
    setIp: (v: string) => (ip = v),
  };
}

const person = {
  locale: "lt",
  firstName: "  Vardenis ",
  lastName: "Pavardenis",
  email: "vardenis@example.test",
  phone: "+370 600 00000",
  town: "Vilnius",
  school: "",
};

describe("registration", () => {
  it("stores an encrypted registration that only the private key can read", async () => {
    const t = setup();
    const res = await t.post("registration/", { ...person, altcha: await t.solved() });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("content-security-policy")).toBe("default-src 'none'; frame-ancestors 'none'");
    expect(t.store.registrations).toHaveLength(1);
    const row = t.store.registrations[0]!;
    expect(row.sealed.toString("utf8")).not.toContain("Pavardenis");
    const opened = JSON.parse(open(parsePrivateKey(keys.privateKey), row.sealed)) as Record<string, string>;
    expect(opened).toMatchObject({
      firstName: "Vardenis",
      lastName: "Pavardenis",
      email: "vardenis@example.test",
    });
  });

  it("sends a notice without personal data, and logs none", async () => {
    const t = setup();
    await t.post("registration", { ...person, altcha: await t.solved() });
    expect(t.sent).toHaveLength(1);
    const everything = JSON.stringify([t.sent, t.events]);
    for (const secret of ["Vardenis", "Pavardenis", "vardenis@example.test", "600 00000", "192.0.2.1"]) {
      expect(everything).not.toContain(secret);
    }
  });

  it("still accepts the registration when the notice cannot be sent", async () => {
    const t = setup({ failMail: true });
    const res = await t.post("registration", { ...person, altcha: await t.solved() });
    expect(res.status).toBe(200);
    expect(t.store.registrations).toHaveLength(1);
  });

  it("refuses other origins and cross-site requests", async () => {
    const t = setup();
    const altcha = await t.solved();
    expect(
      (await t.post("registration", { ...person, altcha }, { Origin: "https://evil.test" })).status,
    ).toBe(403);
    expect(
      (await t.post("registration", { ...person, altcha }, { "Sec-Fetch-Site": "cross-site" })).status,
    ).toBe(403);
    const noOrigin = await t.app.request("/api/forms/registration", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...person, altcha }),
    });
    expect(noOrigin.status).toBe(403);
    expect(t.store.registrations).toHaveLength(0);
  });

  it("refuses form-encoded posts, broken JSON and oversized bodies", async () => {
    const t = setup();
    const form = await t.post("registration", "firstName=a", {
      "Content-Type": "application/x-www-form-urlencoded",
    });
    expect(form.status).toBe(415);
    expect((await t.post("registration", "{not json")).status).toBe(400);
    expect((await t.post("registration", "[1]")).status).toBe(400);
    expect((await t.post("registration", { ...person, school: "x".repeat(20_000) })).status).toBe(413);
  });

  it("requires a valid, unexpired proof of work", async () => {
    const t = setup();
    expect((await t.post("registration", person)).status).toBe(400);
    expect((await t.post("registration", { ...person, altcha: "garbage" })).status).toBe(400);
    const forged = JSON.parse(atob(await t.solved())) as Record<string, unknown>;
    forged.signature = "0".repeat(64);
    expect((await t.post("registration", { ...person, altcha: btoa(JSON.stringify(forged)) })).status).toBe(
      400,
    );
    expect(t.store.registrations).toHaveLength(0);
  });

  it("refuses a form submitted faster than a person could fill it", async () => {
    const t = setup();
    const res = await t.post("registration", { ...person, altcha: await t.solved(500) });
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ error: "too_fast" });
  });

  it("refuses a replayed solution, but lets a visitor fix a field and resubmit", async () => {
    const t = setup();
    const altcha = await t.solved();
    const bad = await t.post("registration", { ...person, email: "nope", altcha });
    expect(bad.status).toBe(422);
    expect(await bad.json()).toMatchObject({ error: "validation", fields: { email: "invalid" } });
    expect((await t.post("registration", { ...person, altcha })).status).toBe(200);
    expect((await t.post("registration", { ...person, altcha })).status).toBe(400);
    expect(t.store.registrations).toHaveLength(1);
  });

  it("reports which fields are wrong, by code", async () => {
    const t = setup();
    const res = await t.post("registration", {
      locale: "lt",
      firstName: "",
      lastName: "<script>",
      email: "a@b.lt",
      phone: "abc",
      extra: "x",
      altcha: await t.solved(),
    });
    expect(res.status).toBe(422);
    expect(await res.json()).toMatchObject({
      fields: { firstName: "required", lastName: "invalid", phone: "invalid", _form: "invalid" },
    });
  });

  it("quietly drops posts that fill the honeypot", async () => {
    const t = setup();
    const res = await t.post("registration", { ...person, website: "http://spam.test" });
    expect(await res.json()).toEqual({ ok: true });
    expect(t.store.registrations).toHaveLength(0);
  });

  it("rate-limits per client and recovers after the window", async () => {
    const t = setup();
    const statuses: number[] = [];
    for (let i = 0; i < 7; i++) statuses.push((await t.post("registration", person)).status);
    expect(statuses.slice(0, 5)).toEqual([400, 400, 400, 400, 400]);
    expect(statuses.slice(5)).toEqual([429, 429]);
    t.setIp("192.0.2.2");
    expect((await t.post("registration", person)).status).toBe(400);
    t.setIp("192.0.2.1");
    t.advance(11 * 60_000);
    expect((await t.post("registration", person)).status).toBe(400);
  });

  it("deletes registrations after the retention period", async () => {
    const t = setup();
    await t.post("registration", { ...person, altcha: await t.solved() });
    t.advance(29 * 86_400_000);
    expect(await t.store.purgeExpired()).toBe(0);
    t.advance(2 * 86_400_000);
    expect(await t.store.purgeExpired()).toBe(1);
    expect(t.store.registrations).toHaveLength(0);
  });
});

describe("newsletter", () => {
  const sub = { locale: "en", email: "reader@example.test", list: ["readers", "alumni"] };
  const tokenFrom = (mail: Mail) => /#([A-Za-z0-9_-]{43})/.exec(mail.text)![1]!;

  it("stores a pending request and emails a confirmation link; the button confirms it", async () => {
    const t = setup();
    expect((await t.post("newsletter/", { ...sub, altcha: await t.solved() })).status).toBe(200);
    expect(t.sent).toHaveLength(1);
    expect(t.sent[0]!.to).toBe("reader@example.test");
    expect(t.sent[0]!.text).toContain("https://www.example.test/en/newsletter/confirm/#");
    const row = t.store.newsletter.get("reader@example.test")!;
    expect(row.confirmed).toBe(false);
    expect(row.lists).toEqual(["readers", "alumni"]);

    const ok = await t.post("newsletter/confirm", { token: tokenFrom(t.sent[0]!) });
    expect(ok.status).toBe(200);
    expect(row.confirmed).toBe(true);
  });

  it("accepts a single list sent as a string", async () => {
    const t = setup();
    expect(
      (await t.post("newsletter", { ...sub, list: "applicants", altcha: await t.solved() })).status,
    ).toBe(200);
    expect((await t.post("newsletter", { ...sub, list: [], altcha: await t.solved() })).status).toBe(422);
    expect((await t.post("newsletter", { ...sub, list: ["staff"], altcha: await t.solved() })).status).toBe(
      422,
    );
  });

  it("rejects unknown and expired tokens, and deletes unconfirmed requests", async () => {
    const t = setup();
    await t.post("newsletter", { ...sub, altcha: await t.solved() });
    expect((await t.post("newsletter/confirm", { token: "x" })).status).toBe(422);
    expect((await t.post("newsletter/confirm", { token: "A".repeat(43) })).status).toBe(410);
    t.advance(8 * 86_400_000);
    expect((await t.post("newsletter/confirm", { token: tokenFrom(t.sent[0]!) })).status).toBe(410);
    expect(await t.store.purgeExpired()).toBe(1);
  });

  it("is unavailable, and stores nothing, when email is not configured or fails", async () => {
    const none = setup({ mail: false });
    expect((await none.post("newsletter", { ...sub, altcha: await none.solved() })).status).toBe(503);
    expect(none.store.newsletter.size).toBe(0);
    const down = setup({ failMail: true });
    expect((await down.post("newsletter", { ...sub, altcha: await down.solved() })).status).toBe(503);
  });
});

describe("service", () => {
  it("answers health checks and unknown paths in JSON", async () => {
    const t = setup();
    expect((await t.app.request("/api/forms/health")).status).toBe(200);
    const res = await t.app.request("/api/forms/nope");
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ ok: false, error: "not_found" });
  });

  it("refuses to start without a retention period or with a weak key", () => {
    const base = {
      FORMS_ALLOWED_ORIGINS: ORIGIN,
      FORMS_SITE_ORIGIN: ORIGIN,
      FORMS_DATABASE_URL: "x",
      FORMS_ALTCHA_HMAC_KEY: "k".repeat(32),
      FORMS_REGISTRATION_PUBLIC_KEY: keys.publicKey,
    };
    expect(() => loadConfig(base)).toThrow(/FORMS_REGISTRATION_RETENTION_DAYS/);
    expect(() =>
      loadConfig({ ...base, FORMS_REGISTRATION_RETENTION_DAYS: "30", FORMS_ALTCHA_HMAC_KEY: "short" }),
    ).toThrow(/FORMS_ALTCHA_HMAC_KEY/);
    expect(() =>
      loadConfig({ ...base, FORMS_REGISTRATION_RETENTION_DAYS: "30", FORMS_ALTCHA_HMAC_KEY: "short" }),
    ).not.toThrow(/short/);
  });
});

describe("contact form", () => {
  const contactKeys = generateKeys();
  const message = {
    locale: "lt",
    name: "Vardenis Pavardenis",
    email: "vardenis@example.test",
    topic: "accessibility",
    message: "Pirma eilutė.\r\n\r\n\r\n\r\nAntra   eilutė <b>su</b> ženklais.",
  };
  function contactSetup(extra: Record<string, string> = {}) {
    let clock = Date.now();
    const store = new MemoryStore(() => clock);
    const sent: Mail[] = [];
    const events: Record<string, unknown>[] = [];
    const app = createApp({
      config: loadConfig({
        FORMS_ALLOWED_ORIGINS: ORIGIN,
        FORMS_SITE_ORIGIN: ORIGIN,
        FORMS_DATABASE_URL: "unused",
        FORMS_ALTCHA_HMAC_KEY: "test-key-test-key-test-key-test-key",
        FORMS_REGISTRATION_PUBLIC_KEY: keys.publicKey,
        FORMS_REGISTRATION_RETENTION_DAYS: "30",
        FORMS_POW_MAX_NUMBER: "1000",
        FORMS_CONTACT_PUBLIC_KEY: contactKeys.publicKey,
        FORMS_CONTACT_RETENTION_DAYS: "90",
        FORMS_CONTACT_NOTIFY_TO: "info@example.test",
        ...extra,
      }),
      store,
      mailer: { send: (m) => (sent.push(m), Promise.resolve()) },
      clientIp: () => "192.0.2.9",
      log: (e) => events.push(e),
      now: () => clock,
    });
    const solved = async () => {
      const ch = (await (await app.request("/api/forms/challenge")).json()) as {
        algorithm: string;
        challenge: string;
        salt: string;
        signature: string;
        maxnumber: number;
      };
      const solution = await solveChallenge(ch.challenge, ch.salt, ch.algorithm, ch.maxnumber).promise;
      clock += 5000;
      return btoa(JSON.stringify({ ...ch, number: solution?.number, maxnumber: undefined }));
    };
    const post = (path: string, body: unknown) =>
      app.request(`/api/forms/${path}`, {
        method: "POST",
        headers: { Origin: ORIGIN, "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
    return { store, sent, events, solved, post };
  }

  it("stores the message encrypted; only the contact key opens it, the registrations key does not", async () => {
    const t = contactSetup();
    const res = await t.post("contact/", { ...message, altcha: await t.solved() });
    expect(res.status).toBe(200);
    const row = t.store.messages[0]!;
    expect(row.topic).toBe("accessibility");
    expect(row.sealed.toString("utf8")).not.toContain("Pavardenis");
    const opened = JSON.parse(open(parsePrivateKey(contactKeys.privateKey), row.sealed)) as Record<
      string,
      string
    >;
    // Line breaks survive, runs of blank lines and spaces are tidied, markup is kept as plain text.
    expect(opened.message).toBe("Pirma eilutė.\n\nAntra eilutė <b>su</b> ženklais.");
    expect(opened.email).toBe("vardenis@example.test");
    expect(() => open(parsePrivateKey(keys.privateKey), row.sealed)).toThrow();
  });

  it("sends a notice with the topic only, and logs nothing personal", async () => {
    const t = contactSetup();
    await t.post("contact/", { ...message, altcha: await t.solved() });
    expect(t.sent).toHaveLength(1);
    const all = JSON.stringify([t.sent, t.events]);
    expect(t.sent[0]!.to).toBe("info@example.test");
    for (const secret of ["Vardenis", "vardenis@example.test", "Pirma"]) expect(all).not.toContain(secret);
  });

  it("rejects an empty or oversized message and an unknown topic", async () => {
    const t = contactSetup();
    const altcha = await t.solved();
    const empty = await t.post("contact/", { ...message, message: "  \n ", altcha });
    expect(((await empty.json()) as { fields: unknown }).fields).toEqual({ message: "required" });
    const long = await t.post("contact/", { ...message, message: "a".repeat(4001), altcha });
    expect(((await long.json()) as { fields: unknown }).fields).toEqual({ message: "too_long" });
    const topic = await t.post("contact/", { ...message, topic: "sales", altcha });
    expect(topic.status).toBe(422);
    expect(t.store.messages).toHaveLength(0);
  });

  it("is switched off, and stores nothing, until a key and a retention period are set", async () => {
    const t = setup();
    const res = await t.post("contact/", { ...message, altcha: await t.solved() });
    expect(res.status).toBe(503);
    expect(t.store.messages).toHaveLength(0);
    expect(() =>
      loadConfig({
        FORMS_ALLOWED_ORIGINS: ORIGIN,
        FORMS_SITE_ORIGIN: ORIGIN,
        FORMS_DATABASE_URL: "unused",
        FORMS_ALTCHA_HMAC_KEY: "test-key-test-key-test-key-test-key",
        FORMS_REGISTRATION_PUBLIC_KEY: keys.publicKey,
        FORMS_REGISTRATION_RETENTION_DAYS: "30",
        FORMS_CONTACT_PUBLIC_KEY: contactKeys.publicKey,
      }),
    ).toThrow(/FORMS_CONTACT_RETENTION_DAYS/);
  });
});

describe("service rating", () => {
  it("counts a vote and keeps nothing else", async () => {
    const t = setup();
    const yes = await t.post("rating/", { service: "services", helpful: "yes", altcha: await t.solved() });
    expect(yes.status).toBe(200);
    await t.post("rating/", { service: "services", helpful: "no", altcha: await t.solved() });
    await t.post("rating/", { service: "services", helpful: "yes", altcha: await t.solved() });
    expect([...t.store.ratings]).toEqual([
      ["services:yes", 2],
      ["services:no", 1],
    ]);
  });

  it("refuses services the site does not describe, free text and a reused solution", async () => {
    const t = setup();
    const altcha = await t.solved();
    expect((await t.post("rating/", { service: "invented", helpful: "yes", altcha })).status).toBe(422);
    expect((await t.post("rating/", { service: "services", helpful: "maybe", altcha })).status).toBe(422);
    const withText = await t.post("rating/", {
      service: "services",
      helpful: "yes",
      comment: "hello",
      altcha,
    });
    expect(withText.status).toBe(422);
    expect((await t.post("rating/", { service: "services", helpful: "yes", altcha })).status).toBe(200);
    expect((await t.post("rating/", { service: "services", helpful: "yes", altcha })).status).toBe(400);
    expect(t.store.ratings.get("services:yes")).toBe(1);
  });

  it("limits how often one address can vote", async () => {
    const t = setup();
    const codes: number[] = [];
    for (let i = 0; i < 6; i++)
      codes.push(
        (await t.post("rating/", { service: "services", helpful: "yes", altcha: await t.solved() })).status,
      );
    expect(codes).toEqual([200, 200, 200, 200, 200, 429]);
  });
});
