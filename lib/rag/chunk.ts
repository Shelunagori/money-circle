import type { Lesson } from "@/content/lessons";

export interface Chunk { slug: string; step: number; text: string }

/** One chunk per lesson step; long steps are split on sentence boundaries. */
export function chunkLessons(lessons: Lesson[], maxLen = 600): Chunk[] {
  const out: Chunk[] = [];
  for (const l of lessons) {
    l.steps.forEach((s, i) => {
      const prefix = `${l.title} · Step ${i + 1}: ${s.title}. `;
      const sentences = s.body.match(/[^.!?]+[.!?]+/g)?.map((x) => x.trim()) ?? [s.body];
      let buf = "";
      for (const sen of sentences) {
        if (buf && prefix.length + buf.length + sen.length + 1 > maxLen) {
          out.push({ slug: l.slug, step: i + 1, text: prefix + buf });
          buf = "";
        }
        buf = buf ? `${buf} ${sen}` : sen;
      }
      if (buf) out.push({ slug: l.slug, step: i + 1, text: prefix + buf });
    });
  }
  return out;
}
