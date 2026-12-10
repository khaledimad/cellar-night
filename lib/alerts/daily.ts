const NEW_YORK = "America/New_York";
export const DAILY_HOUR = 9;

function nyParts(at: Date): { date: string; hour: number } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: NEW_YORK,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
  }).formatToParts(at);
  const get = (type: string) => parts.find((p) => p.type === type)!.value;
  return {
    date: `${get("year")}-${get("month")}-${get("day")}`,
    hour: Number(get("hour")),
  };
}

// A once-a-day user is emailed in the first refresh at or after 9 am New York
// on a day they have not been emailed yet.
export function dailyDue(now: Date, lastDailyAt: Date | null): boolean {
  const current = nyParts(now);
  if (current.hour < DAILY_HOUR) return false;
  return !lastDailyAt || nyParts(lastDailyAt).date !== current.date;
}
