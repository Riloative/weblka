import { readFileSync } from "node:fs";
import { join } from "node:path";
import pg from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PgStore } from "./store.js";

// Runs only when a throwaway PostgreSQL is supplied (CI does; see .github/workflows/ci.yml).
const url = process.env.FORMS_TEST_DATABASE_URL;

describe.skipIf(!url)("PostgreSQL store and privileges", () => {
  let owner: pg.Pool;
  let api: pg.Pool;
  let reader: pg.Pool;
  let store: PgStore;
  const hash = (n: number) => Buffer.alloc(32, n);

  beforeAll(async () => {
    owner = new pg.Pool({ connectionString: url, max: 1 });
    await owner.query("DROP SCHEMA IF EXISTS forms CASCADE");
    await owner.query(readFileSync(join(import.meta.dirname, "../sql/001_init.sql"), "utf8"));
    // Running the migration twice must be harmless.
    await owner.query(readFileSync(join(import.meta.dirname, "../sql/001_init.sql"), "utf8"));
    api = new pg.Pool({ connectionString: url, max: 1, options: "-c role=forms_api" });
    reader = new pg.Pool({ connectionString: url, max: 1, options: "-c role=forms_reader" });
    store = new PgStore(api);
  });
  afterAll(async () => {
    await Promise.all([owner?.end(), api?.end(), reader?.end()]);
  });

  it("the API role can add a registration but cannot read, change or delete anything", async () => {
    await store.addRegistration({ locale: "lt", sealed: Buffer.from("sealed-bytes"), retentionDays: 30 });
    await expect(api.query("SELECT * FROM forms.registration")).rejects.toThrow(/permission denied/);
    await expect(api.query("DELETE FROM forms.registration")).rejects.toThrow(/permission denied/);
    await expect(api.query("UPDATE forms.registration SET locale = 'en'")).rejects.toThrow(
      /permission denied/,
    );
    await expect(api.query("SELECT * FROM forms.newsletter_subscription")).rejects.toThrow(
      /permission denied/,
    );
    await expect(
      api.query("INSERT INTO forms.registration (locale, sealed, delete_after) VALUES ('lt', '', now())"),
    ).rejects.toThrow(/permission denied/);
  });

  it("the reader role can read registrations only", async () => {
    const res = await reader.query<{ sealed: Buffer; days: number }>(
      "SELECT sealed, round(extract(epoch FROM delete_after - created_at) / 86400)::int AS days FROM forms.registration",
    );
    expect(res.rows).toHaveLength(1);
    expect(res.rows[0]!.sealed.toString()).toBe("sealed-bytes");
    expect(res.rows[0]!.days).toBe(30);
    await expect(reader.query("SELECT * FROM forms.newsletter_subscription")).rejects.toThrow(
      /permission denied/,
    );
    await expect(reader.query("DELETE FROM forms.registration")).rejects.toThrow(/permission denied/);
    await expect(reader.query("SELECT forms.purge_expired()")).rejects.toThrow(/permission denied/);
  });

  it("confirms a newsletter request once, by token, ignoring letter case of the address", async () => {
    await store.addNewsletterRequest({
      email: "A@example.test",
      lists: ["readers"],
      locale: "lt",
      tokenHash: hash(1),
      pendingDays: 7,
    });
    // The same person asks again before confirming: the newest request replaces the old one.
    await store.addNewsletterRequest({
      email: "a@example.test",
      lists: ["alumni"],
      locale: "en",
      tokenHash: hash(2),
      pendingDays: 7,
    });
    expect(await store.confirmNewsletter(hash(1))).toBe(false);
    expect(await store.confirmNewsletter(hash(2))).toBe(true);
    // A confirmed subscriber adds a list: they keep what they had.
    await store.addNewsletterRequest({
      email: "a@example.test",
      lists: ["applicants"],
      locale: "en",
      tokenHash: hash(3),
      pendingDays: 7,
    });
    const res = await owner.query<{ lists: string[]; confirmed: boolean; delete_after: Date | null }>(
      "SELECT lists, confirmed_at IS NOT NULL AS confirmed, delete_after FROM forms.newsletter_subscription",
    );
    expect(res.rows).toHaveLength(1);
    expect(res.rows[0]!.confirmed).toBe(true);
    expect(res.rows[0]!.delete_after).toBeNull();
    expect([...res.rows[0]!.lists].sort()).toEqual(["alumni", "applicants"]);
  });

  it("rejects list names outside the three known lists", async () => {
    await expect(
      store.addNewsletterRequest({
        email: "b@example.test",
        lists: ["staff"],
        locale: "lt",
        tokenHash: hash(4),
        pendingDays: 7,
      }),
    ).rejects.toThrow(/check constraint/);
  });

  it("purges expired registrations and unconfirmed requests, and nothing else", async () => {
    await store.addNewsletterRequest({
      email: "c@example.test",
      lists: ["readers"],
      locale: "lt",
      tokenHash: hash(5),
      pendingDays: 7,
    });
    expect(await store.purgeExpired()).toBe(0);
    await owner.query("UPDATE forms.registration SET delete_after = now() - interval '1 minute'");
    await owner.query(
      "UPDATE forms.newsletter_subscription SET delete_after = now() - interval '1 minute' WHERE confirmed_at IS NULL",
    );
    expect(await store.confirmNewsletter(hash(5))).toBe(false);
    expect(await store.purgeExpired()).toBe(2);
    const left = await owner.query("SELECT email FROM forms.newsletter_subscription");
    expect(left.rows).toEqual([{ email: "A@example.test" }]);
  });

  it("contact messages: the API role can add but not read; the reader can read; expired ones are purged", async () => {
    await store.addContactMessage({
      locale: "lt",
      topic: "general",
      sealed: Buffer.from("x"),
      retentionDays: 30,
    });
    await expect(api.query("SELECT * FROM forms.contact_message")).rejects.toThrow(/permission denied/);
    await expect(api.query("DELETE FROM forms.contact_message")).rejects.toThrow(/permission denied/);
    expect((await reader.query("SELECT topic FROM forms.contact_message")).rows).toEqual([
      { topic: "general" },
    ]);
    await expect(
      store.addContactMessage({ locale: "lt", topic: "sales", sealed: Buffer.from("x"), retentionDays: 30 }),
    ).rejects.toThrow();
    await owner.query("UPDATE forms.contact_message SET delete_after = now() - interval '1 minute'");
    expect(await store.purgeExpired()).toBe(1);
    expect((await reader.query("SELECT 1 FROM forms.contact_message")).rowCount).toBe(0);
  });

  it("ratings are counted per day, and the API role cannot read or change the counts", async () => {
    await store.addRating({ service: "services", helpful: true });
    await store.addRating({ service: "services", helpful: true });
    await store.addRating({ service: "services", helpful: false });
    await expect(api.query("SELECT * FROM forms.service_rating")).rejects.toThrow(/permission denied/);
    await expect(api.query("UPDATE forms.service_rating SET votes = 1000")).rejects.toThrow(
      /permission denied/,
    );
    const { rows } = await reader.query("SELECT helpful, votes FROM forms.service_rating ORDER BY helpful");
    expect(rows).toEqual([
      { helpful: false, votes: 1 },
      { helpful: true, votes: 2 },
    ]);
    await expect(store.addRating({ service: "Not A Slug", helpful: true })).rejects.toThrow();
  });
});
