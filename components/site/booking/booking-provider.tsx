"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { MorphModal } from "@/components/motion/morph-modal";
import { MorphTrigger, findMorphTrigger } from "@/components/motion/morph-trigger";
import { Magnetic, pillClass, type PillVariant } from "@/components/ui/pill";
import { BookingSteps, type ServiceOption } from "./booking-steps";

type BookingContextValue = {
  openBooking: (sourceId: string, service?: string) => void;
  isOpenFrom: (sourceId: string) => boolean;
};

const BookingContext = createContext<BookingContextValue | null>(null);

export function useBooking() {
  const ctx = useContext(BookingContext);
  if (!ctx) throw new Error("useBooking must be used inside <BookingProvider>.");
  return ctx;
}

/**
 * Holds the one booking modal for the site. Any <BookPill> opens it, and the
 * modal morphs out of the pill that was pressed.
 */
export function BookingProvider({ services, children }: { services: ServiceOption[]; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  // Kept after closing, so the modal can morph back into the right pill.
  const [source, setSource] = useState<{ id: string; service: string } | null>(null);
  const [session, setSession] = useState(0);

  const openBooking = useCallback((sourceId: string, service = "") => {
    setSource({ id: sourceId, service });
    setSession((n) => n + 1);
    setOpen(true);
  }, []);

  const value = useMemo<BookingContextValue>(
    () => ({ openBooking, isOpenFrom: (id) => open && source?.id === id }),
    [openBooking, open, source],
  );

  const layoutId = `book-${source?.id ?? "none"}`;

  return (
    <BookingContext.Provider value={value}>
      {children}
      <MorphModal
        open={open}
        layoutId={layoutId}
        onClose={() => setOpen(false)}
        labelledBy="booking-title"
        returnTo={() => findMorphTrigger(layoutId)}
        className="max-w-[34rem]"
      >
        <BookingSteps key={session} services={services} defaultService={source?.service ?? ""} onDone={() => setOpen(false)} />
      </MorphModal>
    </BookingContext.Provider>
  );
}

/** A "Book" pill. `id` must be unique on the page; `service` pre-selects the shoot type. */
export function BookPill({
  id,
  service,
  variant = "grad",
  className = "",
  children,
}: {
  id: string;
  service?: string;
  variant?: PillVariant;
  className?: string;
  children: ReactNode;
}) {
  const { openBooking, isOpenFrom } = useBooking();
  return (
    <Magnetic>
      <MorphTrigger
        layoutId={`book-${id}`}
        active={isOpenFrom(id)}
        onOpen={() => openBooking(id, service)}
        className={pillClass(variant, className)}
      >
        {children}
      </MorphTrigger>
    </Magnetic>
  );
}
