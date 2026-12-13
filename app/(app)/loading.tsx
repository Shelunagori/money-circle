/** Shown while a screen's data loads (slow network): a calm skeleton instead of a frozen page. */
export default function Loading() {
  return (
    <div className="space-y-4" role="status" aria-label="Loading" data-testid="page-loading">
      <div className="h-3 w-24 animate-pulse rounded-full bg-sand-200 motion-reduce:animate-none" />
      <div className="h-8 w-3/4 animate-pulse rounded-xl bg-sand-200 motion-reduce:animate-none" />
      <div className="h-28 animate-pulse rounded-[var(--radius-card)] bg-sand-200 motion-reduce:animate-none" />
      <div className="h-16 animate-pulse rounded-2xl bg-sand-200 motion-reduce:animate-none" />
      <div className="h-16 animate-pulse rounded-2xl bg-sand-200 motion-reduce:animate-none" />
      <span className="sr-only">Loading…</span>
    </div>
  );
}
