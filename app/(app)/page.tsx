import { Suspense } from "react";
import { AlertModeSwitch } from "@/components/alert-mode-switch";
import { Avatar } from "@/components/avatar";
import { ComedianSearch } from "@/components/comedian-search";
import { tidyCredits } from "@/components/format";
import { ListHideSwitch } from "@/components/list-hide-switch";
import { MyShowList } from "@/components/my-show-list";
import { getCurrentUser } from "@/components/session";
import { FollowButton } from "@/components/star-toggle";
import { StarredChips } from "@/components/starred-chips";
import { getTopComedians } from "@/lib/queries/comedians";
import { getStarred } from "@/lib/queries/favourites";
import { seatStatus } from "@/lib/queries/seat-status";
import { getAlertMode } from "@/lib/queries/settings";
import { getMyShows } from "@/lib/queries/shows";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default function MyShowsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="font-display text-[30px] leading-tight">
          Follow comedians.
          <br />
          Choose who emails you.
        </h1>
        <p className="mt-1 text-muted">
          Follow keeps them on your list. Email me also tells you when they
          are added. Then book in one tap.
        </p>
      </div>
      <Suspense fallback={<p className="text-sm text-muted">Loading</p>}>
        <MyShows searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function MyShows({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const rawHide = params.hide;
  const hide = (Array.isArray(rawHide) ? rawHide[0] : rawHide) === "1";
  const user = await getCurrentUser();
  const [starred, shows, alertMode] = await Promise.all([
    getStarred(user.id),
    getMyShows(user.id),
    getAlertMode(user.id),
  ]);

  const visible = hide
    ? shows.filter((s) => seatStatus(s).kind !== "full")
    : shows;

  return (
    <>
      <ComedianSearch
        starredIds={starred.map((c) => c.id)}
        secretStarred={starred.some((c) => c.nameNorm === "super secret pop up")}
      />

      {starred.length === 0 ? (
        <Popular />
      ) : (
        <>
          <section>
            <h2 className="eyebrow">You follow</h2>
            <StarredChips starred={starred} />
            <p className="mt-2 text-sm text-muted">
              <strong className="text-brand">Red bell</strong>: we email{" "}
              {user.email || "you"} when they are added to a lineup.{" "}
              <strong className="text-ink">Tap a bell</strong> to turn their
              emails off. They stay on your list and their shows stay below.
            </p>
            <div className="mt-2">
              <AlertModeSwitch mode={alertMode} />
            </div>
          </section>
          <section className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <h2 className="eyebrow">Your next shows</h2>
              {shows.some((s) => s.capacity !== null) && (
                <ListHideSwitch href={hide ? "/" : "/?hide=1"} hide={hide} />
              )}
            </div>
            {hide && visible.length === 0 && shows.length > 0 ? (
              <p className="card text-sm text-muted">Every show is sold out.</p>
            ) : (
              <MyShowList shows={visible} />
            )}
          </section>
          <Popular exclude={starred.map((c) => c.id)} />
        </>
      )}
    </>
  );
}

// The comedians on the most shows this week, one tap to follow; those already
// followed are left out.
async function Popular({ exclude = [] }: { exclude?: number[] }) {
  const skip = new Set(exclude);
  const top = (await getTopComedians()).filter((c) => !skip.has(c.id));
  if (top.length === 0) return null;
  return (
    <section className="flex flex-col gap-2">
      <h2 className="eyebrow">On the most shows this week</h2>
      <ul className="card flex flex-col divide-y divide-line py-1">
        {top.map((c) => (
          <li key={c.id} className="flex items-center gap-3 py-2.5">
            <Avatar name={c.name} src={c.headshotUrl} />
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-bold">{c.name}</p>
              <p className="truncate text-[13px] text-muted">
                {tidyCredits(c.description)}
              </p>
              <p className="text-xs font-bold text-good">
                On {c.shows} {c.shows === 1 ? "show" : "shows"} this week
              </p>
            </div>
            <FollowButton comedianId={c.id} name={c.name} />
          </li>
        ))}
      </ul>
    </section>
  );
}
