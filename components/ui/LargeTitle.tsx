"use client";
import { useEffect, useRef, useState } from "react";
import clsx from "clsx";

/**
 * iOS-style large title: big serif title in the content; once it scrolls under the top edge,
 * a compact bar with the small title fades in and sticks.
 */
export function LargeTitle({ title, eyebrow, sub, right }: { title: string; eyebrow?: string; sub?: React.ReactNode; right?: React.ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null);
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setCompact(!e.isIntersecting && e.boundingClientRect.top < e.rootBounds!.top + 80), { threshold: 0, rootMargin: "-64px 0px 0px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <>
      {/* Zero-height sticky anchor at the very top of the scroller, so the hidden bar takes no space. */}
      <div className="sticky -top-5 z-20 -mx-5 -mt-5 mb-5 h-0">
        <div aria-hidden={!compact} className={clsx(
          "absolute inset-x-0 top-0 flex h-11 items-center justify-center border-b bg-cream-50 transition-opacity duration-200",
          compact ? "border-line opacity-100" : "pointer-events-none border-transparent opacity-0",
        )}>
          <span className="max-w-[80%] truncate font-serif text-[16px] font-semibold">{title}</span>
        </div>
      </div>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          {eyebrow && <p className="text-[12px] font-bold uppercase tracking-[0.18em] text-forest-700">{eyebrow}</p>}
          <h1 ref={ref} className="font-serif text-[32px] font-medium italic leading-[1.1] tracking-[-0.01em]">{title}</h1>
          {sub && <div className="mt-1.5 text-[14px] text-forest-700">{sub}</div>}
        </div>
        {right}
      </div>
    </>
  );
}
