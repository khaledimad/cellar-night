import { checkFreshness } from "@/lib/health";
import { notifyOwner } from "@/lib/ops/notify";

// Reports whether the lineups are fresh. Emails the owner when they are not.
export async function GET(request: Request) {
  const secret = process.env.INGEST_SECRET;
  const given = request.headers.get("x-ingest-secret");
  if (!secret || given !== secret) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const raw = new URL(request.url).searchParams.get("maxAgeMinutes");
  const parsed = raw === null ? NaN : Number(raw);
  const maxAge = Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;

  const result = await checkFreshness(maxAge);
  if (!result.stale) return Response.json({ ...result, notified: false });

  // One email when the gap is first crossed, then one every 6 hours while it
  // lasts (the watchdog calls this hourly). A forced check always emails.
  const over = (result.hoursSince ?? 0) - result.thresholdHours;
  const due = maxAge !== undefined || result.hoursSince === null || over % 6 < 1;
  if (!due) return Response.json({ ...result, notified: false }, { status: 503 });

  let notified = false;
  let notifyError: string | undefined;
  try {
    await notifyOwner(
      "Lineups are stale",
      [
        "The comedy lineups have not refreshed in a while.",
        `Last good refresh: ${result.lastRefreshAt ?? "never"}`,
        `Hours since: ${result.hoursSince ?? "unknown"}`,
        `Allowed gap: ${result.thresholdHours} hours`,
      ].join("\n"),
    );
    notified = true;
  } catch (e) {
    notifyError = e instanceof Error ? e.message : String(e);
  }
  return Response.json(
    { ...result, notified, ...(notifyError ? { notifyError } : {}) },
    { status: 503 },
  );
}
