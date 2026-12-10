import { describe, expect, it } from "vitest";
import { inWindow, mapOldComedian, mapOldShow } from "@/lib/history/map";

describe("mapOldShow", () => {
  it("keeps date, time, room and bill order", () => {
    const m = mapOldShow({
      date: "2026-04-09", time: "7:00 pm", venue: "MacDougal Street", lineup_id: 42420,
      billed: [{ name: "Michael Che", bill_order: 2 }, { name: "Gary Simons", bill_order: 1 }],
    });
    expect(m.showDate).toBe("2026-04-09");
    expect(m.roomRaw).toBe("MacDougal Street");
    expect(m.lineupId).toBe("42420");
    expect(m.names).toEqual([
      { nameNorm: "gary simons", position: 1 },
      { nameNorm: "michael che", position: 2 },
    ]);
    // 7 pm New York in April is 23:00 UTC.
    expect(m.startsAt.toISOString()).toBe("2026-04-09T23:00:00.000Z");
  });
  it("puts an after-midnight show on the next day", () => {
    const m = mapOldShow({ date: "2026-01-10", time: "12:30 am", venue: "Village Underground", lineup_id: null, billed: [] });
    expect(m.startsAt.toISOString()).toBe("2026-01-11T05:30:00.000Z");
    expect(m.lineupId).toBeNull();
  });
  it("drops placeholders and repeated names", () => {
    const m = mapOldShow({
      date: "2025-07-15", time: "9:35 pm", venue: "Fat Black Pussycat (Bar)", lineup_id: 1,
      billed: [{ name: "MORE TO BE ANNOUNCED", bill_order: 1 }, { name: "Erin Jackson", bill_order: 2 }, { name: "erin jackson", bill_order: 3 }],
    });
    expect(m.names).toEqual([{ nameNorm: "erin jackson", position: 1 }]);
  });
});

describe("mapOldComedian", () => {
  it("makes the photo address absolute and skips placeholders", () => {
    expect(mapOldComedian({ name: "Michael Che", website: "", headshot_url: "/wp-content/uploads/che.jpg", description: "SNL" })).toEqual({
      name: "Michael Che", nameNorm: "michael che", website: null,
      headshotUrl: "https://www.comedycellar.com/wp-content/uploads/che.jpg", description: "SNL",
    });
    expect(mapOldComedian({ name: "TBA", website: null, headshot_url: null, description: null })).toBeNull();
  });
});

describe("inWindow", () => {
  it("takes the two years before the app's first show, not after", () => {
    expect(inWindow("2024-12-10", "2024-12-10", "2026-11-14")).toBe(true);
    expect(inWindow("2026-11-13", "2024-12-10", "2026-11-14")).toBe(true);
    expect(inWindow("2026-11-14", "2024-12-10", "2026-11-14")).toBe(false);
    expect(inWindow("2024-12-09", "2024-12-10", "2026-11-14")).toBe(false);
  });
});
