import { describe, expect, it } from "vitest";
import { normalizeName } from "@/lib/names";

describe("normalizeName", () => {
  it("treats the spellings of Louis C.K. as one name", () => {
    const a = normalizeName("Louis C.K.");
    expect(a).toBe("louis ck");
    expect(normalizeName("Louis CK")).toBe(a);
    expect(normalizeName("Louis C. K.")).toBe(a);
  });

  it("folds accents", () => {
    expect(normalizeName("José Alvarado")).toBe("jose alvarado");
  });

  it("turns a hyphen into a space", () => {
    expect(normalizeName("Jean-Luc Picard")).toBe("jean luc picard");
  });

  it("returns an empty string for an empty name", () => {
    expect(normalizeName("")).toBe("");
  });

  it("keeps different people apart", () => {
    expect(normalizeName("Chris Rock")).not.toBe(normalizeName("Chris Roach"));
  });
});

import { droppedComedianIds, isPlaceholderName } from "@/lib/names";

describe("isPlaceholderName", () => {
  it("catches the club's placeholder text", () => {
    expect(isPlaceholderName(normalizeName("MORE TO BE ANNOUNCED"))).toBe(true);
    expect(isPlaceholderName(normalizeName("T.B.A."))).toBe(true);
  });
  it("leaves real names alone", () => {
    expect(isPlaceholderName(normalizeName("Ryan Hamilton"))).toBe(false);
    expect(isPlaceholderName(normalizeName("Super Secret Pop Up"))).toBe(false);
  });
});

describe("droppedComedianIds", () => {
  it("returns the stored comedians the lineup no longer lists", () => {
    expect(droppedComedianIds([1, 2, 3], [1, 3])).toEqual([2]);
  });
  it("removes nothing when the lineup still lists everyone", () => {
    expect(droppedComedianIds([1, 2], [2, 1, 5])).toEqual([]);
  });
  it("removes nothing when a full lineup would lose over half its names", () => {
    expect(droppedComedianIds([1, 2, 3, 4, 5, 6], [1, 2])).toEqual([]);
  });
  it("still swaps the one name on a solo show", () => {
    expect(droppedComedianIds([1], [2])).toEqual([1]);
  });
  it("removes nothing when the page came back empty", () => {
    expect(droppedComedianIds([1, 2, 3], [])).toEqual([]);
  });
});
