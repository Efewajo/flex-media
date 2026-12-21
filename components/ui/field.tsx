import type { ComponentProps, ReactNode } from "react";

export const inputClass =
  "block min-h-12 w-full rounded-control border border-rule-2 bg-white px-4 py-3 text-md text-ink " +
  "placeholder:text-muted transition-[border-color,box-shadow] duration-[var(--dur-short)] ease-[var(--ease-smooth)] hover:border-ink " +
  "focus-visible:border-ink focus-visible:shadow-[0_0_0_4px_rgb(22_23_26/0.08)] focus-visible:outline-none " +
  "aria-[invalid=true]:border-error disabled:opacity-50";

export function Field({
  label,
  hint,
  htmlFor,
  optional,
  children,
}: {
  label: string;
  hint?: ReactNode;
  htmlFor: string;
  optional?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-2">
      <label htmlFor={htmlFor} className="text-sm font-medium">
        {label}
        {optional ? <span className="font-normal text-muted"> (optional)</span> : null}
      </label>
      {children}
      {hint ? <p className="text-sm text-muted">{hint}</p> : null}
    </div>
  );
}

export function Input(props: ComponentProps<"input">) {
  return <input {...props} className={`${inputClass} ${props.className ?? ""}`} />;
}
