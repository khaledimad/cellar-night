import { Suspense } from "react";
import { signOut } from "@/app/auth/actions";
import { BrandWordmark } from "@/components/brand-wordmark";
import { RefreshOnVisit } from "@/components/refresh-on-visit";
import { ChatPanel } from "@/components/chat-panel";
import { NavLinks, NavLinksFallback } from "@/components/nav-links";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-20 border-b border-line bg-page/95 backdrop-blur">
        <div className="mx-auto w-full max-w-2xl px-4">
          <div className="flex items-center justify-between pt-3">
            <BrandWordmark />
            <form action={signOut}>
              <button className="rounded px-1 py-1 text-sm text-muted hover:text-ink">
                Sign out
              </button>
            </form>
          </div>
          <Suspense fallback={<NavLinksFallback />}>
            <NavLinks />
          </Suspense>
        </div>
      </header>
      <div className="mx-auto w-full max-w-2xl flex-1 px-4 pb-24 pt-5">
        {children}
      </div>
      <Suspense fallback={null}>
        <ChatPanel />
      </Suspense>
      <Suspense fallback={null}>
        <RefreshOnVisit />
      </Suspense>
    </div>
  );
}
