import type { Metadata } from "next";

// Every /g/* page is private: never indexed, never cached by search engines.
// next.config.ts also sends an X-Robots-Tag header for the same paths.
export const metadata: Metadata = {
  title: "Your photos",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false, noimageindex: true },
  },
};

export default function GalleryLayout({ children }: LayoutProps<"/g">) {
  return children;
}
