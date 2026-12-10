import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => ({ db: {} }));
vi.mock("@/lib/ops/notify", () => ({ notifyOwner: vi.fn() }));

import { deliverAlerts, type UserAlert } from "@/lib/alerts";

const alert = (userId: string): UserAlert => ({ userId, pairs: [] });

describe("deliverAlerts", () => {
  it("keeps sending after one user fails and records only the sent ones", async () => {
    const sentTo: string[] = [];
    const recorded: string[] = [];
    const result = await deliverAlerts(
      [alert("a"), alert("b"), alert("c")],
      async (x) => {
        if (x.userId === "b") throw new Error("smtp down");
        sentTo.push(x.userId);
      },
      async (x) => {
        recorded.push(x.userId);
      },
    );
    expect(sentTo).toEqual(["a", "c"]);
    expect(recorded).toEqual(["a", "c"]);
    expect(result.sent).toBe(2);
    expect(result.failed).toEqual([{ userId: "b", reason: "smtp down" }]);
  });

  it("does not record a user whose record step is never reached", async () => {
    const record = vi.fn();
    const result = await deliverAlerts(
      [alert("x")],
      async () => {
        throw new Error("no email address");
      },
      record,
    );
    expect(record).not.toHaveBeenCalled();
    expect(result.failed[0].reason).toBe("no email address");
  });
});

describe("per-comedian email switch", () => {
  it("the alert query only reads follows with emails on", async () => {
    const { readFileSync } = await import("node:fs");
    const src = readFileSync("lib/alerts/index.ts", "utf8");
    expect(src).toContain("eq(favourites.alertsOn, true)");
  });
});
