export const POC_NOTICE = "Unofficial POC, synthetic data, not affiliated with Mary & Pip.";

/** Small, always-on disclaimer. Shown on every screen; kept subtle so it doesn't compete with the UI. */
export function PocNotice({ tone = "light", className = "" }: { tone?: "light" | "dark"; className?: string }) {
  return (
    <p data-testid="poc-notice" className={`text-center text-[10px] leading-tight ${tone === "dark" ? "text-cream-50/80" : "text-forest-700"} ${className}`}>
      {POC_NOTICE}
    </p>
  );
}
