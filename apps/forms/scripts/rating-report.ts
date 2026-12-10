import pg from "pg";

/**
 * Prints how each service description was rated, as CSV, by month:
 *   FORMS_READER_DATABASE_URL=... pnpm rating-report > ratings.csv
 * Contains no personal data: the database holds only counts per day.
 */
const url = process.env.FORMS_READER_DATABASE_URL;
if (!url) {
  console.error("Usage: FORMS_READER_DATABASE_URL=... rating-report");
  process.exit(2);
}
const client = new pg.Client({ connectionString: url });
await client.connect();
const { rows } = await client.query<{ service: string; month: string; yes: string; no: string }>(
  `SELECT service, to_char(day, 'YYYY-MM') AS month,
          sum(votes) FILTER (WHERE helpful) AS yes, sum(votes) FILTER (WHERE NOT helpful) AS no
     FROM forms.service_rating GROUP BY 1, 2 ORDER BY 1, 2`,
);
await client.end();
console.log("service,month,useful,notUseful");
for (const r of rows) console.log([r.service, r.month, r.yes ?? 0, r.no ?? 0].join(","));
