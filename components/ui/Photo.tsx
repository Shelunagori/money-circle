import Image from "next/image";
import clsx from "clsx";
import type { PhotoProps } from "@/lib/photos";

/**
 * Photo via next/image: resized and modern-format per device, with a blurred placeholder so it never
 * pops in from blank. The token gradient sits underneath for the moment before the blur paints.
 * `priority` is for the one above-the-fold hero (Next 16: preload + eager + high fetch priority).
 */
export function Photo({ photo, className, decorative, sizes = "50vw", priority }: { photo: PhotoProps; className?: string; decorative?: boolean; sizes?: string; priority?: boolean }) {
  return (
    <div className={clsx("overflow-hidden", !className?.includes("absolute") && "relative", className)} style={{ background: photo.fallback }}>
      {photo.src && (
        <Image src={photo.src} alt={decorative ? "" : photo.alt} fill sizes={sizes} placeholder="blur" className="object-cover"
          {...(priority ? { preload: true, loading: "eager" as const, fetchPriority: "high" as const } : {})} />
      )}
    </div>
  );
}
