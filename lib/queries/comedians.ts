import { and, asc, desc, eq, gt, inArray, lt, notInArray, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { appearances, comedians, shows } from "@/lib/db/schema";
import { normalizeName } from "@/lib/names";

const NOT_PEOPLE = [
  "super secret pop up",
  "more to be announced",
  "to be announced",
  "more tba",
  "tba",
  "tbd",
];

export type ComedianOption = { id: number; name: string; nameNorm: string };

export type SearchOption = ComedianOption & {
  headshotUrl: string | null;
  description: string | null;
  upcoming: number;
  // Past shows in the last two years, and the date of the latest one.
  played: number;
  lastOn: string | null;
};

export type ComedianHistory = { played: number; lastOn: string | null };

// How often each of these comedians played in the last two years, and when
// they were last on. Comedians with no past show are left out of the map.
export async function getComedianHistory(
  comedianIds: number[],
): Promise<Map<number, ComedianHistory>> {
  if (comedianIds.length === 0) return new Map();
  const rows = await db
    .select({
      comedianId: appearances.comedianId,
      played: sql<number>`count(*)::int`,
      lastOn: sql<string>`max(${shows.showDate})::text`,
    })
    .from(appearances)
    .innerJoin(shows, eq(shows.id, appearances.showId))
    .where(
      and(
        inArray(appearances.comedianId, comedianIds),
        sql`${shows.startsAt} <= now()`,
        sql`${shows.startsAt} > now() - interval '2 years'`,
      ),
    )
    .groupBy(appearances.comedianId);
  return new Map(rows.map((r) => [r.comedianId, { played: r.played, lastOn: r.lastOn }]));
}

// The search list: every comedian who has been on a lineup, plus anyone this
// user follows, each with photo, credits and a count of upcoming shows.
// Comedians with upcoming shows come first, then alphabetical.
export async function getSearchOptions(userId: string): Promise<SearchOption[]> {
  const rows = await searchRows(userId);
  const history = await getComedianHistory(rows.map((r) => r.id));
  return rows.map((r) => ({
    ...r,
    played: history.get(r.id)?.played ?? 0,
    lastOn: history.get(r.id)?.lastOn ?? null,
  }));
}

async function searchRows(userId: string) {
  // Written with the table name spelled out: inside a sub-query a bare "id"
  // would be ambiguous.
  const upcoming = sql<number>`(
    select count(*)::int from appearances a
    join shows s on s.id = a.show_id
    where a.comedian_id = "comedians"."id" and s.starts_at > now()
  )`;
  return db
    .select({
      id: comedians.id,
      name: comedians.name,
      nameNorm: comedians.nameNorm,
      headshotUrl: comedians.headshotUrl,
      description: comedians.description,
      upcoming,
    })
    .from(comedians)
    .where(
      and(
        notInArray(comedians.nameNorm, NOT_PEOPLE),
        sql`(
          exists (select 1 from appearances a where a.comedian_id = "comedians"."id")
          or exists (
            select 1 from favourites f
            where f.comedian_id = "comedians"."id" and f.user_id = ${userId}::uuid
          )
        )`,
      ),
    )
    .orderBy(sql`(${upcoming} > 0) desc`, asc(comedians.name));
}

export type TopComedian = ComedianOption & {
  headshotUrl: string | null;
  description: string | null;
  shows: number;
};

// Comedians whose cleaned name contains the typed text, at most 8.
export async function searchComedians(text: string): Promise<ComedianOption[]> {
  const norm = normalizeName(text);
  if (!norm) return [];
  return db
    .select({
      id: comedians.id,
      name: comedians.name,
      nameNorm: comedians.nameNorm,
    })
    .from(comedians)
    .where(sql`${comedians.nameNorm} like ${"%" + norm + "%"}`)
    .orderBy(
      sql`case when ${comedians.nameNorm} like ${norm + "%"} then 0 else 1 end`,
      asc(comedians.name),
    )
    .limit(8);
}

// Every comedian in the database, alphabetical.
export async function getAllComedians(): Promise<ComedianOption[]> {
  return db
    .select({
      id: comedians.id,
      name: comedians.name,
      nameNorm: comedians.nameNorm,
    })
    .from(comedians)
    .orderBy(asc(comedians.name));
}

// The 10 comedians on the most shows in the next 7 days.
export async function getTopComedians(): Promise<TopComedian[]> {
  const now = new Date();
  const weekOut = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const rows = await db
    .select({
      id: comedians.id,
      name: comedians.name,
      nameNorm: comedians.nameNorm,
      headshotUrl: comedians.headshotUrl,
      description: comedians.description,
      shows: sql<number>`count(*)::int`,
    })
    .from(appearances)
    .innerJoin(shows, eq(shows.id, appearances.showId))
    .innerJoin(comedians, eq(comedians.id, appearances.comedianId))
    .where(
      and(
        gt(shows.startsAt, now),
        lt(shows.startsAt, weekOut),
        notInArray(comedians.nameNorm, NOT_PEOPLE),
      ),
    )
    .groupBy(comedians.id)
    .orderBy(desc(sql`count(*)`), asc(comedians.name))
    .limit(8);
  return rows;
}

export type ComedianRecord = {
  name: string;
  credits: string | null;
  playedLast2Years: number;
  playedLast90Days: number;
  lastOn: string | null;
  upcoming: number;
  recent: { date: string; time: string; room: string }[];
};

// One comedian's record by name: how often they played, when they were last
// on, and their latest five shows. Null when nobody matches. When the name
// is not an exact match and fits several comedians, their names come back
// instead, so nobody's record is shown for the wrong person.
export async function findComedianRecord(
  name: string,
): Promise<ComedianRecord | { candidates: string[] } | null> {
  const norm = normalizeName(name);
  if (!norm) return null;
  const found = await db
    .select({
      id: comedians.id,
      name: comedians.name,
      nameNorm: comedians.nameNorm,
      credits: comedians.description,
    })
    .from(comedians)
    .where(
      and(
        sql`${comedians.nameNorm} like ${"%" + norm + "%"}`,
        notInArray(comedians.nameNorm, NOT_PEOPLE),
      ),
    )
    .orderBy(
      sql`case when ${comedians.nameNorm} = ${norm} then 0 when ${comedians.nameNorm} like ${norm + "%"} then 1 else 2 end`,
      asc(comedians.name),
    )
    .limit(6);
  if (found.length === 0) return null;
  if (found.length > 1 && found[0].nameNorm !== norm) {
    return { candidates: found.map((f) => f.name) };
  }
  const who = found[0];
  const [counts] = (await db.execute(sql`
    select
      count(*) filter (where s.starts_at <= now() and s.starts_at > now() - interval '2 years')::int as played_2y,
      count(*) filter (where s.starts_at <= now() and s.starts_at > now() - interval '90 days')::int as played_90d,
      (max(s.show_date) filter (where s.starts_at <= now()))::text as last_on,
      count(*) filter (where s.starts_at > now())::int as upcoming
    from appearances a join shows s on s.id = a.show_id
    where a.comedian_id = ${who.id}`)) as unknown as {
    played_2y: number;
    played_90d: number;
    last_on: string | null;
    upcoming: number;
  }[];
  const recent = (await db.execute(sql`
    select s.show_date::text as date, s.show_time as time, r.name as room
    from appearances a join shows s on s.id = a.show_id join rooms r on r.id = s.room_id
    where a.comedian_id = ${who.id} and s.starts_at <= now()
    order by s.starts_at desc limit 5`)) as unknown as ComedianRecord["recent"];
  return {
    name: who.name,
    credits: who.credits,
    playedLast2Years: counts.played_2y,
    playedLast90Days: counts.played_90d,
    lastOn: counts.last_on,
    upcoming: counts.upcoming,
    recent: [...recent],
  };
}

// The comedians who played most often in the last N days, most first.
export async function getRegulars(
  days: number,
  limit: number,
): Promise<{ name: string; credits: string | null; shows: number; lastOn: string }[]> {
  const d = Math.min(Math.max(Math.round(days) || 365, 7), 730);
  const n = Math.min(Math.max(Math.round(limit) || 15, 1), 30);
  const rows = (await db.execute(sql`
    select c.name, c.description as credits, count(*)::int as shows, max(s.show_date)::text as last_on
    from appearances a join shows s on s.id = a.show_id join comedians c on c.id = a.comedian_id
    where s.starts_at <= now() and s.starts_at > now() - make_interval(days => ${d})
      and c.name_norm not in (${sql.join(NOT_PEOPLE.map((p) => sql`${p}`), sql`, `)})
    group by c.id order by shows desc, c.name limit ${n}`)) as unknown as {
    name: string;
    credits: string | null;
    shows: number;
    last_on: string;
  }[];
  return rows.map((r) => ({ name: r.name, credits: r.credits, shows: r.shows, lastOn: r.last_on }));
}

// A comedian's billed name by id, or null. Placeholders are not people.
export async function getComedianName(id: number): Promise<string | null> {
  const [row] = await db
    .select({ name: comedians.name })
    .from(comedians)
    .where(and(eq(comedians.id, id), notInArray(comedians.nameNorm, NOT_PEOPLE)))
    .limit(1);
  return row?.name ?? null;
}
