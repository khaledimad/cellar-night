import { and, eq, gte, max } from "drizzle-orm";
import { db } from "@/lib/db";
import { ingestRuns } from "@/lib/db/schema";

const HOUR_MS = 3_600_000;

// The p-th percentile of the gaps (in hours) between consecutive times, with
// linear interpolation (same as Postgres percentile_cont). Null under 5 gaps.
export function percentileGapHours(startTimes: Date[], p = 0.9): number | null {
  const times = startTimes.map((d) => d.getTime()).sort((a, b) => a - b);
  const gaps: number[] = [];
  for (let i = 1; i < times.length; i++) gaps.push((times[i] - times[i - 1]) / HOUR_MS);
  if (gaps.length < 5) return null;
  gaps.sort((a, b) => a - b);
  const pos = p * (gaps.length - 1);
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return gaps[lo] + (gaps[hi] - gaps[lo]) * (pos - lo);
}

// How long a gap between good refreshes is normal, from the last 14 days.
export async function staleThresholdHours(): Promise<number> {
  const since = new Date(Date.now() - 14 * 24 * HOUR_MS);
  const rows = await db
    .select({ at: ingestRuns.startedAt })
    .from(ingestRuns)
    .where(and(eq(ingestRuns.ok, true), gte(ingestRuns.startedAt, since)));
  return Math.max(2, percentileGapHours(rows.map((r) => r.at)) ?? 12);
}

export async function checkFreshness(maxAgeMinutes?: number): Promise<{
  lastRefreshAt: string | null;
  hoursSince: number | null;
  thresholdHours: number;
  stale: boolean;
}> {
  const [row] = await db
    .select({ at: max(ingestRuns.finishedAt) })
    .from(ingestRuns)
    .where(eq(ingestRuns.ok, true));
  const last = row?.at ?? null;
  const threshold =
    maxAgeMinutes !== undefined ? maxAgeMinutes / 60 : await staleThresholdHours();
  const hours = last ? (Date.now() - last.getTime()) / HOUR_MS : null;
  return {
    lastRefreshAt: last ? last.toISOString() : null,
    hoursSince: hours === null ? null : Math.round(hours * 10) / 10,
    thresholdHours: Math.round(threshold * 10) / 10,
    stale: hours === null || hours > threshold,
  };
}
