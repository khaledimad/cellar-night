import { absolute, cleanRoomName, startOf } from "@/lib/ingest/feed";
import { isPlaceholderName, normalizeName } from "@/lib/names";

// Rows as the old scraper stored them.
export type OldComedian = {
  name: string;
  website: string | null;
  headshot_url: string | null;
  description: string | null;
};
export type OldShow = {
  date: string;
  time: string;
  venue: string;
  lineup_id: number | null;
  billed: { name: string; bill_order: number | null }[];
};

export function mapOldComedian(c: OldComedian) {
  const nameNorm = normalizeName(c.name);
  if (!nameNorm || isPlaceholderName(nameNorm)) return null;
  return {
    name: c.name.trim(),
    nameNorm,
    website: c.website || null,
    headshotUrl: absolute(c.headshot_url),
    description: c.description || null,
  };
}

// One old show as this app stores a show. Names go through normalizeName,
// placeholders and repeats are dropped, and bill order is kept.
export function mapOldShow(s: OldShow) {
  const seen = new Set<string>();
  const names: { nameNorm: string; position: number }[] = [];
  const ordered = [...s.billed].sort(
    (a, b) => (a.bill_order ?? 999) - (b.bill_order ?? 999),
  );
  for (const b of ordered) {
    const nameNorm = normalizeName(b.name);
    if (!nameNorm || isPlaceholderName(nameNorm) || seen.has(nameNorm)) continue;
    seen.add(nameNorm);
    names.push({ nameNorm, position: names.length + 1 });
  }
  return {
    showDate: s.date,
    showTime: s.time,
    startsAt: startOf(s.date, s.time),
    roomRaw: s.venue,
    roomName: cleanRoomName(s.venue),
    lineupId: s.lineup_id === null ? null : String(s.lineup_id),
    names,
  };
}

// Only shows inside the window and before this app's own first show are
// brought over, so nothing collides with what the app already holds.
export function inWindow(date: string, from: string, before: string): boolean {
  return date >= from && date < before;
}
