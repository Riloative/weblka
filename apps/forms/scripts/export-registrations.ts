import { readFileSync } from "node:fs";
import pg from "pg";
import { open, parsePrivateKey } from "../src/seal.js";

/**
 * Decrypts stored registrations and prints them as CSV. Run by admissions staff on an internal computer:
 *   FORMS_READER_DATABASE_URL=... pnpm export-registrations path/to/private-key.json > registrations.csv
 * Uses the read-only `forms_reader` database role. The output is personal data: handle it accordingly.
 */
const keyPath = process.argv[2];
const url = process.env.FORMS_READER_DATABASE_URL;
if (!keyPath || !url) {
  console.error("Usage: FORMS_READER_DATABASE_URL=... export-registrations <private-key-file>");
  process.exit(2);
}
const key = parsePrivateKey(readFileSync(keyPath, "utf8"));
const client = new pg.Client({ connectionString: url });
await client.connect();
const { rows } = await client.query<{ created_at: Date; delete_after: Date; locale: string; sealed: Buffer }>(
  "SELECT created_at, delete_after, locale, sealed FROM forms.registration ORDER BY created_at",
);
await client.end();

const COLUMNS = ["firstName", "lastName", "email", "phone", "town", "school"] as const;
// Quote every cell, and neutralise cells a spreadsheet would run as a formula.
const cell = (v: string) => `"${(/^[=+\-@\t\r]/.test(v) ? `'${v}` : v).replaceAll('"', '""')}"`;
console.log(["createdAt", "deleteAfter", "locale", ...COLUMNS].map(cell).join(","));
for (const row of rows) {
  const person = JSON.parse(open(key, row.sealed)) as Record<string, string>;
  console.log(
    [
      row.created_at.toISOString(),
      row.delete_after.toISOString(),
      row.locale,
      ...COLUMNS.map((c) => person[c] ?? ""),
    ]
      .map(cell)
      .join(","),
  );
}
