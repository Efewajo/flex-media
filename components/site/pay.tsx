"use client";

import { useState } from "react";
import { site, whatsappLink } from "@/lib/site";
import { MorphModal } from "@/components/motion/morph-modal";
import { MorphTrigger, findMorphTrigger } from "@/components/motion/morph-trigger";
import { pillClass } from "@/components/ui/pill";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";

/**
 * "Pay" outline pill that morphs open into a panel with bank transfer details.
 * The site never asks for card details. Details live in lib/site.ts.
 */
export function PayButton({ id = "pay", tone = "ink" }: { id?: string; tone?: "ink" | "night" }) {
  const [open, setOpen] = useState(false);
  const layoutId = `pay-${id}`;
  const rows = [
    { label: "Bank", value: site.payment.bankName },
    { label: "Account name", value: site.payment.accountName },
    { label: "Account number", value: site.payment.accountNumber },
  ];

  return (
    <>
      <MorphTrigger
        layoutId={layoutId}
        active={open}
        onOpen={() => setOpen(true)}
        className={pillClass(tone === "night" ? "ghost-night" : "outline", "min-h-10 px-5")}
        label="Pay: see payment details"
      >
        Pay
      </MorphTrigger>

      <MorphModal
        open={open}
        layoutId={layoutId}
        onClose={() => setOpen(false)}
        labelledBy={`${layoutId}-title`}
        returnTo={() => findMorphTrigger(layoutId)}
        className="max-w-[28rem]"
      >
        <div className="px-6 pb-7 pt-8 sm:px-8">
          <h2 id={`${layoutId}-title`} className="pr-10 text-2xl">
            Pay Flex Media
          </h2>
          <div aria-hidden className="mt-4 h-[2px] w-full rounded-full bg-[linear-gradient(90deg,var(--color-pill-a),var(--color-pill-b),transparent)]" />
          <p className="mt-5 font-light text-ink-2">Pay by bank transfer to the account below, then send us your proof of payment on WhatsApp.</p>

          <dl className="mt-6 grid gap-px overflow-hidden rounded-[var(--radius-card)] bg-rule">
            {rows.map((row) => (
              <div key={row.label} className="grid gap-0.5 bg-paper px-4 py-3">
                <dt className="text-xs text-muted">{row.label}</dt>
                <dd className="num font-medium">{row.value}</dd>
              </div>
            ))}
          </dl>

          <a
            href={whatsappLink("Hi Flex Media, here is my proof of payment.", site.payment.proofNumber)}
            target="_blank"
            rel="noreferrer"
            className={pillClass("whatsapp", "mt-6 w-full")}
          >
            <WhatsAppIcon />
            Send proof of payment
          </a>
          <p className="mt-3 text-center text-xs text-muted">We will never ask for your card details.</p>
        </div>
      </MorphModal>
    </>
  );
}
