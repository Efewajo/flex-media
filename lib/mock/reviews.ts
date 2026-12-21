import type { Review } from "@/lib/types";

/**
 * Stand-in review cards. Replace them with real reviews, used with each
 * client's permission. Never invent names, quotes or ratings. While every card
 * is a placeholder, the overall rating stays hidden.
 */
const placeholder = (n: number): Review => ({
  id: `placeholder-${n}`,
  clientName: "Client name",
  rating: 0,
  quote: "Client review goes here. Ask a happy client if you can share their words.",
  tags: ["Tag", "Tag"],
  projectCount: null,
  clientSince: null,
  isPlaceholder: true,
});

export const reviews: Review[] = [1, 2, 3, 4, 5].map(placeholder);
