import { describe, expect, it } from "vitest";
import { shouldRefresh } from "@/lib/ingest/on-visit";

const now = new Date("2026-12-02T18:00:00Z");
const ago = (min: number) => new Date(now.getTime() - min * 60_000);

describe("shouldRefresh", () => {
  it("is false when the data is fresh", () => {
    expect(shouldRefresh(now, ago(10), ago(11))).toBe(false);
  });
  it("is true at 31 minutes old with no recent start", () => {
    expect(shouldRefresh(now, ago(31), ago(32))).toBe(true);
  });
  it("is false when old but a run started 5 minutes ago", () => {
    expect(shouldRefresh(now, ago(120), ago(5))).toBe(false);
  });
  it("is true when there are no runs at all", () => {
    expect(shouldRefresh(now, null, null)).toBe(true);
  });
});
