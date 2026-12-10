import { describe, expect, it } from "vitest";
import { planStaleShows } from "@/lib/ingest/stale";

const show = (id: number, showTime: string, comedianIds: number[]) => ({ id, showTime, comedianIds });

describe("planStaleShows", () => {
  it("pairs a respelled room's old copy with the listed show at the same time", () => {
    const stored = [show(1, "6:45 pm", [1, 2, 3]), show(2, "6:45 pm", [1, 2, 3]), show(3, "8:45 pm", [4, 5])];
    expect(planStaleShows(stored, [2, 3])).toEqual([{ id: 1, twinId: 2 }]);
  });
  it("marks a show that left the page with no twin", () => {
    const stored = [show(1, "6:45 pm", [1, 2]), show(2, "7:00 pm", [8, 9]), show(3, "9:00 pm", [4])];
    expect(planStaleShows(stored, [2, 3])).toEqual([{ id: 1, twinId: null }]);
  });
  it("does not pair shows at the same time with different lineups", () => {
    const stored = [show(1, "7:00 pm", [1, 2, 3]), show(2, "7:00 pm", [7, 8, 9]), show(3, "9:00 pm", [4])];
    expect(planStaleShows(stored, [2, 3])).toEqual([{ id: 1, twinId: null }]);
  });
  it("removes nothing when the page listed no shows", () => {
    expect(planStaleShows([show(1, "7:00 pm", [1])], [])).toEqual([]);
  });
  it("removes nothing when over half the date would go", () => {
    const stored = [show(1, "7:00 pm", [1]), show(2, "8:00 pm", [2]), show(3, "9:00 pm", [3])];
    expect(planStaleShows(stored, [3])).toEqual([]);
  });
});
