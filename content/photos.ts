/**
 * Photo slots. Originals go in public/photos (kept out of git and the deploy); the app serves the
 * 1200px-wide copies in public/photos/1200 (make them with `npm run photos`). Photos are from Unsplash,
 * used under the Unsplash License (no attribution required), and never show real brands.
 * A slot whose file is missing renders its gradient, so the layout never depends on a photo.
 */
export type PhotoKey = "hero" | "water" | "travel" | "plants" | "desk";

type Slot = { file: string; alt: string; fallback: string; blocked?: string };

export const PHOTOS: Record<PhotoKey, Slot> = {
  hero: { file: "hero.jpg", alt: "A woman with a mug looking out of a bright window", fallback: "linear-gradient(135deg,#3f503d 0%,#9fb09a 55%,#f5e8c0 100%)" },
  water: { file: "water.jpg", alt: "Calm water at dusk", fallback: "radial-gradient(120% 80% at 30% 0%,#3f503d 0%,#24382a 45%,#182617 100%)" },
  travel: { file: "travel.jpg", alt: "A long beach and blue sea from above", fallback: "linear-gradient(160deg,#9fb09a 0%,#e8e4d9 60%,#f5e8c0 100%)" },
  plants: { file: "plants.jpg", alt: "Succulents on a sunny windowsill", fallback: "linear-gradient(150deg,#24382a 0%,#3f503d 50%,#9fb09a 100%)" },
  desk: { file: "desk.jpg", alt: "A quiet desk with a notebook", fallback: "linear-gradient(150deg,#ece0c8 0%,#d8d0bc 60%,#9fb09a 100%)" },
};

/** Picks a photo for a goal from its name. The number always sits beside it. */
export function goalPhoto(name: string): PhotoKey {
  const n = name.toLowerCase();
  if (/trip|travel|holiday|lisbon|vacation|wedding/.test(n)) return "travel";
  if (/laptop|course|fees|computer/.test(n)) return "desk";
  return "plants";
}
