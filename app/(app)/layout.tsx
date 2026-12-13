import Link from "next/link";
import { UserSwitcher } from "@/components/shell/UserSwitcher";
import { BottomNav } from "@/components/shell/BottomNav";
import { IntroSheet } from "@/components/shell/IntroSheet";
import { INTRO_COOKIE } from "@/lib/intro";
import { cookies } from "next/headers";

export const dynamic = "force-dynamic";

/** Phone frame on desktop, full width on a phone. */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const seenIntro = (await cookies()).has(INTRO_COOKIE);
  return (
    <div className="min-h-dvh bg-forest-900 sm:flex sm:items-center sm:justify-center sm:py-4">
      <div className="relative flex h-dvh w-full flex-col overflow-hidden bg-cream-50 sm:h-[min(860px,calc(100dvh-2rem))] sm:w-[400px] sm:rounded-[2.75rem] sm:shadow-2xl sm:ring-8 sm:ring-forest-800">
        <header className="flex items-center justify-between border-b border-line/60 bg-cream-50 px-5 pb-2 pt-3">
          <div className="leading-tight">
            <span className="block font-serif text-[14px] italic text-forest-700">Money Circle</span>
            <Link href="/review" className="block text-[10px] text-forest-700 underline-offset-2 hover:underline">Concept by Shailendra</Link>
          </div>
          <UserSwitcher />
        </header>
        <main className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
          {children}
        </main>
        <BottomNav />
        {/* Bottom sheets and full-screen flows portal in here, so they stay inside the phone frame. */}
        <div id="sheet-root" className="pointer-events-none absolute inset-0 z-40 empty:hidden" />
        <IntroSheet show={!seenIntro} />
      </div>
    </div>
  );
}
