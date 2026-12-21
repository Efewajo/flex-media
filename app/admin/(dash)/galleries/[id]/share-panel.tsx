"use client";

import { useActionState } from "react";
import { Card } from "@/components/admin/ui";
import { Field, Input } from "@/components/ui/field";
import { CopyButton, FormMessage, SubmitButton } from "@/components/admin/form-bits";
import { pillClass } from "@/components/ui/pill";
import { setGalleryPin, type FormState } from "../actions";

/** The link, the PIN, and a ready-made message to send the client. */
export function SharePanel({ id, link, clientName, eventName, live }: { id: string; link: string; clientName: string; eventName: string; live: boolean }) {
  const [state, action] = useActionState<FormState, FormData>(setGalleryPin, {});
  const firstName = clientName.split(" ")[0];
  const message = [
    `Hi ${firstName}, your photos from ${eventName} are ready.`,
    `Open them here: ${link}`,
    `PIN: ${state.pin ?? "[the PIN you set]"}`,
    "You can view and download them for the next few weeks. — Flex Media",
  ].join("\n");

  return (
    <Card title="Share with the client" description={live ? undefined : "Make the gallery live first, or the link will show “not found”."}>
      <div className="grid gap-4">
        <div className="grid gap-2">
          <p className="text-sm font-medium">Link</p>
          <p className="break-all rounded-[12px] bg-paper px-3 py-2 font-mono text-xs">{link}</p>
          <CopyButton text={link} className="justify-self-start">
            Copy link
          </CopyButton>
        </div>

        <form action={action} className="grid gap-3 border-t border-rule pt-4">
          <input type="hidden" name="id" value={id} />
          <Field label="Set a new PIN" htmlFor="s-pin" hint="Only if the client lost it or you want to change it. The old PIN stops working.">
            <Input id="s-pin" name="pin" required inputMode="numeric" pattern="\d{4,8}" maxLength={8} className="num max-w-40 tracking-[0.2em]" />
          </Field>
          <FormMessage state={state} />
          <SubmitButton variant="outline" className="justify-self-start px-6">
            Save PIN
          </SubmitButton>
        </form>

        <div className="grid gap-2 border-t border-rule pt-4">
          <p className="text-sm font-medium">Message</p>
          <pre className="whitespace-pre-wrap rounded-[12px] bg-paper px-3 py-2 font-body text-sm">{message}</pre>
          <div className="flex flex-wrap gap-2">
            <CopyButton text={message}>Copy message</CopyButton>
            <a href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer" className={pillClass("whatsapp", "min-h-10 px-4")}>
              Send on WhatsApp
            </a>
          </div>
          {state.pin ? null : <p className="text-xs text-muted">Replace [the PIN you set] with the gallery&apos;s PIN, or set a new PIN above to fill it in.</p>}
        </div>
      </div>
    </Card>
  );
}
