"use server";

import { redirect } from "next/navigation";
import { stopCodeIsValid } from "@/lib/alerts/links";
import { setAlertsOn } from "@/lib/queries/favourites";

// Turns emails off for one comedian from an email link; the follow stays, so
// their shows still appear on My shows. No sign-in: the code in
// the link proves it was made by this server for this user and comedian.
export async function stopEmailsAction(formData: FormData): Promise<void> {
  const userId = String(formData.get("u") ?? "");
  const comedianId = Number(formData.get("c"));
  const code = String(formData.get("k") ?? "");
  const params = new URLSearchParams({ u: userId, c: String(comedianId), k: code });
  if (
    !/^[0-9a-f-]{36}$/i.test(userId) ||
    !Number.isInteger(comedianId) ||
    !stopCodeIsValid(userId, comedianId, code)
  ) {
    redirect(`/unfollow?${params.toString()}`);
  }
  await setAlertsOn(userId, comedianId, false);
  params.set("done", "1");
  redirect(`/unfollow?${params.toString()}`);
}
