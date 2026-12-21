import type { CSSProperties } from "react";
import { LOGO_LETTERS, LOGO_MARK, LOGO_VIEWBOX } from "./logo-intro-paths";

/**
 * The opening: the Flex Media logo draws itself on a dark screen, fills in,
 * then the screen lifts like a curtain to show the site.
 *
 * It's pure CSS (app/globals.css, "Logo intro"), so it starts with the first
 * paint instead of waiting for JavaScript. The script in app/layout.tsx
 * (introScript) decides whether it plays: once per visit, never for visitors
 * who prefer reduced motion, never in the dashboard or client galleries. A tap
 * or any key skips it. When the curtain starts to lift, the page's own opening
 * animations begin (see afterIntro in components/motion/load-gsap.ts).
 */
export function LogoIntro() {
  return (
    <div className="logo-intro" aria-hidden="true">
      <svg viewBox={LOGO_VIEWBOX} className="logo-intro-art">
        {LOGO_MARK.map((d, i) => (
          <path key={`m${i}`} d={d} pathLength={1} className="logo-intro-mark" style={{ "--i": i } as CSSProperties} />
        ))}
        {LOGO_LETTERS.map((d, i) => (
          <path key={`l${i}`} d={d} pathLength={1} className="logo-intro-letter" style={{ "--i": i } as CSSProperties} />
        ))}
      </svg>
      <span className="logo-intro-skip">Tap to skip</span>
    </div>
  );
}
