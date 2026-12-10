import { describe, expect, it } from "vitest";
import { formatShowDay, tidyCredits, lastOnText, playedText } from "@/components/format";

describe("history lines", () => {
  it("names the month, and the year when it is not this year", () => {
    expect(lastOnText("2026-04-09", "2026-12-10")).toBe("Last on in April");
    expect(lastOnText("2025-11-30", "2026-12-10")).toBe("Last on in November 2025");
  });
  it("counts times played", () => {
    expect(playedText(41)).toBe("Played 41 times in 2 years");
    expect(playedText(1)).toBe("Played 1 time in 2 years");
    expect(playedText(0)).toBe("");
  });
});

describe("tidyCredits", () => {
  it("turns the club's capitals into readable text and drops a leading FROM", () => {
    expect(tidyCredits("FROM THE TONIGHT SHOW, HOUR SPECIAL ON NETFLIX")).toBe(
      "The Tonight Show, Hour Special on Netflix",
    );
  });
  it("keeps network names in capitals", () => {
    expect(tidyCredits("SHOWTIME, HBO, MTV'S WILD N OUT")).toBe(
      "Showtime, HBO, MTV's Wild N Out",
    );
  });
  it("leaves text that is not in capitals alone", () => {
    expect(tidyCredits("Host of The Raw Report")).toBe("Host of The Raw Report");
  });
  it("returns an empty string for no credits", () => {
    expect(tidyCredits(null)).toBe("");
  });
});

describe("formatShowDay", () => {
  it("says Tonight for today's date", () => {
    expect(formatShowDay("2026-12-10", "2026-12-10")).toBe("Tonight");
  });
  it("gives the date otherwise", () => {
    expect(formatShowDay("2026-12-11", "2026-12-10")).toBe("Fri, Dec 11");
  });
});
