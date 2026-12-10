import Link from "next/link";
import { Suspense } from "react";
import { signOut } from "@/app/auth/actions";
import { BrandWordmark } from "@/components/brand-wordmark";
import { RefreshOnVisit } from "@/components/refresh-on-visit";
import { ChatPanel } from "@/components/chat-panel";
import { NavLinks, NavLinksFallback } from "@/components/nav-links";
import { getOptionalUser } from "@/components/session";

// Sign out for a signed-in user, Sign in for a visitor.
async function AccountLink() {
  const user = await getOptionalUser();
  if (!user) {
    return (
      <Link href="/login" className="rounded px-1 py-1 text-sm font-semibold text-brand">
        Sign in
      </Link>
    );
  }
  return (
    <form action={signOut}>
      <button className="rounded px-1 py-1 text-sm text-muted hover:text-ink">
        Sign out
      </button>
    </form>
  );
}

async function Nav() {
  return <NavLinks visitor={!(await getOptionalUser())} />;
}

// Only a signed-in visit can start a refresh; the timer covers everyone else.
async function RefreshForUser() {
  return (await getOptionalUser()) ? <RefreshOnVisit /> : null;
}

// The chat needs an account, so visitors do not get the button.
async function ChatForUser() {
  return (await getOptionalUser()) ? <ChatPanel /> : null;
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-20 border-b border-line bg-page/95 backdrop-blur">
        <div className="mx-auto w-full max-w-2xl px-4">
          <div className="flex items-center justify-between pt-3">
            <BrandWordmark />
            <Suspense fallback={null}>
              <AccountLink />
            </Suspense>
          </div>
          <Suspense fallback={<NavLinksFallback />}>
            <Nav />
          </Suspense>
        </div>
      </header>
      <div className="mx-auto w-full max-w-2xl flex-1 px-4 pb-24 pt-5">
        {children}
      </div>
      <Suspense fallback={null}>
        <ChatForUser />
      </Suspense>
      <Suspense fallback={null}>
        <RefreshForUser />
      </Suspense>
    </div>
  );
}
