import "server-only";
import type { BookingInput, GalleryReviewInput } from "./data";
import { site } from "./site";
import { formatDate } from "./format";

/**
 * Emails Flex Media when a booking request comes in, through Resend
 * (resend.com). Set in .env.local and on the host:
 *   RESEND_API_KEY        the API key from resend.com → API Keys
 *   BOOKING_ALERT_EMAIL   where alerts go (defaults to the site email)
 *   BOOKING_ALERT_FROM    optional sender, once you've verified a domain in
 *                         Resend, e.g. "Flex Media <bookings@yourdomain.com>"
 * Without a verified domain, Resend only delivers to the email address you
 * signed up to Resend with, so sign up with the address you want alerts at.
 *
 * The request is already saved in the dashboard; this is just the alert, so a
 * failure is logged, not shown to the client.
 */

function escape(text: string) {
  return text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

function waNumber(raw: string) {
  const digits = raw.replace(/\D/g, "");
  return digits.startsWith("0") ? `234${digits.slice(1)}` : digits;
}

export async function sendBookingAlert(booking: BookingInput, origin: string) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return; // alerts not set up yet

  const to = process.env.BOOKING_ALERT_EMAIL || site.email;
  const from = process.env.BOOKING_ALERT_FROM || "Flex Media bookings <onboarding@resend.dev>";
  const firstName = booking.name.split(" ")[0];
  const whatsapp = `https://wa.me/${waNumber(booking.whatsapp)}?text=${encodeURIComponent(
    `Hi ${firstName}, this is Flex Media about your ${booking.service.toLowerCase()} booking request.`,
  )}`;

  const rows: [string, string | null][] = [
    ["Service", booking.service],
    ["Name", booking.name],
    ["WhatsApp", booking.whatsapp],
    ["Email", booking.email],
    ["Date", booking.shootDate ? formatDate(booking.shootDate) : null],
    ["Location", booking.location],
    ["Notes", booking.notes],
  ];
  const table = rows
    .filter(([, value]) => value)
    .map(
      ([label, value]) =>
        `<tr><td style="padding:6px 16px 6px 0;color:#5b5e64;vertical-align:top">${label}</td><td style="padding:6px 0;white-space:pre-wrap">${escape(value!)}</td></tr>`,
    )
    .join("");
  const button = (href: string, text: string, bg: string) =>
    `<a href="${href}" style="display:inline-block;margin:0 8px 8px 0;padding:12px 20px;border-radius:999px;background:${bg};color:#fff;text-decoration:none;font-weight:600">${text}</a>`;

  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;color:#16171a;line-height:1.5">
<h2 style="margin:0 0 12px">New booking request</h2>
<table style="border-collapse:collapse">${table}</table>
<p style="margin:20px 0 0">${button(whatsapp, "Reply on WhatsApp", "#1f7a45")}${button(`${origin}/admin/bookings`, "Open dashboard", "#16171a")}</p>
</div>`;

  const text = [
    "New booking request",
    ...rows.filter(([, v]) => v).map(([label, value]) => `${label}: ${value}`),
    "",
    `Reply on WhatsApp: ${whatsapp}`,
    `Dashboard: ${origin}/admin/bookings`,
  ].join("\n");

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: [to],
        subject: `New booking: ${booking.service} for ${booking.name}`,
        html,
        text,
        ...(booking.email ? { reply_to: booking.email } : {}),
      }),
    });
    if (!response.ok) console.error("Booking alert email failed:", response.status, await response.text());
  } catch (error) {
    console.error("Booking alert email failed:", error);
  }
}

/** Emails Flex Media when a client leaves a review from their gallery. Same settings as booking alerts. */
export async function sendReviewAlert(review: GalleryReviewInput & { eventName: string }, origin: string) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return;

  const to = process.env.BOOKING_ALERT_EMAIL || site.email;
  const from = process.env.BOOKING_ALERT_FROM || "Flex Media bookings <onboarding@resend.dev>";
  const stars = "★".repeat(review.rating) + "☆".repeat(5 - review.rating);
  const share = review.shareOk ? "Happy for it to be shown on the site." : "Asked NOT to be shown on the site.";

  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;color:#16171a;line-height:1.5">
<h2 style="margin:0 0 12px">New review from ${escape(review.clientName)}</h2>
<p style="margin:0 0 4px;color:#5b5e64">${escape(review.eventName)}</p>
<p style="margin:0 0 12px;font-size:20px;color:#b8860b">${stars}</p>
<p style="margin:0 0 12px;white-space:pre-wrap">“${escape(review.quote)}”</p>
<p style="margin:0 0 20px;color:#5b5e64">${share} It's hidden until you choose to show it.</p>
<a href="${origin}/admin/reviews" style="display:inline-block;padding:12px 20px;border-radius:999px;background:#16171a;color:#fff;text-decoration:none;font-weight:600">Open reviews</a>
</div>`;
  const text = [
    `New review from ${review.clientName} (${review.eventName})`,
    `${review.rating} out of 5 stars`,
    "",
    review.quote,
    "",
    share,
    `Reviews: ${origin}/admin/reviews`,
  ].join("\n");

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [to], subject: `New ${review.rating}-star review: ${review.eventName}`, html, text }),
    });
    if (!response.ok) console.error("Review alert email failed:", response.status, await response.text());
  } catch (error) {
    console.error("Review alert email failed:", error);
  }
}
