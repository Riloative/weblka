/** Resolution No. 480, p. 15: published information is reviewed at least every three months. */
export const REVIEW_DAYS = 90;
/** How long before the deadline a page starts to be listed. */
export const WARN_DAYS = 14;

export interface ReviewedPage {
  id: number | string;
  route: string;
  reviewedAt?: string | null;
}
export interface ReviewItem {
  id: number | string;
  route: string;
  /** Days since the last review; null when the page has never been marked as reviewed. */
  days: number | null;
  overdue: boolean;
}

/** Pages whose review is overdue or due within two weeks: never-reviewed first, then the longest ago. */
export function reviewsDue(pages: ReviewedPage[], now: Date): ReviewItem[] {
  return pages
    .map((page) => {
      const at = page.reviewedAt ? new Date(page.reviewedAt).getTime() : Number.NaN;
      const days = Number.isNaN(at) ? null : Math.floor((now.getTime() - at) / 86_400_000);
      return { id: page.id, route: page.route, days, overdue: days === null || days >= REVIEW_DAYS };
    })
    .filter((item) => item.days === null || item.days >= REVIEW_DAYS - WARN_DAYS)
    .sort((a, b) => (b.days ?? Infinity) - (a.days ?? Infinity));
}
