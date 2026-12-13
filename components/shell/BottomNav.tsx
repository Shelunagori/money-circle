import Link from "next/link";
import { Home, Flame, Users, BookOpen } from "lucide-react";

const ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/ritual", label: "Ritual", icon: Flame },
  { href: "/circle", label: "Circle", icon: Users },
  { href: "/learn", label: "Learn", icon: BookOpen },
];

export function BottomNav() {
  return (
    <nav aria-label="Main" className="sticky bottom-0 z-10 grid grid-cols-4 border-t border-line bg-cream-50/95 backdrop-blur">
      {ITEMS.map(({ href, label, icon: Icon }) => (
        <Link key={href} href={href} className="flex flex-col items-center gap-0.5 py-2 text-[11px] text-forest-700 hover:text-forest-900">
          <Icon size={20} strokeWidth={1.5} aria-hidden />
          {label}
        </Link>
      ))}
    </nav>
  );
}
