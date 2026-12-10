import { createHmac, timingSafeEqual } from "node:crypto";

// The "Stop emails about X" link in an alert email works without signing in,
// so it carries a code only the server can make for that user and comedian.
function key(): string {
  const secret = process.env.INGEST_SECRET;
  if (!secret) throw new Error("INGEST_SECRET is missing");
  return createHmac("sha256", secret).update("stop-emails-link").digest("hex");
}

export function stopCode(userId: string, comedianId: number): string {
  return createHmac("sha256", key())
    .update(`${userId}:${comedianId}`)
    .digest("base64url");
}

export function stopCodeIsValid(
  userId: string,
  comedianId: number,
  code: string,
): boolean {
  const want = Buffer.from(stopCode(userId, comedianId));
  const got = Buffer.from(code);
  return want.length === got.length && timingSafeEqual(want, got);
}

export function stopUrl(appUrl: string, userId: string, comedianId: number): string {
  const params = new URLSearchParams({
    u: userId,
    c: String(comedianId),
    k: stopCode(userId, comedianId),
  });
  return `${appUrl}/unfollow?${params.toString()}`;
}
