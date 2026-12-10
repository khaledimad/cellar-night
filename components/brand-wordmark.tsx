import Link from "next/link";
import { MicMark } from "@/components/brand-mark";

// The name in the header.
export function BrandWordmark() {
  return (
    <Link
      href="/"
      aria-label="Who's at the Cellar, home"
      className="flex items-center gap-2 text-lg font-extrabold tracking-tight"
    >
      <MicMark />
      <span>
        Who&apos;s at the <span className="font-marker text-[1.25em] font-normal leading-none tracking-normal text-brand">Cellar</span>
      </span>
    </Link>
  );
}
