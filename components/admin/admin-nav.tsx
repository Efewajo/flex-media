"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/galleries", label: "Galleries" },
  { href: "/admin/portfolio", label: "Portfolio" },
  { href: "/admin/reviews", label: "Reviews" },
  { href: "/admin/bookings", label: "Bookings" },
];

/** The links, with the current page marked. */
export function AdminNav() {
  return <NavLinks path={usePathname()} />;
}

/** Plain links, also used while the current page is still being worked out. */
export function NavLinks({ path }: { path: string }) {
  return (
    <nav aria-label="Admin" className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1">
      {LINKS.map((link) => {
        const current = link.href === "/admin" ? path === "/admin" : path.startsWith(link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={current ? "page" : undefined}
            className={`inline-flex min-h-10 shrink-0 items-center rounded-full px-4 text-sm font-medium transition-colors ${
              current ? "bg-ink text-white" : "text-ink-2 hover:bg-white"
            }`}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
