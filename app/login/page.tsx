import Link from "next/link";
import { Suspense } from "react";
import { MicMark } from "@/components/brand-mark";
import { followIdFrom } from "@/lib/access";
import { getComedianName } from "@/lib/queries/comedians";
import { LoginForm } from "./login-form";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

// The form, told who the visitor wanted to follow when they came from a star.
async function FormWithFollow({ searchParams }: { searchParams: SearchParams }) {
  const id = followIdFrom((await searchParams).follow);
  const name = id === null ? null : await getComedianName(id);
  return <LoginForm follow={id !== null && name ? { id, name } : undefined} />;
}

export default function LoginPage({ searchParams }: { searchParams: SearchParams }) {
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
      {/* The placeholder takes no typing, so nothing typed is lost when the
          real form arrives knowing who the visitor wanted to follow. */}
      <Suspense
        fallback={
          <section aria-busy="true" className="card min-h-[340px] w-full p-5 text-sm text-muted">
            Loading
          </section>
        }
      >
        <FormWithFollow searchParams={searchParams} />
      </Suspense>
      <Link href="/lineups" className="text-center text-sm font-semibold text-brand underline underline-offset-2">
        Just looking? See all lineups
      </Link>
    </main>
  );
}
