import Link from "next/link";
import { MicMark } from "@/components/brand-mark";

// The name in the dark header, all in the marker font.
export function BrandWordmark() {
  return (
    <Link
      href="/"
      aria-label="Who's at the Cellar, home"
      className="flex items-center gap-2 whitespace-nowrap font-marker text-[17px] leading-none text-white min-[380px]:text-[21px]"
    >
      <MicMark tone="light" />
      <span>
        Who&apos;s at the <span className="text-[1.2em] text-brand-bright">Cellar</span>
      </span>
    </Link>
  );
}
