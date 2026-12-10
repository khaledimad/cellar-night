"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import {
  followByNameAction,
  listAllComediansAction,
  starComedianAction,
} from "@/app/actions/favourites";
import { Avatar } from "@/components/avatar";
import { BellIcon } from "@/components/star-toggle";
import { lastOnText, tidyCredits } from "@/components/format";
import { normalizeName } from "@/lib/names";

type Option = {
  id: number;
  name: string;
  nameNorm: string;
  headshotUrl: string | null;
  description: string | null;
  upcoming: number;
  played: number;
  lastOn: string | null;
};

const SECRET_NAME = "Super Secret Pop Up";
const MAX_ROWS = 40;

export function ComedianSearch({
  starredIds,
  secretStarred,
}: {
  starredIds: number[];
  secretStarred: boolean;
}) {
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [all, setAll] = useState<Option[] | null>(null);
  const [notice, setNotice] = useState("");
  // The comedian the notice is about; it goes away if they are unfollowed.
  const [noticeId, setNoticeId] = useState<number | null>(null);
  const [pending, startTransition] = useTransition();
  const box = useRef<HTMLDivElement>(null);
  const typed = text.trim();
  const today = new Date().toISOString().slice(0, 10);

  // Close the list on a tap or click outside it. A blur handler would close
  // it before a tap on a row registers on touch screens.
  useEffect(() => {
    if (!open) return;
    function onDown(e: PointerEvent) {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  function loadAll() {
    if (all !== null) return;
    listAllComediansAction().then(setAll);
  }

  const lowered = typed.toLowerCase();
  const results =
    all === null
      ? null
      : all.filter(
          (o) =>
            !lowered ||
            o.name.toLowerCase().includes(lowered) ||
            o.nameNorm.includes(lowered),
        );

  function done(message: string, id: number | null = null) {
    setNotice(message);
    setNoticeId(id);
    setText("");
    setOpen(false);
  }

  function star(option: Option, alerts: boolean) {
    startTransition(async () => {
      await starComedianAction(option.id, alerts);
      done(
        alerts
          ? `Following ${option.name}. We will email you when they are added.`
          : `Following ${option.name}, no emails. Tap their bell if you want them.`,
        option.id,
      );
    });
  }

  function follow(name: string, label: string) {
    startTransition(async () => {
      const r = await followByNameAction(name);
      done(
        r.upcomingShowCount > 0
          ? `Following ${label}. ${r.upcomingShowCount} upcoming shows.`
          : `Following ${label}. We will email you when they are billed.`,
      );
    });
  }

  const starred = new Set(starredIds);
  const showNotice = notice && (noticeId === null || starred.has(noticeId));
  const typedNorm = normalizeName(typed);
  const exactMatch =
    results !== null && results.some((o) => o.nameNorm === typedNorm);
  const row =
    "flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-page disabled:opacity-70";

  function pill(on: boolean) {
    return (
      <span
        className={`shrink-0 rounded-full border-[1.5px] border-brand px-3 py-1.5 text-[13px] font-bold ${
          on ? "bg-brand text-white" : "bg-card text-brand"
        }`}
      >
        {on ? "★ Following" : "☆ Follow"}
      </span>
    );
  }

  function renderOption(o: Option) {
    const on = starred.has(o.id);
    const credits = tidyCredits(o.description);
    return (
      <li key={o.id}>
        <div className="flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-page">
          <Avatar name={o.name} src={o.headshotUrl} />
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-bold">{o.name}</span>
            {credits && (
              <span className="block truncate text-[13px] text-muted">
                {credits}
              </span>
            )}
            {o.upcoming > 0 ? (
              <span className="block text-xs font-bold text-good">
                On {o.upcoming} upcoming {o.upcoming === 1 ? "show" : "shows"}
              </span>
            ) : (
              o.lastOn && (
                <span className="block text-xs text-muted">
                  {lastOnText(o.lastOn, today)}
                </span>
              )
            )}
          </span>
          {on ? (
            pill(true)
          ) : (
            <span className="flex shrink-0 flex-col items-stretch gap-1.5 min-[420px]:flex-row min-[420px]:items-center">
              <button
                type="button"
                disabled={pending}
                onClick={() => star(o, false)}
                aria-label={`Follow ${o.name}`}
                className="rounded-full border-[1.5px] border-brand bg-card px-2.5 py-1.5 text-[13px] font-bold text-brand disabled:opacity-70"
              >
                ☆ Follow
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={() => star(o, true)}
                aria-label={`Follow ${o.name} and email me`}
                className="flex items-center justify-center gap-1 rounded-full border-[1.5px] border-brand bg-brand px-2.5 py-1.5 text-[13px] font-bold text-white disabled:opacity-70"
              >
                <BellIcon on size={13} /> Email me
              </button>
            </span>
          )}
        </div>
      </li>
    );
  }

  return (
    <div ref={box} className="relative">
      <label htmlFor="comedian-search" className="sr-only">
        Search comedians
      </label>
      <input
        id="comedian-search"
        type="text"
        autoComplete="off"
        placeholder={
          all ? `Search ${all.length} comedians` : "Search comedians to follow"
        }
        value={text}
        onFocus={() => {
          setOpen(true);
          loadAll();
        }}
        onChange={(e) => {
          setText(e.target.value);
          setNotice("");
          setOpen(true);
        }}
        className="w-full rounded-2xl border-2 border-ink bg-card px-4 py-3.5 text-base"
      />
      {showNotice && (
        <p aria-live="polite" className="mt-2 text-sm font-semibold text-good">
          {notice}
        </p>
      )}
      {open && (
        <ul className="absolute z-10 mt-2 max-h-[62vh] w-full divide-y divide-line overflow-auto rounded-2xl border border-line bg-card shadow-xl shadow-black/10">
          {results === null && (
            <li className="px-3 py-3 text-sm text-muted">Loading</li>
          )}
          {results !== null && results.slice(0, MAX_ROWS).map(renderOption)}
          {results !== null && results.length > MAX_ROWS && (
            <li className="px-3 py-3 text-sm text-muted">
              {results.length - MAX_ROWS} more. Type a name to narrow the list.
            </li>
          )}
          {!typed && results !== null && (
            <li>
              <button
                type="button"
                disabled={secretStarred || pending}
                onClick={() => follow(SECRET_NAME, "secret pop-up shows")}
                className={row}
              >
                <span
                  aria-hidden
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ink text-lg text-white"
                >
                  ?
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-bold">
                    Secret pop-up shows
                  </span>
                  <span className="block text-[13px] text-muted">
                    Unannounced guests. Hear when one is posted.
                  </span>
                </span>
                {pill(secretStarred)}
              </button>
            </li>
          )}
          {typed && results !== null && !exactMatch && (
            <li>
              <button
                type="button"
                disabled={pending}
                onClick={() => follow(typed, typed)}
                className={`${row} text-sm text-muted`}
              >
                Not here? Follow &ldquo;{typed}&rdquo; anyway and we will email
                you if they are ever billed.
              </button>
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
