import { existsSync } from "node:fs";
import path from "node:path";
import { PHOTOS, type PhotoKey } from "@/content/photos";

export type PhotoProps = { src: string | null; alt: string; fallback: string };

/** Resolves a slot to its file if it's present and not blocked, else null (the gradient shows). */
export function photo(key: PhotoKey): PhotoProps {
  const p = PHOTOS[key];
  const exists = !p.blocked && existsSync(path.join(process.cwd(), "public/photos/1200", p.file));
  return { src: exists ? `/photos/1200/${p.file}` : null, alt: p.alt, fallback: p.fallback };
}
