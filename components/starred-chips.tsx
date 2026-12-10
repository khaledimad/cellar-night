import {
  setAlertsOnAction,
  unstarComedianAction,
} from "@/app/actions/favourites";
import { Avatar } from "@/components/avatar";

function Bell({ on }: { on: boolean }) {
  return (
    <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9Z" />
      <path d="M10 20a2 2 0 0 0 4 0" />
      {on ? null : <path d="M4 3l16 18" />}
    </svg>
  );
}

// The comedians this user follows, as photos. The small x stops following;
// the bell turns emails about that comedian on or off and keeps the follow.
export function StarredChips({
  starred,
}: {
  starred: {
    id: number;
    name: string;
    headshotUrl: string | null;
    alertsOn: boolean;
  }[];
}) {
  if (starred.length === 0) return null;
  const round =
    "relative flex h-7 w-7 items-center justify-center rounded-full border shadow-sm before:absolute before:-inset-2 before:content-['']";
  return (
    <ul className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1 pt-2">
      {starred.map((c) => (
        <li key={c.id} className="relative w-[68px] shrink-0 text-center">
          <Avatar name={/^super secret pop up$/i.test(c.name) ? "?" : c.name} src={c.headshotUrl} size="lg" ring={c.alertsOn} className="mx-auto" />
          <form
            action={unstarComedianAction.bind(null, c.id)}
            className="absolute -right-1 -top-2"
          >
            <button
              type="submit"
              aria-label={`Stop following ${c.name}`}
              className={`${round} border-line bg-card text-base leading-none text-muted hover:text-brand`}
            >
              &times;
            </button>
          </form>
          <form
            action={setAlertsOnAction.bind(null, c.id, !c.alertsOn)}
            className="absolute -right-1 top-9"
          >
            <button
              type="submit"
              aria-pressed={c.alertsOn}
              aria-label={`Emails about ${c.name}`}
              className={`${round} ${c.alertsOn ? "border-brand bg-brand text-white" : "border-line bg-card text-muted"}`}
            >
              <Bell on={c.alertsOn} />
            </button>
          </form>
          <span className="mt-1 line-clamp-2 block text-xs leading-tight">
            {/^super secret pop up$/i.test(c.name) ? "Secret pop-ups" : c.name}
          </span>
        </li>
      ))}
    </ul>
  );
}
