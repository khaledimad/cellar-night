import Link from "next/link";
import { Suspense } from "react";
import { Avatar } from "@/components/avatar";
import { formatDayChip, minutesAgoLabel, tidyCredits, playedText } from "@/components/format";
import { ListHideSwitch } from "@/components/list-hide-switch";
import { getOptionalUser } from "@/components/session";
import { BookLink, SeatText } from "@/components/show-actions";
import { StarSignUpLink, StarToggle } from "@/components/star-toggle";
import { getStarred } from "@/lib/queries/favourites";
import { getShowDates } from "@/lib/queries/dates";
import { seatStatus } from "@/lib/queries/seat-status";
import { checkFreshness } from "@/lib/health";
import { getLastRefresh, getNight } from "@/lib/queries/shows";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default function LineupsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <div className="flex flex-col gap-3">
      <h1 className="font-display text-[30px] leading-tight">
        All lineups
      </h1>
      <Suspense fallback={<p className="text-sm text-muted">Loading</p>}>
        <Night searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

function one(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function nightHref(date: string, hide: boolean): string {
  const params = new URLSearchParams({ date });
  if (hide) params.set("hide", "1");
  return `/lineups?${params.toString()}`;
}

async function Night({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const user = await getOptionalUser();
  const dates = await getShowDates();
  const requested = one(params.date);
  const date = requested && dates.includes(requested) ? requested : dates[0];
  const hide = one(params.hide) === "1";

  const [night, starred, refreshed, freshness] = await Promise.all([
    getNight(date),
    user ? getStarred(user.id) : Promise.resolve([]),
    getLastRefresh(),
    checkFreshness(),
  ]);
  const starredIds = new Set(starred.map((c) => c.id));
  const bellOnIds = new Set(starred.filter((c) => c.alertsOn).map((c) => c.id));
  const hasSeatCounts = night.some((s) => s.capacity !== null);
  const visible = hide
    ? night.filter((s) => seatStatus(s).kind !== "full")
    : night;

  return (
    <>
      <p className="-mt-2 text-sm text-muted">
        {refreshed
          ? `Lineups updated ${minutesAgoLabel(refreshed)}`
          : "No lineups loaded yet"}
        {refreshed && freshness.stale && (
          <span className="ml-2 font-semibold text-brand">
            Lineups may be out of date
          </span>
        )}
      </p>

      {!user && (
        <div className="card flex items-center justify-between gap-3">
          <p className="text-[15px] font-semibold leading-snug">
            Tap a star to follow a comedian. We email you when they are added
            to a lineup.
          </p>
          <Link href="/login" className="btn-brand shrink-0">
            Sign up
          </Link>
        </div>
      )}

      <nav
        aria-label="Nights"
        className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 py-1"
      >
        {dates.map((d) => {
          const chip = formatDayChip(d);
          const selected = d === date;
          return (
            <Link
              key={d}
              href={nightHref(d, hide)}
              aria-current={selected ? "date" : undefined}
              className={`flex w-[54px] shrink-0 flex-col items-center rounded-2xl border py-2 text-[13px] ${
                selected
                  ? "border-brand bg-brand text-white"
                  : "border-line bg-card text-muted"
              }`}
            >
              <span>{chip.weekday}</span>
              <span
                className={`text-lg font-bold leading-tight ${selected ? "" : "text-ink"}`}
              >
                {chip.day}
              </span>
            </Link>
          );
        })}
      </nav>

      {hasSeatCounts && (
        <ListHideSwitch href={nightHref(date, !hide)} hide={hide} />
      )}

      {visible.length === 0 ? (
        <p className="card text-sm text-muted">
          {night.length > 0
            ? "Every show this night is sold out."
            : refreshed
              ? "No shows listed for this night."
              : "No lineups loaded yet"}
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {visible.map((s) => (
            <li key={s.id} className="card flex flex-col gap-2">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <span className="text-[17px] font-bold">{s.showTime}</span>
                <span className="text-sm text-muted">{s.room}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <SeatText capacity={s.capacity} booked={s.booked} />
                <BookLink
                  showDate={s.showDate}
                  showTime={s.showTime}
                  capacity={s.capacity}
                  booked={s.booked}
                />
              </div>
              {s.lineup.length > 0 && (
                <ul className="flex flex-col divide-y divide-line">
                  {s.lineup.map((c) => {
                    const credits = tidyCredits(c.description);
                    return (
                      <li key={c.comedianId} className="flex items-center gap-3 py-2">
                        <Avatar name={c.name} src={c.headshotUrl} />
                        <div className="min-w-0 flex-1">
                          <p className="text-[15px] font-bold">{c.name}</p>
                          {credits && (
                            <p className="line-clamp-2 text-[13px] text-muted">
                              {credits}
                            </p>
                          )}
                          {c.played > 0 && (
                            <p className="text-xs font-semibold text-muted">
                              {playedText(c.played)}
                            </p>
                          )}
                        </div>
                        {user ? (
                          <StarToggle
                            comedianId={c.comedianId}
                            name={c.name}
                            starred={starredIds.has(c.comedianId)}
                            alertsOn={bellOnIds.has(c.comedianId)}
                          />
                        ) : (
                          <StarSignUpLink comedianId={c.comedianId} name={c.name} />
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
