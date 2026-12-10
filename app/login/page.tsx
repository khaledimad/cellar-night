import { MicMark } from "@/components/brand-mark";
import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-7 px-6 py-14">
      <div className="flex flex-col gap-3">
        <MicMark size={48} />
        <h1 className="text-4xl font-extrabold leading-none tracking-tight">
          Who&apos;s at the <span className="font-marker text-[1.25em] font-normal leading-none tracking-normal text-brand">Cellar</span>
        </h1>
        <p className="text-lg font-semibold leading-snug">
          Follow your favourite comedians. Get an email when they are added to
          a Comedy Cellar lineup.
        </p>
        <p className="text-sm text-muted">
          The lineup changes every day. We check it so you do not have to.
        </p>
      </div>
      <LoginForm />
    </main>
  );
}
