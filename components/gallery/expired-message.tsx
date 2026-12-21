import { whatsappLink } from "@/lib/site";
import { pillClass } from "@/components/ui/pill";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";

export function ExpiredMessage({ eventName }: { eventName: string }) {
  return (
    <div className="grid gap-5">
      <p className="text-lg">This gallery has expired. Message us on WhatsApp.</p>
      <a
        href={whatsappLink(`Hi Flex Media, my gallery "${eventName}" has expired. Can you open it again?`)}
        target="_blank"
        rel="noreferrer"
        className={pillClass("whatsapp", "justify-self-start")}
      >
        <WhatsAppIcon />
        Message us on WhatsApp
      </a>
    </div>
  );
}
