"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

/**
 * Bottom sheet that slides up inside the phone frame (portal into #sheet-root).
 * Tap the backdrop or press Escape to close; focus moves into the sheet and back on close.
 */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  const [root, setRoot] = useState<HTMLElement | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => setRoot(document.getElementById("sheet-root")), []);
  useEffect(() => {
    if (!open) return;
    const back = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    panel.current?.querySelector<HTMLElement>("button, a, input, textarea")?.focus();
    return () => { document.removeEventListener("keydown", onKey); back?.focus?.(); };
  }, [open, onClose]);
  if (!open || !root) return null;
  return createPortal(
    <div className="pointer-events-auto absolute inset-0 z-50 flex flex-col justify-end">
      <div className="sheet-backdrop absolute inset-0 bg-ink-900/40" onClick={onClose} aria-hidden />
      <div ref={panel} role="dialog" aria-modal="true" aria-label={title}
        className="sheet-panel relative max-h-[85%] overflow-y-auto rounded-t-[28px] bg-cream-50 px-5 pb-8 pt-3 shadow-2xl">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-sand-300" aria-hidden />
        <p className="mb-3 font-serif text-[20px] font-semibold">{title}</p>
        {children}
      </div>
    </div>,
    root,
  );
}
