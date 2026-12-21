import "server-only";
import { refresh, updateTag } from "next/cache";
import { TAGS } from "@/lib/data";

/** After a portfolio change: the public site shows it on the next visit. */
export function refreshPortfolio() {
  updateTag(TAGS.portfolio);
}

/** After a review change. */
export function refreshReviews() {
  updateTag(TAGS.reviews);
}

/** After a change only the dashboard shows (galleries, bookings). */
export function refreshAdmin() {
  refresh();
}
