import type { StaticImageData } from "next/image";
import { PHOTOS, type PhotoKey } from "@/content/photos";
// Static imports: Next knows each size up front and generates a tiny blurred placeholder at build time.
import hero from "@/public/photos/1200/hero.jpg";
import water from "@/public/photos/1200/water.jpg";
import travel from "@/public/photos/1200/travel.jpg";
import plants from "@/public/photos/1200/plants.jpg";
import desk from "@/public/photos/1200/desk.jpg";

const FILES: Record<PhotoKey, StaticImageData> = { hero, water, travel, plants, desk };

export type PhotoProps = { src: StaticImageData | null; alt: string; fallback: string };

/** Resolves a slot to its image (null if blocked, so the gradient shows instead). */
export function photo(key: PhotoKey): PhotoProps {
  const p = PHOTOS[key];
  return { src: p.blocked ? null : FILES[key], alt: p.alt, fallback: p.fallback };
}
