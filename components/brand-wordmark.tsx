import Link from "next/link";
import { LaughMark } from "@/components/laugh-mark";

// The name in the header.
export function BrandWordmark() {
  return (
    <Link
      href="/"
      aria-label="Who's at the Cellar, home"
      className="flex items-center gap-2 text-lg font-extrabold tracking-tight"
    >
      <LaughMark />
      <span>
        Who&apos;s at the <span className="text-brand">Cellar</span>
      </span>
    </Link>
  );
}
