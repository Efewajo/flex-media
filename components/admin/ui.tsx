import type { ReactNode } from "react";

/** Building blocks for admin pages. Plain and quick to read, in the site's grey palette. */

export function PageHeader({ title, description, action }: { title: string; description?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="grid gap-2">
        <h1 className="text-[length:clamp(1.75rem,1.6vw+1.25rem,2.5rem)]">{title}</h1>
        {description ? <p className="max-w-[60ch] text-ink-2">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function Card({ title, description, children, className = "" }: { title?: string; description?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-[22px] bg-white p-5 shadow-[var(--shadow-card)] sm:p-7 ${className}`}>
      {title ? <h2 className="text-lg">{title}</h2> : null}
      {description ? <p className="mt-1 text-sm text-muted">{description}</p> : null}
      <div className={title || description ? "mt-5" : ""}>{children}</div>
    </section>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-[18px] border border-dashed border-rule-2 px-5 py-10 text-center text-muted">{children}</p>;
}

export function Badge({ tone = "plain", children }: { tone?: "plain" | "good" | "warn" | "dark"; children: ReactNode }) {
  const tones = {
    plain: "bg-paper-2 text-ink-2",
    good: "bg-[#e3f1e6] text-[#1d5b2c]",
    warn: "bg-[#fbeed5] text-[#7a4b06]",
    dark: "bg-ink text-white",
  };
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${tones[tone]}`}>{children}</span>;
}

export function Loading({ label = "Loading" }: { label?: string }) {
  return (
    <div className="grid gap-4" aria-busy="true" aria-live="polite">
      <span className="visually-hidden">{label}</span>
      <div className="h-10 w-56 animate-pulse rounded-full bg-paper-2" />
      <div className="h-40 animate-pulse rounded-[22px] bg-white/70" />
      <div className="h-40 animate-pulse rounded-[22px] bg-white/70" />
    </div>
  );
}
