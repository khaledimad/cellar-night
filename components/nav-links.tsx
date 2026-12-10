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

// The chat, one tap away on every page except the chat itself. It sits on the
// left because every Follow, Book and star button is on the right.
export function AskButton() {
  const pathname = usePathname();
  if (pathname?.startsWith("/ask")) return null;
  return (
    <Link
      href="/ask"
      aria-label="Ask the Cellar"
      title="Ask the Cellar"
      className="fixed bottom-4 left-3 z-30 flex h-12 w-12 items-center justify-center rounded-full bg-ink text-white shadow-lg shadow-black/25"
    >
      <svg aria-hidden viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor">
        <path d="M12 3C6.9 3 3 6.5 3 10.9c0 2.4 1.2 4.500 3.100 5.900L5.300 21l4.200-2.300c.8.200 1.600.300 2.500.300 5.100 0 9-3.500 9-7.900S17.100 3 12 3z" />
      </svg>
    </Link>
  );
}
