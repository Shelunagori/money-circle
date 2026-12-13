export function Avatar({ name, color, size = 32 }: { name: string; color: string; size?: number }) {
  return (
    <span aria-hidden className="inline-flex shrink-0 items-center justify-center rounded-full font-serif font-semibold text-forest-900"
      style={{ background: color, width: size, height: size, fontSize: size * 0.42 }}>
      {name[0]}
    </span>
  );
}
