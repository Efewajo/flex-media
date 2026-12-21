"use server";

import { requireAdmin } from "@/lib/admin/auth";
import { BOOKING_STATUSES, deleteBooking, setBookingStatus, type BookingStatus } from "@/lib/admin/records";
import { refreshAdmin } from "@/lib/admin/refresh";

const UUID = /^[0-9a-f-]{36}$/;

export async function updateBookingStatus(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "") as BookingStatus;
  if (!UUID.test(id) || !BOOKING_STATUSES.includes(status)) return;
  await setBookingStatus(id, status);
  refreshAdmin();
}

export async function deleteBookingAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!UUID.test(id)) return;
  await deleteBooking(id);
  refreshAdmin();
}
