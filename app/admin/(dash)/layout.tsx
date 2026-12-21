import { Suspense } from "react";
import Link from "next/link";
import { Logo } from "@/components/site/logo";
import { AdminNav, NavLinks } from "@/components/admin/admin-nav";
import { signOut } from "../actions";

/** The dashboard frame. Each page checks the signed-in admin itself (requireAdmin). */
export default function DashboardLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="min-h-svh bg-paper">
      <header className="sticky top-0 z-10 border-b border-rule bg-paper/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 sm:px-6">
          <Link href="/admin" className="flex items-center gap-3">
            <Logo height={32} />
            <span className="text-sm font-medium text-muted">Admin</span>
          </Link>
          <div className="order-3 w-full sm:order-none sm:w-auto sm:flex-1">
            <Suspense fallback={<NavLinks path="" />}>
              <AdminNav />
            </Suspense>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Link href="/" target="_blank" className="hidden min-h-10 items-center rounded-full px-4 text-sm text-ink-2 hover:bg-white sm:inline-flex">
              View site
            </Link>
            <form action={signOut}>
              <button type="submit" className="inline-flex min-h-10 items-center rounded-full border border-rule-2 px-4 text-sm font-medium hover:border-ink">
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 pb-24 pt-8 sm:px-6 sm:pt-10">{children}</main>
    </div>
  );
}
