import { UserSwitcher } from "@/components/shell/UserSwitcher";
import { BottomNav } from "@/components/shell/BottomNav";
import { PocFooter } from "@/components/shell/PocFooter";

export const dynamic = "force-dynamic";

/** Phone frame on desktop, full width on a phone. */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-forest-900 sm:flex sm:items-center sm:justify-center sm:py-4">
      <div className="relative flex h-dvh w-full flex-col overflow-hidden bg-cream-50 sm:h-[min(860px,calc(100dvh-2rem))] sm:w-[400px] sm:rounded-[2.75rem] sm:shadow-2xl sm:ring-8 sm:ring-forest-800">
        <header className="flex items-center justify-between bg-forest-900 px-5 pb-3 pt-4">
          <span className="font-serif text-[15px] italic text-cream-100">Money Circle</span>
          <UserSwitcher />
        </header>
        <main className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
          {children}
          <PocFooter />
        </main>
        <BottomNav />
      </div>
    </div>
  );
}
