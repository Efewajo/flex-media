import { Suspense } from "react";
import Link from "next/link";
import { Mail, Trash2 } from "lucide-react";
import { requireAdmin } from "@/lib/admin/auth";
import { BOOKING_STATUSES, bookingCounts, listBookings, whatsappNumber, type BookingStatus } from "@/lib/admin/records";
import { formatDate } from "@/lib/format";
import { Card, Empty, Loading, PageHeader } from "@/components/admin/ui";
import { ConfirmSubmit } from "@/components/admin/form-bits";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";
import { pillClass } from "@/components/ui/pill";
import { deleteBookingAction } from "./actions";
import { StatusSelect } from "./status-select";

export const metadata = { title: "Bookings" };

const TABS: { value: BookingStatus | "all"; label: string }[] = [
  { value: "new", label: "New" },
  { value: "contacted", label: "Contacted" },
  { value: "booked", label: "Booked" },
  { value: "closed", label: "Closed" },
  { value: "all", label: "All" },
];

export default function BookingsPage({ searchParams }: PageProps<"/admin/bookings">) {
  return (
    <>
      <PageHeader title="Booking requests" description="Sent from the Book form on the site. Message the client, then move the request along." />
      <Suspense fallback={<Loading />}>
        <Bookings searchParams={searchParams} />
      </Suspense>
    </>
  );
}

const sentAt = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Africa/Lagos" });

async function Bookings({ searchParams }: { searchParams: PageProps<"/admin/bookings">["searchParams"] }) {
  await requireAdmin();
  const raw = (await searchParams).status;
  const tab = (TABS.find((t) => t.value === raw)?.value ?? "new") as BookingStatus | "all";
  const [bookings, counts] = await Promise.all([listBookings(tab === "all" ? undefined : tab), bookingCounts()]);
  const total = BOOKING_STATUSES.reduce((n, s) => n + counts[s], 0);

  return (
    <div className="grid gap-5">
      <nav aria-label="Filter by status" className="flex flex-wrap gap-1.5">
        {TABS.map((t) => {
          const count = t.value === "all" ? total : counts[t.value];
          const current = t.value === tab;
          return (
            <Link
              key={t.value}
              href={t.value === "new" ? "/admin/bookings" : `/admin/bookings?status=${t.value}`}
              aria-current={current ? "page" : undefined}
              className={`inline-flex min-h-10 items-center gap-2 rounded-full px-4 text-sm font-medium ${current ? "bg-ink text-white" : "bg-white text-ink-2 hover:bg-paper-2"}`}
            >
              {t.label} <span className={`num text-xs ${current ? "text-white/75" : "text-muted"}`}>{count}</span>
            </Link>
          );
        })}
      </nav>

      {bookings.length === 0 ? (
        <Empty>{tab === "new" ? "No new requests. They'll appear here when someone uses the Book form." : "Nothing here."}</Empty>
      ) : (
        <ul className="grid gap-4">
          {bookings.map((b) => (
            <li key={b.id}>
              <Card>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="grid gap-1">
                    <p className="text-lg font-medium">{b.name}</p>
                    <p className="text-sm text-muted">
                      {b.service} · sent {sentAt.format(new Date(b.createdAt))}
                    </p>
                  </div>
                  <StatusSelect id={b.id} status={b.status} label={`Status for ${b.name}`} />
                </div>
                <dl className="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[auto_1fr]">
                  <dt className="text-muted">Shoot date</dt>
                  <dd>{b.shootDate ? formatDate(b.shootDate) : "Not given"}</dd>
                  <dt className="text-muted">Location</dt>
                  <dd>{b.location ?? "Not given"}</dd>
                  <dt className="text-muted">WhatsApp</dt>
                  <dd className="num">{b.whatsapp}</dd>
                  {b.email ? (
                    <>
                      <dt className="text-muted">Email</dt>
                      <dd className="break-all">{b.email}</dd>
                    </>
                  ) : null}
                  {b.notes ? (
                    <>
                      <dt className="text-muted">Notes</dt>
                      <dd className="whitespace-pre-wrap">{b.notes}</dd>
                    </>
                  ) : null}
                </dl>
                <div className="mt-5 flex flex-wrap items-center gap-2">
                  <a
                    href={`https://wa.me/${whatsappNumber(b.whatsapp)}?text=${encodeURIComponent(`Hi ${b.name.split(" ")[0]}, this is Flex Media about your ${b.service.toLowerCase()} booking request.`)}`}
                    target="_blank"
                    rel="noreferrer"
                    className={pillClass("whatsapp", "min-h-10 px-4")}
                  >
                    <WhatsAppIcon className="size-4" /> Message on WhatsApp
                  </a>
                  {b.email ? (
                    <a href={`mailto:${b.email}?subject=${encodeURIComponent(`Your ${b.service} booking with Flex Media`)}`} className={pillClass("outline", "min-h-10 px-4")}>
                      <Mail aria-hidden className="size-4" /> Email
                    </a>
                  ) : null}
                  <form action={deleteBookingAction} className="ml-auto">
                    <input type="hidden" name="id" value={b.id} />
                    <ConfirmSubmit>
                      <Trash2 aria-hidden className="size-4" /> Delete
                    </ConfirmSubmit>
                  </form>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
