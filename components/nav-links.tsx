"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "My shows" },
  { href: "/lineups", label: "All lineups" },
];

function isActive(pathname: string | null, href: string) {
  if (pathname === null) return false;
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

// A visitor without an account has no My shows yet: that tab opens sign-up.
function NavRow({ pathname, visitor }: { pathname: string | null; visitor?: boolean }) {
  return (
    <nav aria-label="Pages" className="flex gap-2 pb-3 pt-2">
      {LINKS.map(({ href, label }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={visitor && href === "/" ? "/login" : href}
            aria-current={active ? "page" : undefined}
            className={`flex-1 rounded-full py-2.5 text-center text-[15px] font-bold transition-colors ${
              active ? "bg-brand text-white" : "bg-[#333] text-[#cfc8c1] hover:text-white"
            }`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

export function NavLinks({ visitor }: { visitor?: boolean }) {
  return <NavRow pathname={usePathname()} visitor={visitor} />;
}

// Shown while the current page is not known yet: same links, none marked.
export function NavLinksFallback() {
  return <NavRow pathname={null} />;
}
