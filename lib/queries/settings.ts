import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { userSettings } from "@/lib/db/schema";

export type AlertMode = "now" | "daily";

export async function getAlertMode(userId: string): Promise<AlertMode> {
  const [row] = await db
    .select({ mode: userSettings.alertMode })
    .from(userSettings)
    .where(eq(userSettings.userId, userId));
  return row?.mode === "daily" ? "daily" : "now";
}

export async function setAlertMode(userId: string, mode: AlertMode): Promise<void> {
  await db
    .insert(userSettings)
    .values({ userId, alertMode: mode })
    .onConflictDoUpdate({ target: userSettings.userId, set: { alertMode: mode } });
}
