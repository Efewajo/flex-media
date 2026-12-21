import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

export type PillVariant = "grad" | "outline" | "light" | "ghost-night" | "whatsapp";

/** Rounded pill buttons. "grad" is the main call to action, with a slowly flowing gradient. */
export function pillClass(variant: PillVariant = "grad", extra = "") {
  return `pill pill-${variant} ${extra}`;
}

/** Leans gently towards the cursor on desktop (wired up by <ScrollEffects />). */
export function Magnetic({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <span data-magnetic="" className={`inline-flex ${className}`}>
      {children}
    </span>
  );
}

export function PillLink({
  variant = "grad",
  className = "",
  ...props
}: ComponentProps<typeof Link> & { variant?: PillVariant }) {
  return <Link className={pillClass(variant, className)} {...props} />;
}

export function Pill({ variant = "grad", className = "", ...props }: ComponentProps<"button"> & { variant?: PillVariant }) {
  return <button className={pillClass(variant, className)} {...props} />;
}
