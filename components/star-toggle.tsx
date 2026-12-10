import Link from "next/link";
import {
  setAlertsOnAction,
  starComedianAction,
  unstarComedianAction,
} from "@/app/actions/favourites";

export function BellIcon({ on, size = 18 }: { on: boolean; size?: number }) {
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 24 24" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9Z" />
      <path d="M10 20a2 2 0 0 0 4 0" />
    </svg>
  );
}

// A star and a bell beside a name. The star puts the comedian on your list;
// the bell means emails about them. Tapping the bell on someone you do not
// follow yet follows them with emails on. Plain forms, no client code.
export function StarToggle({
  comedianId,
  name,
  starred,
  alertsOn,
}: {
  comedianId: number;
  name: string;
  starred: boolean;
  alertsOn: boolean;
}) {
  const starAction = starred
    ? unstarComedianAction.bind(null, comedianId)
    : starComedianAction.bind(null, comedianId, false);
  const bellOn = starred && alertsOn;
  const bellAction = starred
    ? setAlertsOnAction.bind(null, comedianId, !alertsOn)
    : starComedianAction.bind(null, comedianId, true);
  return (
    <div className="flex shrink-0 items-center">
      <form action={starAction}>
        <button
          type="submit"
          aria-label={starred ? `Stop following ${name}` : `Follow ${name}`}
          aria-pressed={starred}
          className={`flex h-11 w-10 items-center justify-center rounded-full text-2xl leading-none ${
            starred ? "text-gold" : "text-[#d8cbbd] hover:text-gold"
          }`}
        >
          ★
        </button>
      </form>
      <form action={bellAction}>
        <button
          type="submit"
          aria-label={
            starred ? `Emails about ${name}` : `Follow ${name} and email me`
          }
          aria-pressed={bellOn}
          className={`flex h-11 w-10 items-center justify-center rounded-full ${
            bellOn ? "text-brand" : "text-[#d8cbbd] hover:text-brand"
          }`}
        >
          <BellIcon on={bellOn} size={20} />
        </button>
      </form>
    </div>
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

const PILL =
  "flex items-center gap-1 rounded-full border-[1.5px] border-brand px-2.5 py-1.5 text-[13px] font-bold";

// Two pills for lists where the action needs words: Follow puts the comedian
// on your list with no emails; Email me follows them with emails on.
export function FollowButton({
  comedianId,
  name,
}: {
  comedianId: number;
  name: string;
}) {
  return (
    <div className="flex shrink-0 flex-col items-stretch gap-1.5 min-[420px]:flex-row min-[420px]:items-center">
      <form action={starComedianAction.bind(null, comedianId, false)}>
        <button type="submit" aria-label={`Follow ${name}`} className={`${PILL} w-full justify-center bg-card text-brand`}>
          ☆ Follow
        </button>
      </form>
      <form action={starComedianAction.bind(null, comedianId, true)}>
        <button type="submit" aria-label={`Follow ${name} and email me`} className={`${PILL} w-full justify-center bg-brand text-white`}>
          <BellIcon on size={13} /> Email me
        </button>
      </form>
    </div>
  );
}
