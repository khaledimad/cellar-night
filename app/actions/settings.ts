"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/components/session";
import { setAlertMode } from "@/lib/queries/settings";

export async function setAlertModeAction(mode: "now" | "daily"): Promise<void> {
  const user = await getCurrentUser();
  await setAlertMode(user.id, mode === "daily" ? "daily" : "now");
  revalidatePath("/");
}
