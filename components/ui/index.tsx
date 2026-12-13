import clsx from "clsx";
import type { LucideIcon } from "lucide-react";

export function Eyebrow({ children, dark, className }: { children: React.ReactNode; dark?: boolean; className?: string }) {
  return (
    <p className={clsx("text-[12px] font-medium uppercase tracking-[0.14em]", dark ? "text-sage-400" : "text-forest-700", className)}>
      {children}
    </p>
  );
}

export function Heading({ children, as: Tag = "h1", className }: { children: React.ReactNode; as?: "h1" | "h2" | "h3"; className?: string }) {
  const size = Tag === "h1" ? "text-[26px]" : Tag === "h2" ? "text-[21px]" : "text-[18px] not-italic font-semibold";
  return <Tag className={clsx("font-serif font-bold leading-tight tracking-[-0.01em]", size, className)}>{children}</Tag>;
}

export function Card({ children, tone = "sand", className }: { children: React.ReactNode; tone?: "sand" | "forest" | "cream"; className?: string }) {
  const t = { sand: "bg-sand-200 text-ink-900", forest: "bg-forest-800 text-cream-100", cream: "bg-cream-100 text-ink-900" }[tone];
  return <div className={clsx("rounded-[var(--radius-card)] p-4", t, className)}>{children}</div>;
}

type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "dark" | "ghost" };
export function Button({ variant = "primary", className, ...rest }: BtnProps) {
  const v = {
    primary: "bg-butter-100 text-forest-900 hover:bg-butter-400",
    dark: "bg-forest-800 text-cream-100 hover:bg-forest-900",
    ghost: "bg-transparent text-forest-800 ring-1 ring-line hover:bg-sand-300",
  }[variant];
  return (
    <button
      className={clsx("pressable inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 font-serif text-[15px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-700 disabled:opacity-50", v, className)}
      {...rest}
    />
  );
}

export function Pill({ children, selected, className }: { children: React.ReactNode; selected?: boolean; className?: string }) {
  return (
    <span className={clsx("inline-flex items-center rounded-full px-3 py-1 text-[13px]", selected ? "bg-forest-800 text-cream-100" : "bg-sand-300 text-forest-800", className)}>
      {children}
    </span>
  );
}

export function ProgressBar({ value, max = 1, dark, label }: { value: number; max?: number; dark?: boolean; label?: string }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}
      className={clsx("h-1.5 w-full overflow-hidden rounded-full", dark ? "bg-forest-700" : "bg-cream-50")}>
      <div className={clsx("h-full rounded-full transition-[width] duration-500", dark ? "bg-butter-100" : "bg-forest-800")} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function StatRow({ stat, children, italic }: { stat: React.ReactNode; children: React.ReactNode; italic?: boolean }) {
  return (
    <div className="flex items-baseline gap-4 border-t border-line py-3">
      <span className={clsx("min-w-20 font-serif text-[28px] leading-none", italic && "italic text-forest-700 text-[20px]")}>{stat}</span>
      <span className="text-[14px] leading-snug">{children}</span>
    </div>
  );
}

export function IconDisc({ icon: Icon, tone = "forest", size = 40 }: { icon: LucideIcon; tone?: "forest" | "butter"; size?: number }) {
  return (
    <span className={clsx("inline-flex shrink-0 items-center justify-center rounded-full", tone === "forest" ? "bg-forest-800 text-cream-100" : "bg-butter-400 text-forest-900")}
      style={{ width: size, height: size }}>
      <Icon size={size * 0.48} strokeWidth={1.5} aria-hidden />
    </span>
  );
}

/** Flat colour tile with an icon, standing in for the app's photo tiles. */
export function Tile({ icon: Icon, title, meta, status, tone = "sand" }: { icon: LucideIcon; title: string; meta?: string; status?: string; tone?: "sand" | "forest" | "butter" }) {
  const t = { sand: "bg-sand-200 text-ink-900", forest: "bg-forest-800 text-cream-100", butter: "bg-butter-100 text-forest-900" }[tone];
  return (
    <div className={clsx("flex h-full min-h-[104px] flex-col justify-between gap-2 rounded-[var(--radius-card)] p-3", t)}>
      <Icon size={22} strokeWidth={1.5} aria-hidden />
      <div>
        <p className="font-serif text-[15px] font-semibold leading-tight">{title}</p>
        {meta && <p className="mt-0.5 text-[12px] opacity-80">{meta}</p>}
        {status && <p className="mt-1 text-[12px] font-semibold" data-testid="tile-status">{status}</p>}
      </div>
    </div>
  );
}
