import { unstarComedianAction } from "@/app/actions/favourites";
import { Avatar } from "@/components/avatar";

// The comedians this user follows, as photos. The small x stops following.
export function StarredChips({
  starred,
}: {
  starred: { id: number; name: string; headshotUrl: string | null }[];
}) {
  if (starred.length === 0) return null;
  return (
    <ul className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1 pt-2">
      {starred.map((c) => (
        <li key={c.id} className="relative w-[68px] shrink-0 text-center">
          <Avatar name={c.name} src={c.headshotUrl} size="lg" ring className="mx-auto" />
          <form
            action={unstarComedianAction.bind(null, c.id)}
            className="absolute -right-1 -top-2"
          >
            <button
              type="submit"
              aria-label={`Stop following ${c.name}`}
              className="relative flex h-7 w-7 items-center justify-center rounded-full border border-line bg-card text-base leading-none text-muted shadow-sm before:absolute before:-inset-2 before:content-[''] hover:text-brand"
            >
              &times;
            </button>
          </form>
          <span className="mt-1 block text-xs leading-tight">{c.name}</span>
        </li>
      ))}
    </ul>
  );
}
