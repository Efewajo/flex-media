import { BookingProvider } from "@/components/site/booking/booking-provider";
import { getCategories } from "@/lib/data";
import { LogoIntro } from "@/components/site/logo-intro";

export default async function SiteLayout({ children }: LayoutProps<"/">) {
  const categories = await getCategories();
  return (
    <>
      <LogoIntro />
      <BookingProvider services={categories.map((c) => ({ slug: c.slug, name: c.name }))}>{children}</BookingProvider>
    </>
  );
}
