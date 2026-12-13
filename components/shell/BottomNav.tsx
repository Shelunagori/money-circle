"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { Home, Flame, Users, BookOpen } from "lucide-react";

const ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/ritual", label: "Ritual", icon: Flame },
  { href: "/circle", label: "Circle", icon: Users },
  { href: "/learn", label: "Learn", icon: BookOpen },
];

export function BottomNav() {
  const path = usePathname();
  const isActive = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  return (
    <nav aria-label="Main" className="z-10 grid shrink-0 grid-cols-4 border-t border-line bg-cream-50/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
      {ITEMS.map(({ href, label, icon: Icon }) => {
        const active = isActive(href);
        return (
          <Link key={href} href={href} aria-current={active ? "page" : undefined}
            className={clsx("pressable flex min-h-[52px] flex-col items-center justify-center gap-0.5 text-[11px]", active ? "font-semibold text-forest-900" : "text-forest-700/80 hover:text-forest-900")}>
            <Icon size={21} strokeWidth={active ? 2 : 1.5} aria-hidden />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
