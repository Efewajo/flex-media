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
 * scroll reveals start hidden. If the animation code hasn't arrived after 9s
 * (slow connection, blocked script), the mark is removed and everything shows.
 */
const motionScript = `(function(){try{var d=document.documentElement;if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;d.classList.add('motion-ok');setTimeout(function(){if(!window.__fmMotion)d.classList.remove('motion-ok')},9000)}catch(e){}})()`;

/**
 * Runs before first paint and decides whether the logo intro plays
 * (components/site/logo-intro.tsx): once per visit, only on the public site,
 * never with reduced motion. It also handles skipping (tap or any key) and ends
 * the intro on time even if the CSS animation doesn't run.
 *   data-logo-intro="play"  drawing the logo; the curtain lifts at 2.6s
 *   data-logo-intro="leave" lifting now (after a skip)
 * "fm:intro-reveal" fires when the curtain starts to lift; the attribute is
 * removed when it's gone.
 */
const introScript = `(function(){try{var d=document.documentElement,p=location.pathname;if(/^\\/(admin|g)(\\/|$)/.test(p))return;if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;try{if(sessionStorage.getItem('fm-intro'))return;sessionStorage.setItem('fm-intro','1')}catch(e){}d.setAttribute('data-logo-intro','play');var revealed=false,ended=false;function reveal(){if(revealed)return;revealed=true;window.dispatchEvent(new Event('fm:intro-reveal'))}function end(){if(ended)return;ended=true;reveal();d.removeAttribute('data-logo-intro');removeEventListener('pointerdown',skip,true);removeEventListener('keydown',skip,true);removeEventListener('wheel',skip,true)}function skip(){if(revealed)return;d.setAttribute('data-logo-intro','leave');reveal();setTimeout(end,850)}addEventListener('pointerdown',skip,true);addEventListener('keydown',skip,true);addEventListener('wheel',skip,{capture:true,passive:true});setTimeout(reveal,2600);setTimeout(end,3600)}catch(e){}})()`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-NG" data-scroll-behavior="smooth" className={`${archivo.variable} ${geist.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: motionScript }} />
        <script dangerouslySetInnerHTML={{ __html: introScript }} />
      </head>
      <body className="flex min-h-svh flex-col">
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
