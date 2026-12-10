"use server";

import { redirect } from "next/navigation";
import { followIdFrom } from "@/lib/access";
import { getComedianName } from "@/lib/queries/comedians";
import { starComedian } from "@/lib/queries/favourites";
import { createSupabaseServerClient } from "@/lib/supabase/server";

// email is handed back so the form keeps it after a failed attempt.
export type AuthState = { error: string | null; email?: string };

function readCredentials(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  return { email, password };
}

// Follows the comedian the visitor tapped before signing in, if the form
// carried one. A problem here never blocks the sign-in.
async function followCarried(userId: string | undefined, formData: FormData) {
  const comedianId = followIdFrom(formData.get("follow"));
  if (!userId || comedianId === null) return;
  try {
    if (await getComedianName(comedianId)) await starComedian(userId, comedianId);
  } catch (e) {
    console.error("follow after sign-in failed", e);
  }
}

export async function signUp(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const { email, password } = readCredentials(formData);
  if (!email || !password) {
    return { error: "Enter an email and a password.", email };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) {
    return { error: error.message, email };
  }
  if (!data.session) {
    return { error: "Account created. Sign in to continue.", email };
  }
  await followCarried(data.user?.id, formData);
  redirect("/");
}

export async function signIn(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const { email, password } = readCredentials(formData);
  if (!email || !password) {
    return { error: "Enter an email and a password.", email };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    return { error: error.message, email };
  }
  await followCarried(data.user?.id, formData);
  redirect("/");
}

export async function signOut() {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect("/login");
}
