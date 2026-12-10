import type { ServerProps } from "payload";
import { PAGE_ROUTES } from "../collections/Pages";
import { REVIEW_DAYS, reviewsDue } from "./review";

const NAMES = new Map<string, string>(PAGE_ROUTES.map((r) => [r.value, r.label]));

/**
 * Shown at the top of the CMS's first screen: the pages whose three-monthly review (Resolution No. 480) is overdue
 * or due soon. It reads only the "last reviewed" date editors set on each page; nothing is sent anywhere.
 */
export async function ReviewReminders({ payload, i18n }: ServerProps) {
  const { docs } = await payload.find({
    collection: "pages",
    depth: 0,
    draft: true,
    limit: 200,
    pagination: false,
    select: { route: true, reviewedAt: true },
  });
  const due = reviewsDue(docs, new Date());
  if (due.length === 0) return null;
  const lt = i18n.language !== "en";
  const base = payload.config.routes.admin;
  const when = (days: number | null, overdue: boolean) =>
    days === null
      ? lt
        ? "peržiūros data neįrašyta"
        : "no review date"
      : overdue
        ? lt
          ? `peržiūrėta prieš ${days} d. (terminas praėjo)`
          : `reviewed ${days} days ago (overdue)`
        : lt
          ? `peržiūrėta prieš ${days} d. (terminas artėja)`
          : `reviewed ${days} days ago (due soon)`;
  return (
    <section className="review-reminders" aria-labelledby="review-reminders-h">
      <h2 id="review-reminders-h">{lt ? "Puslapiai, kuriuos laikas peržiūrėti" : "Pages due for review"}</h2>
      <p>
        {lt
          ? `Nutarimas Nr. 480: informacija peržiūrima ne rečiau kaip kas ${REVIEW_DAYS} dienų. Peržiūrėję puslapį, įrašykite datą lauke „Paskutinį kartą peržiūrėta“.`
          : `Resolution No. 480: information is reviewed at least every ${REVIEW_DAYS} days. After reviewing a page, set its “Last reviewed” date.`}
      </p>
      <ul>
        {due.map((item) => (
          <li key={item.id}>
            <a href={`${base}/collections/pages/${item.id}`}>{NAMES.get(item.route) ?? item.route}</a>
            {": "}
            {when(item.days, item.overdue)}
          </li>
        ))}
      </ul>
    </section>
  );
}
