import { Suspense } from "react";
import { randomInt } from "node:crypto";
import { requireAdmin } from "@/lib/admin/auth";
import { Card, Loading, PageHeader } from "@/components/admin/ui";
import { NewGalleryForm } from "./new-gallery-form";

export const metadata = { title: "New gallery" };

export default function NewGalleryPage() {
  return (
    <>
      <PageHeader title="New gallery" description="Add the details now; you'll upload photos on the next screen." />
      <Suspense fallback={<Loading />}>
        <Form />
      </Suspense>
    </>
  );
}

function isoDate(date: Date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(date);
}

async function Form() {
  await requireAdmin();
  const now = new Date();
  const pin = String(randomInt(0, 10000)).padStart(4, "0");
  const today = isoDate(now);
  const in60Days = isoDate(new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000));
  return (
    <Card className="max-w-2xl">
      <NewGalleryForm pin={pin} today={today} closes={in60Days} />
    </Card>
  );
}
