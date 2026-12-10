// Where a request goes when nobody is signed in. All lineups is open to
// everyone; following, My shows and the chat need an account.
export function signedOutRoute(
  pathname: string,
): "pass" | "lineups" | "api401" | "login" {
  if (pathname === "/lineups") return "pass";
  if (pathname === "/") return "lineups";
  if (pathname.startsWith("/api/")) return "api401";
  return "login";
}

// The comedian a visitor tapped Follow on before signing in, carried through
// the login page as ?follow=<id>. Null unless it is a plain positive number.
export function followIdFrom(value: unknown): number | null {
  const raw = Array.isArray(value) ? value[0] : value;
  if (typeof raw !== "string" || !/^[1-9]\d{0,8}$/.test(raw)) return null;
  return Number(raw);
}
