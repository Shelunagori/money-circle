export const POC_NOTICE = "Unofficial POC, synthetic data, not affiliated with Mary & Pip.";

export function PocFooter() {
  return (
    <footer className="px-5 py-3 text-center text-[11px] leading-snug text-balance text-forest-700/80" data-testid="poc-footer">
      {POC_NOTICE}
    </footer>
  );
}
