export type DayShow = { id: number; showTime: string; comedianIds: number[] };

export type StaleShow = { id: number; twinId: number | null };

// Stored upcoming shows for one date that the club's page no longer lists.
// The club sometimes respells a room ("MacDougal Stree"), which makes the same
// show appear as a second one; the old copy is then stale. A stale show's twin
// is the listed show at the same time sharing at least half its comedians.
// Nothing is stale when the page listed no shows, or when more than half of
// the date's stored shows would go at once (a half-loaded page).
export function planStaleShows(stored: DayShow[], listedIds: number[]): StaleShow[] {
  const listedSet = new Set(listedIds);
  const listed = stored.filter((s) => listedSet.has(s.id));
  const stale = stored.filter((s) => !listedSet.has(s.id));
  if (listed.length === 0 || stale.length === 0) return [];
  if (stale.length > stored.length / 2) return [];
  return stale.map((s) => {
    let twinId: number | null = null;
    let best = 0;
    for (const l of listed) {
      if (l.showTime !== s.showTime) continue;
      const mine = new Set(s.comedianIds);
      const shared = l.comedianIds.filter((id) => mine.has(id)).length;
      if (shared * 2 >= s.comedianIds.length && shared >= best) {
        best = shared;
        twinId = l.id;
      }
    }
    return { id: s.id, twinId };
  });
}
