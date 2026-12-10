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
  it("the alert query reads only follows with emails on, and skips shows already emailed", async () => {
    const { PgDialect } = await import("drizzle-orm/pg-core");
    const { db } = await import("@/lib/db");
    const { sendAlerts } = await import("@/lib/alerts");
    let cond: unknown;
    const chain: Record<string, unknown> = {};
    for (const k of ["from", "innerJoin"]) chain[k] = () => chain;
    chain.where = (c: unknown) => {
      cond = c;
      return Promise.resolve([]);
    };
    (db as unknown as { select: () => unknown }).select = () => chain;
    expect(await sendAlerts([])).toEqual({ sent: 0, failed: [] });
    const q = new PgDialect().sqlToQuery(cond as never);
    expect(q.sql).toMatch(/"favourites"\."alerts_on" = \$\d+/);
    expect(q.params).toContain(true);
    expect(q.sql).toMatch(/not exists[\s\S]*alerts_sent/);
  });
});
