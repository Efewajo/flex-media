import { site } from "@/lib/site";
import { BrandWordmark } from "./brand-wordmark";
import { CyclingWord } from "./cycling-word";
import { IntroText } from "./intro-text";

/** FLEX MEDIA in gradient letters, with the welcome paragraph and its cycling word. */
export function Intro() {
  const [before, after = ""] = site.welcome.split("{word}");
  return (
    <section aria-label="Welcome" className="container relative z-[1] grid justify-items-center gap-7 pb-[var(--section-gap-s)] pt-[calc(var(--section-gap-s)+3rem)] md:gap-9">
      <BrandWordmark text={site.name.toUpperCase()} />
      <IntroText>
        {before}
        <CyclingWord words={site.cyclingWords} />
        {after}
      </IntroText>
    </section>
  );
}
