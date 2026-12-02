import { beforeEach, describe, expect, it, vi } from "vitest";

const checkFreshness = vi.hoisted(() => vi.fn());
const notifyOwner = vi.hoisted(() => vi.fn());
vi.mock("@/lib/health", async (orig) => ({
  ...(await orig<typeof import("@/lib/health")>()),
  checkFreshness,
}));
vi.mock("@/lib/ops/notify", () => ({ notifyOwner }));
vi.mock("@/lib/db", () => ({ db: {} }));

import { GET } from "@/app/api/health/route";
import { percentileGapHours } from "@/lib/health";

const at = (h: number) => new Date(Date.UTC(2026, 0, 1) + h * 3_600_000);

describe("percentileGapHours", () => {
  it("interpolates like percentile_cont", () => {
    // gaps: 1,2,3,4,5,6 -> p0.9 at position 4.5 -> 5.5
    const times = [0, 1, 3, 6, 10, 15, 21].map(at);
    expect(percentileGapHours(times)).toBeCloseTo(5.5, 6);
    expect(percentileGapHours(times, 0.5)).toBeCloseTo(3.5, 6);
  });
  it("is order independent", () => {
    const times = [21, 0, 10, 3, 15, 6, 1].map(at);
    expect(percentileGapHours(times)).toBeCloseTo(5.5, 6);
  });
  it("returns null with fewer than 5 gaps", () => {
    expect(percentileGapHours([0, 2, 4, 6, 8].map(at))).toBeNull();
    expect(percentileGapHours([])).toBeNull();
  });
});

describe("GET /api/health", () => {
  beforeEach(() => {
    process.env.INGEST_SECRET = "health-secret";
    checkFreshness.mockReset();
    notifyOwner.mockReset();
  });
  const req = (secret?: string, q = "") =>
    new Request(`http://localhost/api/health${q}`, {
      headers: secret ? { "x-ingest-secret": secret } : {},
    });
  const fresh = { lastRefreshAt: "x", hoursSince: 1, thresholdHours: 3, stale: false };
  const stale = { lastRefreshAt: "x", hoursSince: 9, thresholdHours: 3, stale: true };

  it("401 without the secret", async () => {
    expect((await GET(req())).status).toBe(401);
    expect((await GET(req("nope"))).status).toBe(401);
    expect(checkFreshness).not.toHaveBeenCalled();
  });
  it("200 when fresh, no email", async () => {
    checkFreshness.mockResolvedValue(fresh);
    const res = await GET(req("health-secret"));
    expect(res.status).toBe(200);
    expect((await res.json()).notified).toBe(false);
    expect(notifyOwner).not.toHaveBeenCalled();
  });
  it("503 and emails when stale; passes maxAgeMinutes", async () => {
    checkFreshness.mockResolvedValue(stale);
    notifyOwner.mockResolvedValue(undefined);
    const res = await GET(req("health-secret", "?maxAgeMinutes=90"));
    expect(res.status).toBe(503);
    expect((await res.json()).notified).toBe(true);
    expect(notifyOwner).toHaveBeenCalledTimes(1);
    expect(checkFreshness).toHaveBeenCalledWith(90);
  });
  it("503 with notifyError when the email fails", async () => {
    checkFreshness.mockResolvedValue(stale);
    notifyOwner.mockRejectedValue(new Error("smtp down"));
    const res = await GET(req("health-secret"));
    const body = await res.json();
    expect(res.status).toBe(503);
    expect(body.notified).toBe(false);
    expect(body.notifyError).toBe("smtp down");
  });
});
