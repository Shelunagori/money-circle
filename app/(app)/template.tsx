/** Re-mounts on every navigation, so each screen slides in (cut to nothing under reduced motion). */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-enter flex min-h-full flex-col">{children}</div>;
}
