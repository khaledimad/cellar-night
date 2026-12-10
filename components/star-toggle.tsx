import Link from "next/link";
import {
  starComedianAction,
  unstarComedianAction,
} from "@/app/actions/favourites";

// A star beside a name. Works as a plain form, no client code needed.
export function StarToggle({
  comedianId,
  name,
  starred,
}: {
  comedianId: number;
  name: string;
  starred: boolean;
}) {
  const action = (starred ? unstarComedianAction : starComedianAction).bind(
    null,
    comedianId,
  );
  return (
    <form action={action} className="shrink-0">
      <button
        type="submit"
        aria-label={starred ? `Stop following ${name}` : `Follow ${name}`}
        aria-pressed={starred}
        className={`flex h-11 w-11 items-center justify-center rounded-full text-2xl leading-none ${
          starred ? "text-gold" : "text-[#d8cbbd] hover:text-gold"
        }`}
      >
        ★
      </button>
    </form>
  );
}

// The star a visitor without an account sees: it opens sign-up and remembers
// who they wanted to follow.
export function StarSignUpLink({ comedianId, name }: { comedianId: number; name: string }) {
  return (
    <Link
      href={`/login?follow=${comedianId}`}
      prefetch={false}
      aria-label={`Follow ${name}`}
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-2xl leading-none text-[#d8cbbd] hover:text-gold"
    >
      ★
    </Link>
  );
}

// A Follow pill for lists where the action needs words.
export function FollowButton({
  comedianId,
  name,
}: {
  comedianId: number;
  name: string;
}) {
  return (
    <form action={starComedianAction.bind(null, comedianId)} className="shrink-0">
      <button
        type="submit"
        aria-label={`Follow ${name}`}
        className="rounded-full border-[1.5px] border-brand bg-card px-3 py-1.5 text-[13px] font-bold text-brand"
      >
        ☆ Follow
      </button>
    </form>
  );
}
