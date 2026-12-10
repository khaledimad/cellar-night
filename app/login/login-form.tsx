"use client";

import { useActionState, useState } from "react";
import { signIn, signUp, type AuthState } from "@/app/auth/actions";

const initial: AuthState = { error: null };

type Mode = "signin" | "signup";

const COPY: Record<
  Mode,
  { heading: string; button: string; busy: string; prompt: string; switchTo: string }
> = {
  signin: {
    heading: "Sign in",
    button: "Sign in",
    busy: "Signing in",
    prompt: "New here?",
    switchTo: "Create an account",
  },
  signup: {
    heading: "Create account",
    button: "Create account",
    busy: "Creating account",
    prompt: "Already have an account?",
    switchTo: "Sign in",
  },
};

// follow: the comedian a visitor tapped a star on before coming here.
export function LoginForm({ follow }: { follow?: { id: number; name: string } }) {
  const [signInState, signInAction, signingIn] = useActionState(signIn, initial);
  const [signUpState, signUpAction, signingUp] = useActionState(signUp, initial);
  const [mode, setMode] = useState<Mode>(follow ? "signup" : "signin");
  const [email, setEmail] = useState("");
  const [errorCleared, setErrorCleared] = useState(false);

  const busy = signingIn || signingUp;
  const state = mode === "signin" ? signInState : signUpState;
  const error = errorCleared || busy ? null : state.error;
  const copy = COPY[mode];

  function switchMode() {
    setMode(mode === "signin" ? "signup" : "signin");
    setErrorCleared(true);
  }

  return (
    <section className="card flex w-full flex-col gap-4 p-5">
      <h2 className="text-xl font-extrabold">
        {copy.heading}
      </h2>
      {follow && (
        <p className="-mt-2 text-sm font-semibold">
          Then you follow {follow.name} and get an email when they are added.
        </p>
      )}
      <form
        action={mode === "signin" ? signInAction : signUpAction}
        onSubmit={() => setErrorCleared(false)}
        className="flex w-full flex-col gap-3"
      >
        {follow && <input type="hidden" name="follow" value={follow.id} />}
        <label className="flex flex-col gap-1 text-sm text-muted">
          Email
          <input
            name="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="rounded-xl border border-line bg-card px-3 py-2.5 text-base text-ink"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm text-muted">
          Password
          <input
            key={mode}
            name="password"
            type="password"
            required
            minLength={6}
            autoComplete={mode === "signin" ? "current-password" : "new-password"}
            className="rounded-xl border border-line bg-card px-3 py-2.5 text-base text-ink"
          />
          {mode === "signup" ? (
            <span className="text-xs">At least 6 characters.</span>
          ) : null}
        </label>
        {error ? (
          <p role="alert" className="text-sm text-brand">
            {error}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={busy}
          className="btn-brand mt-1 py-3 disabled:opacity-50"
        >
          {busy ? copy.busy : copy.button}
        </button>
      </form>
      <p className="text-sm text-muted">
        {copy.prompt}{" "}
        <button
          type="button"
          onClick={switchMode}
          disabled={busy}
          className="font-semibold text-brand underline underline-offset-2"
        >
          {copy.switchTo}
        </button>
      </p>
    </section>
  );
}
