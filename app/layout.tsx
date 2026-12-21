import type { Metadata, Viewport } from "next";
import { Archivo, Geist } from "next/font/google";
import { site } from "@/lib/site";
import { MotionProvider } from "@/components/motion/motion-provider";
import "./globals.css";

// Archivo is variable in weight and width: headings use it bold and stretched wide.
const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  axes: ["wdth"],
  display: "swap",
});

const geist = Geist({
  variable: "--font-geist",
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name} | Photography in ${site.city}`,
    template: `%s | ${site.name}`,
  },
  description: site.description,
  openGraph: { siteName: site.name, type: "website", locale: "en_NG" },
};

export const viewport: Viewport = {
  themeColor: "#f2f2f0",
};

/**
 * Runs before first paint. When the visitor allows motion, it marks the page so
 * scroll reveals start hidden. If the animation code hasn't arrived after 6s
 * (slow connection, blocked script), the mark is removed and everything shows.
 */
const motionScript = `(function(){try{var d=document.documentElement;if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;d.classList.add('motion-ok');setTimeout(function(){if(!window.__fmMotion)d.classList.remove('motion-ok')},6000)}catch(e){}})()`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-NG" data-scroll-behavior="smooth" className={`${archivo.variable} ${geist.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: motionScript }} />
      </head>
      <body className="flex min-h-svh flex-col">
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
