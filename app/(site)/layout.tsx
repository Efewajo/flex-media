import { BookingProvider } from "@/components/site/booking/booking-provider";
import { getCategories } from "@/lib/data";

export default async function SiteLayout({ children }: LayoutProps<"/">) {
  const categories = await getCategories();
  return <BookingProvider services={categories.map((c) => ({ slug: c.slug, name: c.name }))}>{children}</BookingProvider>;
}
