"use client";

import { useState } from "react";

const SIZES = {
  sm: "h-8 w-8 text-[11px]",
  md: "h-11 w-11 text-sm",
  lg: "h-14 w-14 text-base",
};

function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const first = words[0]?.[0] ?? "";
  const last = words.length > 1 ? words[words.length - 1][0] : "";
  return (first + last).toUpperCase();
}

// A comedian's round photo, or their initials when there is no photo.
export function Avatar({
  name,
  src,
  size = "md",
  ring = false,
  className = "",
}: {
  name: string;
  src: string | null;
  size?: keyof typeof SIZES;
  ring?: boolean;
  className?: string;
}) {
  const shape = `${SIZES[size]} shrink-0 rounded-full ${
    ring ? "border-[3px] border-white ring-2 ring-brand" : ""
  } ${className}`;
  // A photo address that no longer loads falls back to initials too.
  const [broken, setBroken] = useState(false);
  if (!src || broken) {
    return (
      <span
        aria-hidden
        className={`${shape} flex items-center justify-center bg-chip font-bold text-muted`}
      >
        {initials(name)}
      </span>
    );
  }
  return (
    // The photos live on the club's site at a fixed small size.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      loading="lazy"
      onError={() => setBroken(true)}
      className={`${shape} bg-chip object-cover`}
    />
  );
}
