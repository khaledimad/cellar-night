import { describe, expect, it } from "vitest";
import { followIdFrom, signedOutRoute } from "@/lib/access";

describe("signedOutRoute: where a visitor who is not signed in goes", () => {
  it("lets All lineups through", () => {
    expect(signedOutRoute("/lineups")).toBe("pass");
  });
  it("sends the front page to All lineups", () => {
    expect(signedOutRoute("/")).toBe("lineups");
  });
  it("refuses API calls with a 401", () => {
    expect(signedOutRoute("/api/ask")).toBe("api401");
  });
  it("sends everything else to the login page", () => {
    expect(signedOutRoute("/lineups/extra")).toBe("login");
    expect(signedOutRoute("/anything")).toBe("login");
  });
});

describe("followIdFrom: the comedian to follow after signing in", () => {
  it("reads a whole positive number", () => {
    expect(followIdFrom("42")).toBe(42);
    expect(followIdFrom(["7", "9"])).toBe(7);
  });
  it("gives null for anything else", () => {
    for (const bad of [undefined, null, "", "abc", "-3", "0", "1.5", "12abc", "99999999999"]) {
      expect(followIdFrom(bad)).toBeNull();
    }
  });
});
