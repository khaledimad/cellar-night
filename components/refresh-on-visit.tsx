import { after, connection } from "next/server";
import { refreshIfOld } from "@/lib/ingest/on-visit";

// Starts a refresh after the response is sent when the data is old.
// connection() makes this request-time, so `after` never runs at build time.
export async function RefreshOnVisit() {
  await connection();
  after(() => refreshIfOld());
  return null;
}
