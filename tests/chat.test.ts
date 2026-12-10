import { beforeEach, describe, expect, it, vi } from "vitest";
import { allowedCardIds, overLimit, HOURLY_LIMIT, type ShowCard } from "@/lib/chat/cards";

// The database is faked: each tool is checked on what it does with a result.
const fake = vi.hoisted(() => ({
  findComedianRecord: vi.fn(),
  getRegulars: vi.fn(),
  searchShows: vi.fn(),
  getMyShows: vi.fn(),
}));
vi.mock("@/lib/queries/comedians", () => ({
  findComedianRecord: fake.findComedianRecord,
  getRegulars: fake.getRegulars,
}));
vi.mock("@/lib/queries/shows", () => ({
  searchShows: fake.searchShows,
  getMyShows: fake.getMyShows,
}));
vi.mock("@/lib/queries/favourites", () => ({ followByName: vi.fn() }));
vi.mock("@/lib/queries/dates", () => ({ nyToday: () => "2026-12-10" }));

import { runTool } from "@/lib/chat";

const show = {
  id: 41,
  showDate: "2026-12-12",
  showTime: "7:00 pm",
  startsAt: new Date("2026-12-13T00:00:00Z"),
  room: "MacDougal Street",
  capacity: 100,
  booked: 90,
};

describe("chat tools on a faked database", () => {
  beforeEach(() => vi.clearAllMocks());

  it("comedian_history returns the record it was given", async () => {
    fake.findComedianRecord.mockResolvedValue({
      name: "Michael Che",
      credits: "SNL",
      playedLast2Years: 29,
      playedLast90Days: 0,
      lastOn: "2026-04-09",
      upcoming: 0,
      recent: [],
    });
    const out = JSON.parse(await runTool("u1", "comedian_history", { name: "michael che" }, new Map()));
    expect(fake.findComedianRecord).toHaveBeenCalledWith("michael che");
    expect(out.playedLast2Years).toBe(29);
    expect(out.lastOn).toBe("2026-04-09");
  });

  it("comedian_history says so when nobody matches", async () => {
    fake.findComedianRecord.mockResolvedValue(null);
    const out = JSON.parse(await runTool("u1", "comedian_history", { name: "nobody" }, new Map()));
    expect(out.error).toMatch(/No comedian/);
  });

  it("regulars asks for a year and 15 names unless told otherwise", async () => {
    fake.getRegulars.mockResolvedValue([{ name: "A", credits: null, shows: 216, lastOn: "2026-12-09" }]);
    const out = JSON.parse(await runTool("u1", "regulars", {}, new Map()));
    expect(fake.getRegulars).toHaveBeenCalledWith(365, 15);
    expect(out[0].shows).toBe(216);
    await runTool("u1", "regulars", { days: 90, limit: 5 }, new Map());
    expect(fake.getRegulars).toHaveBeenLastCalledWith(90, 5);
  });

  it("search_shows and my_shows give ids and remember the shows for cards", async () => {
    fake.searchShows.mockResolvedValue([
      { ...show, lineup: [{ name: "Gary Simons", description: null }] },
    ]);
    fake.getMyShows.mockResolvedValue([{ ...show, id: 42, names: ["Michelle Wolf"] }]);
    const seen = new Map<number, ShowCard>();
    const searched = JSON.parse(await runTool("u1", "search_shows", {}, seen));
    const mine = JSON.parse(await runTool("u1", "my_shows", {}, seen));
    expect(searched[0].id).toBe(41);
    expect(searched[0].seats_left).toBe(10);
    expect(mine.shows[0].id).toBe(42);
    expect([...seen.keys()]).toEqual([41, 42]);
    expect(seen.get(42)?.names).toEqual(["Michelle Wolf"]);
    // A show no tool returned stays out, even next to real ones.
    expect(allowedCardIds([42, 7, 41], new Set(seen.keys()))).toEqual([42, 41]);
  });

  it("a failing query comes back as an error, not a crash", async () => {
    fake.getRegulars.mockRejectedValue(new Error("db down"));
    const out = JSON.parse(await runTool("u1", "regulars", {}, new Map()));
    expect(out.error).toBe("db down");
  });
});

describe("allowedCardIds", () => {
  const seen = new Set([10, 11, 12, 13, 14]);
  it("keeps ids a tool returned in this answer, in the order asked", () => {
    expect(allowedCardIds([12, 10], seen)).toEqual([12, 10]);
  });
  it("never draws a show id the tools did not return", () => {
    expect(allowedCardIds([999, 10, 5], seen)).toEqual([10]);
    expect(allowedCardIds([999], seen)).toEqual([]);
  });
  it("ignores repeats, non-numbers and anything that is not a list", () => {
    expect(allowedCardIds([10, 10, "11", null, 1.5], seen)).toEqual([10]);
    expect(allowedCardIds("10", seen)).toEqual([]);
    expect(allowedCardIds(undefined, seen)).toEqual([]);
  });
  it("draws at most four", () => {
    expect(allowedCardIds([10, 11, 12, 13, 14], seen)).toEqual([10, 11, 12, 13]);
  });
});

describe("overLimit", () => {
  it("allows 20 questions an hour and refuses the next", () => {
    expect(HOURLY_LIMIT).toBe(20);
    expect(overLimit(19)).toBe(false);
    expect(overLimit(20)).toBe(true);
  });
});
