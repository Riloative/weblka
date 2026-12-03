import type pg from "pg";

export interface NewsletterRequest {
  email: string;
  lists: string[];
  locale: string;
  /** SHA-256 of the confirmation token. The token itself exists only in the email. */
  tokenHash: Buffer;
  pendingDays: number;
}

/** Everything the forms API may do to the database. Deliberately tiny: it can add, confirm and purge, never read. */
export interface Store {
  addRegistration(input: { locale: string; sealed: Buffer; retentionDays: number }): Promise<void>;
  addNewsletterRequest(input: NewsletterRequest): Promise<void>;
  confirmNewsletter(tokenHash: Buffer): Promise<boolean>;
  purgeExpired(): Promise<number>;
  ping(): Promise<void>;
}

/** For tests and local development only. */
export class MemoryStore implements Store {
  registrations: { locale: string; sealed: Buffer; deleteAfter: number }[] = [];
  newsletter = new Map<string, NewsletterRequest & { confirmed: boolean; deleteAfter: number }>();
  constructor(private now: () => number = Date.now) {}

  addRegistration(input: { locale: string; sealed: Buffer; retentionDays: number }): Promise<void> {
    this.registrations.push({ ...input, deleteAfter: this.now() + input.retentionDays * 86_400_000 });
    return Promise.resolve();
  }
  addNewsletterRequest(input: NewsletterRequest): Promise<void> {
    const key = input.email.toLowerCase();
    const old = this.newsletter.get(key);
    this.newsletter.set(key, {
      ...input,
      lists: [...new Set([...(old?.confirmed ? old.lists : []), ...input.lists])],
      confirmed: old?.confirmed ?? false,
      deleteAfter: this.now() + input.pendingDays * 86_400_000,
    });
    return Promise.resolve();
  }
  confirmNewsletter(tokenHash: Buffer): Promise<boolean> {
    for (const row of this.newsletter.values()) {
      if (row.tokenHash.equals(tokenHash) && row.deleteAfter > this.now()) {
        row.confirmed = true;
        return Promise.resolve(true);
      }
    }
    return Promise.resolve(false);
  }
  purgeExpired(): Promise<number> {
    const before = this.registrations.length + this.newsletter.size;
    this.registrations = this.registrations.filter((r) => r.deleteAfter > this.now());
    for (const [k, v] of this.newsletter)
      if (!v.confirmed && v.deleteAfter <= this.now()) this.newsletter.delete(k);
    return Promise.resolve(before - this.registrations.length - this.newsletter.size);
  }
  ping(): Promise<void> {
    return Promise.resolve();
  }
}

/**
 * PostgreSQL store. The database role used here has no table privileges at all: it may only execute the
 * functions created in sql/001_init.sql, so even with stolen credentials nobody can read or dump the tables.
 */
export class PgStore implements Store {
  constructor(private pool: pg.Pool) {}

  async addRegistration(input: { locale: string; sealed: Buffer; retentionDays: number }): Promise<void> {
    await this.pool.query("SELECT forms.add_registration($1, $2, $3)", [
      input.locale,
      input.sealed,
      input.retentionDays,
    ]);
  }
  async addNewsletterRequest(input: NewsletterRequest): Promise<void> {
    await this.pool.query("SELECT forms.add_newsletter_request($1, $2, $3, $4, $5)", [
      input.email,
      input.lists,
      input.locale,
      input.tokenHash,
      input.pendingDays,
    ]);
  }
  async confirmNewsletter(tokenHash: Buffer): Promise<boolean> {
    const res = await this.pool.query<{ ok: boolean }>("SELECT forms.confirm_newsletter($1) AS ok", [
      tokenHash,
    ]);
    return res.rows[0]?.ok === true;
  }
  async purgeExpired(): Promise<number> {
    const res = await this.pool.query<{ n: number }>("SELECT forms.purge_expired() AS n");
    return res.rows[0]?.n ?? 0;
  }
  async ping(): Promise<void> {
    await this.pool.query("SELECT 1");
  }
}
