import { eq, max } from "drizzle-orm";
import { db } from "@/lib/db";
import { ingestRuns } from "@/lib/db/schema";
import { ingestUpcoming } from "@/lib/ingest";
import { refreshSeats } from "@/lib/seats";

export const MAX_AGE_MINUTES = 30;
export const MIN_GAP_MINUTES = 10;

const MINUTE = 60_000;

// True when the last good refresh is missing or older than MAX_AGE_MINUTES,
// and no run started within MIN_GAP_MINUTES (so two visits start one refresh).
export function shouldRefresh(
  now: Date,
  lastGoodFinishedAt: Date | null,
  lastStartedAt: Date | null,
): boolean {
  const old =
    !lastGoodFinishedAt ||
    now.getTime() - lastGoodFinishedAt.getTime() > MAX_AGE_MINUTES * MINUTE;
  const recentStart =
    !!lastStartedAt &&
    now.getTime() - lastStartedAt.getTime() < MIN_GAP_MINUTES * MINUTE;
  return old && !recentStart;
}

// Runs a refresh when the data is old. Never throws. Returns whether it ran.
export async function refreshIfOld(): Promise<boolean> {
  // A local copy pointed at the live database sets this so that looking at a
  // page never starts a refresh or sends email.
  if (process.env.REFRESH_ON_VISIT === "off") return false;
  try {
    const [good] = await db
      .select({ at: max(ingestRuns.finishedAt) })
      .from(ingestRuns)
      .where(eq(ingestRuns.ok, true));
    const [any] = await db
      .select({ at: max(ingestRuns.startedAt) })
      .from(ingestRuns);
    if (!shouldRefresh(new Date(), good?.at ?? null, any?.at ?? null)) {
      return false;
    }
    await ingestUpcoming();
    await refreshSeats();
    return true;
  } catch (error) {
    console.error("refreshIfOld failed", error);
    return false;
  }
}
