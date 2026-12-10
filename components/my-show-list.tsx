import { Avatar } from "@/components/avatar";
import { formatShowDay } from "@/components/format";
import { BookLink, SeatText } from "@/components/show-actions";
import { nyToday } from "@/lib/queries/dates";
import type { MyShow } from "@/lib/queries/shows";

export function MyShowList({ shows }: { shows: MyShow[] }) {
  if (shows.length === 0) {
    return (
      <p className="card text-sm text-muted">
        None of your comedians are on an upcoming lineup yet. We will email you
        when one is added.
      </p>
    );
  }
  const today = nyToday();
  return (
    <ul className="flex flex-col gap-3">
      {shows.map((s) => (
        <li key={s.id} className="card flex flex-col gap-2.5">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <span className="text-[17px] font-bold">
              {formatShowDay(s.showDate, today)} · {s.showTime}
            </span>
            <span className="text-sm text-muted">{s.room}</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex shrink-0">
              {s.people.slice(0, 4).map((p, i) => (
                <Avatar
                  key={p.name}
                  name={p.name}
                  src={p.headshotUrl}
                  className={`border-2 border-white ${i > 0 ? "-ml-3" : ""}`}
                />
              ))}
            </span>
            <span className="text-[15px] font-semibold">{s.names.join(", ")}</span>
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
        </li>
      ))}
    </ul>
  );
}
