import clsx from "clsx";
import type { PhotoProps } from "@/lib/photos";

/** Photo with a token-coloured gradient underneath, so a missing or slow image never breaks the card. */
export function Photo({ photo, className, decorative }: { photo: PhotoProps; className?: string; decorative?: boolean }) {
  return (
    <div className={clsx("overflow-hidden", !className?.includes("absolute") && "relative", className)} style={{ background: photo.fallback }}>
      {photo.src && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photo.src} alt={decorative ? "" : photo.alt} className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
      )}
    </div>
  );
}
