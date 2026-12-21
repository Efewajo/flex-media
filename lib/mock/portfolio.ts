import type { Category, CategorySlug, Photo } from "@/lib/types";
import { makeSet } from "./make-photo";

// TODO: replace with Flex Media's own photos. Alt text must describe each real
// photo (who, what, where), e.g. "Bride and groom dancing under string lights".
const label: Record<CategorySlug, string> = {
  "weddings-events": "wedding and events",
  "portraits-fashion": "portrait and fashion",
  "convocation-graduation": "convocation and graduation",
  "corporate-product": "corporate and product",
};

const PER_CATEGORY = 24;

export const portfolio: Record<CategorySlug, Photo[]> = {
  "weddings-events": makeSet("fm-wed", PER_CATEGORY, (n) => `Placeholder for ${label["weddings-events"]} photo ${n}`),
  "portraits-fashion": makeSet("fm-por", PER_CATEGORY, (n) => `Placeholder for ${label["portraits-fashion"]} photo ${n}`),
  "convocation-graduation": makeSet("fm-con", PER_CATEGORY, (n) => `Placeholder for ${label["convocation-graduation"]} photo ${n}`),
  "corporate-product": makeSet("fm-cor", PER_CATEGORY, (n) => `Placeholder for ${label["corporate-product"]} photo ${n}`),
};

// TODO: confirm what each service includes and set prices (null = not shown yet).
// Cover and hover photos: pick portrait-shaped favourites, since the cards are portrait.
export const categories: Category[] = [
  {
    slug: "weddings-events",
    name: "Weddings & Events",
    intro: "Traditional and white weddings, engagements, birthdays and celebrations, from the first look to the last dance.",
    coverPhoto: portfolio["weddings-events"][0],
    hoverPhoto: portfolio["weddings-events"][2],
    service: {
      includes: ["Coverage for the hours you choose", "Every good frame, edited", "A private online gallery to view and download"],
      priceFromNaira: null,
    },
  },
  {
    slug: "portraits-fashion",
    name: "Portraits & Fashion",
    intro: "Personal portraits, birthday shoots, lookbooks and editorials, in studio or on location.",
    coverPhoto: portfolio["portraits-fashion"][0],
    hoverPhoto: portfolio["portraits-fashion"][5],
    service: {
      includes: ["Studio or location session", "Help with posing and styling", "Edited photos in a private gallery"],
      priceFromNaira: null,
    },
  },
  {
    slug: "convocation-graduation",
    name: "Convocation & Graduation",
    intro: "Convocation day, matriculation and graduation portraits, alone or with the people who got you there.",
    coverPhoto: portfolio["convocation-graduation"][0],
    hoverPhoto: portfolio["convocation-graduation"][2],
    service: {
      includes: ["Campus or studio session", "Solo, family and friends shots", "Edited photos in a private gallery"],
      priceFromNaira: null,
    },
  },
  {
    slug: "corporate-product",
    name: "Corporate & Product",
    intro: "Team headshots, company events, and product photos for your shop, menu or catalogue.",
    coverPhoto: portfolio["corporate-product"][0],
    hoverPhoto: portfolio["corporate-product"][5],
    service: {
      includes: ["Headshots, events or product sets", "Images sized for web and print", "Delivered in a private gallery"],
      priceFromNaira: null,
    },
  },
];
