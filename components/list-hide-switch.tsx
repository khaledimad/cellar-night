import Link from "next/link";

export function ListHideSwitch({ href, hide }: { href: string; hide: boolean }) {
  return (
    <Link
      href={href}
      role="switch"
      aria-checked={hide}
      className="flex w-fit items-center gap-2 py-1 text-sm text-muted"
    >
      <span
        className={`inline-flex h-5 w-9 items-center rounded-full p-0.5 ${
          hide ? "bg-brand" : "bg-[#d8cbbd]"
        }`}
      >
        <span
          className={`h-4 w-4 rounded-full bg-white transition-transform ${
            hide ? "translate-x-4" : ""
          }`}
        />
      </span>
      Hide sold-out shows
    </Link>
  );
}
