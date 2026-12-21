"use client";

import { useRef, useState, useTransition, type FormEvent } from "react";
import { AnimatePresence, m } from "motion/react";
import { Field, Input, inputClass } from "@/components/ui/field";
import { pillClass } from "@/components/ui/pill";
import { smoothEase } from "@/components/motion/motion-provider";
import { requestBooking } from "@/app/(site)/actions";

export type ServiceOption = { slug: string; name: string };

type Details = { name: string; whatsapp: string; email: string };

const STEPS = ["Your details", "Booking details"] as const;

/**
 * The booking form inside the modal: two steps, then a confirmation.
 * Sends the request to the server, which saves it for the admin dashboard.
 */
export function BookingSteps({
  services,
  defaultService,
  onDone,
}: {
  services: ServiceOption[];
  defaultService: string;
  onDone: () => void;
}) {
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(1);
  const [details, setDetails] = useState<Details>({ name: "", whatsapp: "", email: "" });
  const [sent, setSent] = useState<{ firstName: string; service: string } | null>(null);
  const [error, setError] = useState("");
  const [sending, startSending] = useTransition();
  const headingRef = useRef<HTMLHeadingElement>(null);

  function check(form: HTMLFormElement, message: string) {
    if (form.checkValidity()) {
      setError("");
      return true;
    }
    for (const el of Array.from(form.elements) as HTMLInputElement[]) {
      if (el.name) el.setAttribute("aria-invalid", String(!el.validity.valid));
    }
    setError(message);
    (form.querySelector(":invalid") as HTMLElement | null)?.focus();
    return false;
  }

  // Clear a field's error state as soon as its value becomes valid.
  function revalidate(event: FormEvent<HTMLFormElement>) {
    const el = event.target as HTMLInputElement;
    if (el.getAttribute("aria-invalid") === "true" && el.validity.valid) el.removeAttribute("aria-invalid");
    if (error && event.currentTarget.checkValidity()) setError("");
  }

  function submitDetails(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!check(form, "Please add your name and a WhatsApp number we can reach. Check the email if you added one.")) return;
    const data = new FormData(form);
    setDetails({ name: String(data.get("name")).trim(), whatsapp: String(data.get("whatsapp")), email: String(data.get("email") ?? "") });
    setDirection(1);
    setStep(1);
  }

  function submitBooking(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!check(form, "Please choose the type of shoot.")) return;
    const data = new FormData(form);
    data.set("name", details.name);
    data.set("whatsapp", details.whatsapp);
    data.set("email", details.email);
    const service = services.find((s) => s.slug === data.get("service"))?.name ?? "";
    startSending(async () => {
      const result = await requestBooking(data).catch(() => ({
        ok: false as const,
        error: "We couldn't send your request just now. Please try again, or message us on WhatsApp.",
      }));
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setSent({ firstName: details.name.split(" ")[0], service });
      requestAnimationFrame(() => headingRef.current?.focus());
    });
  }

  if (sent) {
    return (
      <m.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.6, ease: smoothEase }}
        className="grid justify-items-center gap-5 px-6 pb-8 pt-12 text-center sm:px-10"
        role="status"
      >
        <Tick size={76} />
        <h2 id="booking-title" ref={headingRef} tabIndex={-1} className="text-2xl outline-none">
          Thanks, {sent.firstName}.
        </h2>
        <p className="max-w-[34ch] font-light text-ink-2">
          We have your request for {sent.service.toLowerCase()} and will message you on WhatsApp to confirm the details.
        </p>
        <button type="button" onClick={onDone} className={pillClass("grad", "mt-2 min-w-40")}>
          Done
        </button>
      </m.div>
    );
  }

  return (
    <div className="px-5 pb-6 pt-7 sm:px-9 sm:pb-9 sm:pt-9">
      <h2 id="booking-title" className="pr-10 text-[length:clamp(1.5rem,1.2vw+1.2rem,2rem)]">
        Book Flex Media
      </h2>
      <div aria-hidden className="mt-4 h-[2px] w-full rounded-full bg-[linear-gradient(90deg,var(--color-pill-a),var(--color-pill-b),transparent)]" />

      <ol className="mt-6 flex items-center gap-3" aria-label="Steps">
        {STEPS.map((label, i) => {
          const done = i < step;
          const current = i === step;
          return (
            <li key={label} className="flex items-center gap-3" aria-current={current ? "step" : undefined}>
              <span
                className={`relative grid size-8 place-items-center rounded-full text-sm font-medium transition-colors duration-[var(--dur-long)] ease-[var(--ease-smooth)] ${
                  done || current ? "bg-ink text-white" : "bg-paper-2 text-muted"
                }`}
              >
                <AnimatePresence mode="wait" initial={false}>
                  {done ? (
                    <m.span key="tick" initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }}>
                      <Tick size={16} plain />
                    </m.span>
                  ) : (
                    <m.span key="n" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ scale: 0.4, opacity: 0 }} className="num">
                      {i + 1}
                    </m.span>
                  )}
                </AnimatePresence>
                {done ? <span className="visually-hidden">(done)</span> : null}
              </span>
              <span className={`text-sm ${current ? "font-medium text-ink" : "text-muted"}`}>{label}</span>
              {i < STEPS.length - 1 ? (
                <span aria-hidden className="relative h-px w-8 overflow-hidden bg-rule sm:w-12">
                  <m.span className="absolute inset-0 origin-left bg-ink" initial={false} animate={{ scaleX: done ? 1 : 0 }} transition={{ duration: 0.6, ease: smoothEase }} />
                </span>
              ) : null}
            </li>
          );
        })}
      </ol>

      <div className="relative -mx-3 mt-4 overflow-hidden px-3 pb-3 pt-3">
        <AnimatePresence mode="wait" initial={false} custom={direction}>
          <m.div
            key={step}
            custom={direction}
            variants={{
              enter: (d: number) => ({ x: d * 48, opacity: 0 }),
              center: { x: 0, opacity: 1 },
              exit: (d: number) => ({ x: d * -48, opacity: 0 }),
            }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.45, ease: smoothEase }}
          >
            {step === 0 ? (
              <form noValidate onSubmit={submitDetails} onChange={revalidate} className="grid gap-5">
                <Field label="Full name" htmlFor="bk-name">
                  <Input id="bk-name" name="name" autoComplete="name" required defaultValue={details.name} data-autofocus />
                </Field>
                <Field label="WhatsApp number" htmlFor="bk-phone" hint="We'll reply here.">
                  <Input
                    id="bk-phone"
                    name="whatsapp"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="0801 234 5678"
                    pattern="[0-9+ ]{10,18}"
                    required
                    defaultValue={details.whatsapp}
                  />
                </Field>
                <Field label="Email" htmlFor="bk-email" optional>
                  <Input id="bk-email" name="email" type="email" autoComplete="email" defaultValue={details.email} />
                </Field>
                <FormError message={error} />
                <div className="flex justify-end">
                  <button type="submit" className={pillClass("grad", "min-w-36")}>
                    Continue
                  </button>
                </div>
              </form>
            ) : (
              <form noValidate onSubmit={submitBooking} onChange={revalidate} className="grid gap-5">
                <Field label="Service" htmlFor="bk-service">
                  <select
                    id="bk-service"
                    name="service"
                    required
                    defaultValue={defaultService}
                    data-autofocus
                    className={`${inputClass} appearance-none bg-[length:12px] bg-[right_1rem_center] bg-no-repeat`}
                    style={{ backgroundImage: "var(--select-chevron)" }}
                  >
                    <option value="" disabled>
                      Choose one
                    </option>
                    {services.map((s) => (
                      <option key={s.slug} value={s.slug}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </Field>
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Date" htmlFor="bk-date" optional>
                    <Input id="bk-date" name="date" type="date" />
                  </Field>
                  <Field label="Location" htmlFor="bk-location" optional>
                    <Input id="bk-location" name="location" autoComplete="address-level2" placeholder="Venue or area" />
                  </Field>
                </div>
                <Field label="Notes" htmlFor="bk-notes" optional>
                  <textarea id="bk-notes" name="notes" rows={3} className={`${inputClass} resize-y`} placeholder="Guests, hours, ideas you have" />
                </Field>
                {/* Hidden from people; bots that fill it in are ignored. */}
                <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
                  <label>
                    Company <input name="company" tabIndex={-1} autoComplete="off" />
                  </label>
                </div>
                <FormError message={error} />
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    disabled={sending}
                    onClick={() => {
                      setError("");
                      setDirection(-1);
                      setStep(0);
                    }}
                    className={pillClass("outline")}
                  >
                    Back
                  </button>
                  <button type="submit" disabled={sending} aria-busy={sending} className={pillClass("grad", "min-w-36")}>
                    {sending ? "Sending…" : "Send request"}
                  </button>
                </div>
              </form>
            )}
          </m.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

function FormError({ message }: { message: string }) {
  return (
    <p role="alert" className="min-h-0 text-sm text-error empty:hidden">
      {message}
    </p>
  );
}

/** A tick that draws itself. `plain` is the small white tick for the step circles. */
function Tick({ size, plain = false }: { size: number; plain?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 52 52" aria-hidden="true" className={plain ? "" : "text-ink"}>
      {plain ? null : (
        <m.circle
          cx="26"
          cy="26"
          r="24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.7, ease: smoothEase }}
        />
      )}
      <m.path
        d="M15 27 l7.5 7.5 L37 19"
        fill="none"
        stroke="currentColor"
        strokeWidth={plain ? 5 : 3}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.55, delay: plain ? 0.05 : 0.45, ease: smoothEase }}
      />
    </svg>
  );
}
