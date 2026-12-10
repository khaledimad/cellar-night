import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => ({ db: {} }));
vi.mock("@/lib/ops/notify", () => ({ notifyOwner: vi.fn() }));

import { renderAlertEmail, type AlertItem } from "@/lib/alerts";
import { dailyDue, dailySendsNow } from "@/lib/alerts/daily";
import { stopCode, stopCodeIsValid, stopUrl } from "@/lib/alerts/links";
import { bookingUrl } from "@/lib/booking";

const USER = "55336529-a5dd-4695-b1c7-7d86b4e1ee90";

process.env.INGEST_SECRET = "test-secret";

function item(over: Partial<AlertItem>): AlertItem {
  return {
    showId: 1,
    comedianId: 7,
    comedianName: "Ryan Hamilton",
    headshotUrl: "https://example.com/ryan.jpg",
    credits: "FROM THE TONIGHT SHOW",
    showDate: "2026-12-11",
    showTime: "9:00 pm",
    startsAt: new Date("2026-12-12T02:00:00Z"),
    room: "MacDougal Street",
    capacity: 180,
    booked: 116,
    ...over,
  };
}

describe("renderAlertEmail", () => {
  const items = [
    item({}),
    item({ showId: 2, showDate: "2026-12-12", showTime: "11:30 pm", startsAt: new Date("2026-12-13T04:30:00Z"), capacity: 100, booked: 100 }),
    item({ showId: 2, comedianId: 9, comedianName: "Erin Jackson", headshotUrl: null, showDate: "2026-12-12", showTime: "11:30 pm", startsAt: new Date("2026-12-13T04:30:00Z"), capacity: 100, booked: 100 }),
  ];
  const email = renderAlertEmail(items, { appUrl: "https://app.test", userId: USER });

  it("has one card per comedian per show, each with the Cellar's own booking link", () => {
    const links = email.html.match(/href="https:\/\/www\.comedycellar\.com[^"]*"/g) ?? [];
    expect(links).toHaveLength(3);
    expect(email.html).toContain(bookingUrl("2026-12-11", "9:00 pm").replace(/&/g, "&amp;"));
    expect(email.html).toContain(bookingUrl("2026-12-12", "11:30 pm").replace(/&/g, "&amp;"));
  });

  it("shows seats left, and standby for a sold-out show", () => {
    expect(email.html).toContain("64 seats left");
    expect(email.html).toContain("Standby details");
  });

  it("has a stop link for each comedian and none for anyone else", () => {
    expect(email.html).toContain(stopUrl("https://app.test", USER, 7).replace(/&/g, "&amp;"));
    expect(email.html).toContain(stopUrl("https://app.test", USER, 9).replace(/&/g, "&amp;"));
    expect(email.html.match(/Stop emails about/g)).toHaveLength(2);
    expect(email.text).toContain(stopUrl("https://app.test", USER, 7));
  });

  it("names the comedians in the subject", () => {
    expect(email.subject).toBe(
      "2 new shows with Ryan Hamilton and Erin Jackson at the Comedy Cellar",
    );
    expect(renderAlertEmail([item({})]).subject).toBe(
      "Ryan Hamilton is on 1 new show at the Comedy Cellar",
    );
  });

  it("draws a card without a seats line when seat counts have not loaded", () => {
    const html = renderAlertEmail([item({ capacity: null, booked: null })]).html;
    expect(html).not.toContain("seats left");
    expect(html).toContain(">Reserve<");
  });

  it("escapes a name with special characters", () => {
    const html = renderAlertEmail([item({ comedianName: 'Tom & "Jerry" <b>' })]).html;
    expect(html).toContain("Tom &amp; &quot;Jerry&quot; &lt;b&gt;");
    expect(html).not.toContain("<b>");
  });

  it("names three comedians, then counts the rest", () => {
    const four = ["A One", "B Two", "C Three", "D Four"].map((comedianName, n) =>
      item({ comedianId: n + 1, comedianName }),
    );
    expect(renderAlertEmail(four.slice(0, 3)).subject).toBe(
      "1 new show with A One, B Two and C Three at the Comedy Cellar",
    );
    expect(renderAlertEmail(four).subject).toBe(
      "1 new show with A One, B Two and 2 more at the Comedy Cellar",
    );
  });

  it("leaves out stop links when it does not know the user", () => {
    expect(renderAlertEmail([item({})]).html).not.toContain("Stop emails about");
  });
});

describe("stop link code", () => {
  it("accepts the code made for that user and comedian", () => {
    expect(stopCodeIsValid(USER, 7, stopCode(USER, 7))).toBe(true);
  });
  it("refuses a code made for a different comedian or user, or an altered one", () => {
    expect(stopCodeIsValid(USER, 8, stopCode(USER, 7))).toBe(false);
    expect(stopCodeIsValid("00000000-0000-0000-0000-000000000000", 7, stopCode(USER, 7))).toBe(false);
    expect(stopCodeIsValid(USER, 7, stopCode(USER, 7).slice(0, -1) + "x")).toBe(false);
    expect(stopCodeIsValid(USER, 7, "")).toBe(false);
  });
});

describe("dailySendsNow", () => {
  const sentThisMorning = new Date("2026-12-10T14:05:00Z");
  const now = new Date("2026-12-10T15:00:00Z");
  it("sends at once when a waiting show starts within 24 hours", () => {
    expect(dailySendsNow(now, sentThisMorning, [new Date("2026-12-11T02:00:00Z")])).toBe(true);
  });
  it("holds shows further out for the next morning", () => {
    expect(dailySendsNow(now, sentThisMorning, [new Date("2026-12-13T02:00:00Z")])).toBe(false);
  });
  it("sends when the daily email is due", () => {
    expect(dailySendsNow(new Date("2026-12-11T14:10:00Z"), sentThisMorning, [new Date("2026-12-20T02:00:00Z")])).toBe(true);
  });
});

describe("dailyDue", () => {
  // 9 am in New York is 14:00 UTC in December.
  it("waits until 9 am New York", () => {
    expect(dailyDue(new Date("2026-12-10T13:30:00Z"), null)).toBe(false);
    expect(dailyDue(new Date("2026-12-10T14:05:00Z"), null)).toBe(true);
  });
  it("sends once per New York day", () => {
    const sentThisMorning = new Date("2026-12-10T14:05:00Z");
    expect(dailyDue(new Date("2026-12-10T22:00:00Z"), sentThisMorning)).toBe(false);
    expect(dailyDue(new Date("2026-12-11T03:00:00Z"), sentThisMorning)).toBe(false);
    expect(dailyDue(new Date("2026-12-11T14:10:00Z"), sentThisMorning)).toBe(true);
  });
});
