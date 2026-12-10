import Link from "next/link";
import { Suspense } from "react";
import { eq } from "drizzle-orm";
import { Avatar } from "@/components/avatar";
import { MicMark } from "@/components/brand-mark";
import { stopCodeIsValid } from "@/lib/alerts/links";
import { db } from "@/lib/db";
import { comedians } from "@/lib/db/schema";
import { stopEmailsAction } from "./actions";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

function one(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

// Where the "Stop emails about X" link in an alert email lands. Opening the
// page changes nothing (mail apps open links on their own); the button does.
export default function UnfollowPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 px-6 py-14">
      <Link href="/" className="flex items-center gap-2 font-marker text-[22px] leading-none">
        <MicMark />
        <span>
          Who&apos;s at the <span className="text-[1.2em] text-brand">Cellar</span>
        </span>
      </Link>
      <Suspense fallback={<p className="text-sm text-muted">Loading</p>}>
        <Stop searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Stop({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const userId = one(params.u);
  const comedianId = Number(one(params.c));
  const code = one(params.k);
  const done = one(params.done) === "1";

  const valid =
    /^[0-9a-f-]{36}$/i.test(userId) &&
    Number.isInteger(comedianId) &&
    stopCodeIsValid(userId, comedianId, code);
  const [comedian] = valid
    ? await db
        .select({ name: comedians.name, headshotUrl: comedians.headshotUrl })
        .from(comedians)
        .where(eq(comedians.id, comedianId))
    : [];

  if (!comedian) {
    return (
      <div className="card flex flex-col gap-3">
        <p className="font-bold">This link does not work any more.</p>
        <p className="text-sm text-muted">
          Sign in to change who you follow.
        </p>
        <Link href="/" className="btn-brand self-start">
          Open the app
        </Link>
      </div>
    );
  }

  return (
    <div className="card flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <Avatar name={comedian.name} src={comedian.headshotUrl} size="lg" />
        <p className="text-lg font-extrabold leading-tight">
          {done
            ? `Done. No more emails about ${comedian.name}.`
            : `Stop emails about ${comedian.name}?`}
        </p>
      </div>
      {done ? (
        <p className="text-sm text-muted">
          They stay on your list, so their shows still appear on My shows.
          Changed your mind? Sign in and tap their bell.
        </p>
      ) : (
        <form action={stopEmailsAction}>
          <input type="hidden" name="u" value={userId} />
          <input type="hidden" name="c" value={comedianId} />
          <input type="hidden" name="k" value={code} />
          <button type="submit" className="btn-brand w-full py-3">
            Stop emails about {comedian.name}
          </button>
        </form>
      )}
      <Link href="/" className="text-sm font-semibold text-brand underline">
        Manage who you follow
      </Link>
    </div>
  );
}
