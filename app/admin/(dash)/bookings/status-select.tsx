"use client";

import { useRef } from "react";
import { useFormStatus } from "react-dom";
import type { BookingStatus } from "@/lib/admin/records";
import { updateBookingStatus } from "./actions";

const LABELS: Record<BookingStatus, string> = { new: "New", contacted: "Contacted", booked: "Booked", closed: "Closed" };

/** Saves as soon as a new status is picked. */
export function StatusSelect({ id, status, label }: { id: string; status: BookingStatus; label: string }) {
  const formRef = useRef<HTMLFormElement>(null);
  return (
    <form ref={formRef} action={updateBookingStatus}>
      <input type="hidden" name="id" value={id} />
      <Select status={status} label={label} onPick={() => formRef.current?.requestSubmit()} />
    </form>
  );
}

function Select({ status, label, onPick }: { status: BookingStatus; label: string; onPick: () => void }) {
  const { pending } = useFormStatus();
  return (
    <select
      name="status"
      aria-label={label}
      defaultValue={status}
      disabled={pending}
      onChange={onPick}
      className="min-h-10 rounded-full border border-rule-2 bg-white pl-4 pr-9 text-sm font-medium appearance-none bg-[length:12px] bg-[right_0.9rem_center] bg-no-repeat disabled:opacity-60"
      style={{ backgroundImage: "var(--select-chevron)" }}
    >
      {Object.entries(LABELS).map(([value, text]) => (
        <option key={value} value={value}>
          {text}
        </option>
      ))}
    </select>
  );
}
