/**
 * Shared data shapes. These mirror the tables you will create in Supabase
 * later (categories, photos, galleries), and the URLs Cloudflare R2 will serve.
 */

export type Photo = {
  id: string;
  /** Describes what is in the picture, for screen readers. */
  alt: string;
  /** Pixel size of the original file. */
  width: number;
  height: number;
  /** Small image for grids (~600px long edge). */
  thumbUrl: string;
  /** Screen-size image for the lightbox (~2048px long edge). */
  webUrl: string;
  /** Full-quality original, for downloads. */
  originalUrl: string;
  webSizeBytes: number;
  originalSizeBytes: number;
  /** Tiny inline image shown while the photo loads (generate at upload time). */
  blurDataURL?: string;
};

export type CategorySlug =
  | "weddings-events"
  | "portraits-fashion"
  | "convocation-graduation"
  | "corporate-product";

export type Category = {
  slug: CategorySlug;
  name: string;
  /** One sentence for the category page. */
  intro: string;
  coverPhoto: Photo;
  /** Shown when the category card is hovered (desktop) or scrolled into view (phone). */
  hoverPhoto: Photo;
  service: {
    /** What a booking includes, one item per line. */
    includes: string[];
    /** Starting price in naira, or null while it is still a placeholder. */
    priceFromNaira: number | null;
  };
};

export type Gallery = {
  id: string;
  slug: string;
  clientName: string;
  eventName: string;
  /** ISO date, e.g. "2026-11-14". */
  eventDate: string;
  coverPhoto: Photo;
  photos: Photo[];
  /** ISO date-time after which the gallery closes. */
  expiresAt: string;
  /**
   * True once the client has sent their review. Until then downloads are
   * locked and the page gets no original-file links.
   */
  reviewed: boolean;
  /** Zip of every original. */
  zipUrl: string;
  zipSizeBytes: number;
  /** Zip of every web-size copy. */
  webZipUrl: string;
  webZipSizeBytes: number;
};

/** What the locked screen may show before the PIN is entered. Nothing else leaves the server. */
export type GalleryPreview = Pick<Gallery, "slug" | "eventName" | "eventDate" | "coverPhoto">;

/**
 * A client review. Only real reviews, used with the client's permission.
 * `isPlaceholder` marks the stand-in cards shown until real ones exist.
 */
export type Review = {
  id: string;
  clientName: string;
  /** 1 to 5. */
  rating: number;
  quote: string;
  /** Short chips such as "Fast delivery". */
  tags: string[];
  projectCount: number | null;
  /** ISO month, e.g. "2025-03". */
  clientSince: string | null;
  isPlaceholder?: boolean;
};
