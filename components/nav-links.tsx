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

function NavRow({ pathname }: { pathname: string | null }) {
  return (
    <nav aria-label="Pages" className="flex gap-2 pb-3 pt-2">
      {LINKS.map(({ href, label }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex-1 rounded-full py-2.5 text-center text-[15px] font-bold transition-colors ${
              active ? "bg-ink text-white" : "bg-chip text-muted hover:text-ink"
            }`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

export function NavLinks() {
  return <NavRow pathname={usePathname()} />;
}

// Shown while the current page is not known yet: same links, none marked.
export function NavLinksFallback() {
  return <NavRow pathname={null} />;
}

// The chat, one tap away on every page except the chat itself.
export function AskButton() {
  const pathname = usePathname();
  if (pathname?.startsWith("/ask")) return null;
  return (
    <Link
      href="/ask"
      className="fixed bottom-4 right-4 z-30 rounded-full bg-ink px-5 py-3 text-[15px] font-bold text-white shadow-lg shadow-black/25"
    >
      Ask the Cellar
    </Link>
  );
}
