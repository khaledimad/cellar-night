// "2026-11-15" as "Sun, Nov 15".
export function formatShowDate(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

// "2026-11-15" as "Sun 15".
export function formatDayChip(date: string): { weekday: string; day: string } {
  const [y, m, d] = date.split("-").map(Number);
  const at = new Date(Date.UTC(y, m - 1, d));
  return {
    weekday: at.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" }),
    day: String(d),
  };
}

export function minutesAgoLabel(then: Date, now: Date = new Date()): string {
  const minutes = Math.max(0, Math.floor((now.getTime() - then.getTime()) / 60000));
  if (minutes < 1) return "less than a minute ago";
  if (minutes === 1) return "1 minute ago";
  if (minutes < 60) return `${minutes} minutes ago`;
  const hours = Math.floor(minutes / 60);
  if (hours === 1) return "1 hour ago";
  if (hours < 24) return `${hours} hours ago`;
  const days = Math.floor(hours / 24);
  return days === 1 ? "1 day ago" : `${days} days ago`;
}

const KEEP_UPPER = new Set([
  "HBO", "NBC", "CBS", "ABC", "MTV", "BET", "NPR", "BBC", "TBS", "FX", "TV",
  "NY", "NYC", "LA", "UK", "US", "USA", "XM", "SNL", "LOL", "AGT", "ESPN",
  "CK", "II", "III",
]);
const SMALL = new Set(["a", "an", "and", "at", "for", "in", "of", "on", "the", "to", "with"]);

// The club bills credits in capitals: "FROM THE TONIGHT SHOW, HBO". This
// returns "The Tonight Show, HBO". Text that is not in capitals is left alone.
export function tidyCredits(raw: string | null): string {
  const text = (raw ?? "").replace(/\s+/g, " ").trim();
  if (!text) return "";
  const letters = text.replace(/[^A-Za-z]/g, "");
  const upper = letters.replace(/[^A-Z]/g, "").length;
  if (letters.length === 0 || upper / letters.length < 0.7) return text;
  const words = text.replace(/^FROM\s+/i, "").split(" ");
  return words
    .map((word, i) => {
      const lower = word.toLowerCase();
      // "MTV'S" keeps the network in capitals and the 's small.
      const owned = word.match(/^(.+?)(['’]S)([^A-Za-z]*)$/i);
      const stem = owned ? owned[1] : word;
      const bare = stem.replace(/[^A-Za-z]/g, "");
      if (KEEP_UPPER.has(bare.toUpperCase())) {
        return owned
          ? stem.toUpperCase() + owned[2].toLowerCase() + owned[3]
          : word.toUpperCase();
      }
      if (i > 0 && SMALL.has(bare.toLowerCase()) && !words[i - 1].endsWith(",")) return lower;
      return lower.replace(/[a-z]/, (c) => c.toUpperCase());
    })
    .join(" ");
}

// "Last on in April" for a past show date, with the year when it was not
// this year: "Last on in April 2025".
export function lastOnText(lastDate: string, today: string): string {
  const month = new Date(`${lastDate}T12:00:00Z`).toLocaleDateString("en-US", {
    month: "long",
    timeZone: "UTC",
  });
  const year = lastDate.slice(0, 4);
  return `Last on in ${month}${year === today.slice(0, 4) ? "" : ` ${year}`}`;
}

// "Played 41 times in 2 years"; empty when there is nothing to say.
export function playedText(played: number): string {
  if (played < 1) return "";
  return `Played ${played} ${played === 1 ? "time" : "times"} in 2 years`;
}

// "Tonight" for today's date in New York, otherwise "Sun, Nov 15".
export function formatShowDay(date: string, today: string): string {
  return date === today ? "Tonight" : formatShowDate(date);
}
