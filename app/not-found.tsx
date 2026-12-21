import Link from "next/link";
import { Magnetic, PillLink } from "@/components/ui/pill";
import { MorphBlobs } from "@/components/motion/morph-blobs";
import { ScrollEffects } from "@/components/motion/scroll-effects";
import { Logo } from "@/components/site/logo";
import { whatsappLink } from "@/lib/site";

export default function NotFound() {
  return (
    <main className="drift-bg relative isolate grid min-h-svh flex-1 place-items-center overflow-hidden px-4 py-16">
      <MorphBlobs />
      <div className="relative z-[1] grid max-w-[40rem] justify-items-center gap-7 text-center">
        <Link href="/" aria-label="Flex Media, home" className="rounded-full p-1">
          <Logo height={44} />
        </Link>
        <p className="text-grad num font-display text-[length:clamp(6rem,22vw,13rem)] leading-none tracking-[-0.04em] [font-stretch:125%]" aria-hidden>
          404
        </p>
        <h1 className="text-[length:clamp(1.75rem,2vw+1.2rem,2.75rem)]">This page isn&apos;t here.</h1>
        <p className="max-w-[44ch] font-light text-ink-2">
          The link may be old or mistyped. If you were opening your photos, check the gallery link we sent, or{" "}
          <a href={whatsappLink("Hi Flex Media, my gallery link isn't working.")} target="_blank" rel="noreferrer" className="underline decoration-1 underline-offset-[0.2em]">
            message us on WhatsApp
          </a>
          .
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Magnetic>
            <PillLink href="/">Go to the home page</PillLink>
          </Magnetic>
          <PillLink href="/#categories" variant="outline">
            See our work
          </PillLink>
        </div>
      </div>
      <ScrollEffects />
    </main>
  );
}
