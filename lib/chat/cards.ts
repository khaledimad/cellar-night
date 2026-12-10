// A show drawn as a card under a chat answer.
export type ShowCard = {
  id: number;
  showDate: string;
  showTime: string;
  room: string;
  capacity: number | null;
  booked: number | null;
  names: string[];
};

const MAX_CARDS = 4;

// The show ids the chat may draw: only ids a tool returned while writing
// this answer, so the model can never show a show it made up.
export function allowedCardIds(requested: unknown, seen: Set<number>): number[] {
  if (!Array.isArray(requested)) return [];
  const out: number[] = [];
  for (const id of requested) {
    if (typeof id !== "number" || !Number.isInteger(id)) continue;
    if (!seen.has(id) || out.includes(id)) continue;
    out.push(id);
    if (out.length === MAX_CARDS) break;
  }
  return out;
}

export const HOURLY_LIMIT = 20;

// True when a user has already asked their questions for this hour.
export function overLimit(askedInLastHour: number): boolean {
  return askedInLastHour >= HOURLY_LIMIT;
}
