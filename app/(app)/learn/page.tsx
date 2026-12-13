import Link from "next/link";
import { Brain, Repeat, Umbrella, Landmark, Sparkles, MessageCircleQuestion } from "lucide-react";
import { LESSONS } from "@/content/lessons";
import { Eyebrow, Heading, Tile } from "@/components/ui";

const ICONS = { "your-brain-on-money": Brain, "why-automatic-saving-works": Repeat, "emergency-fund-basics": Umbrella, "what-a-roth-ira-is": Landmark, "the-ten-minute-ritual": Sparkles } as const;
const TONES = ["forest", "sand", "butter", "sand", "forest"] as const;

export default function LearnPage() {
  return (
    <div className="space-y-5">
      <div>
        <Eyebrow>Learn</Eyebrow>
        <Heading>Bite-size, at your pace.</Heading>
        <p className="mt-1 text-[14px] text-forest-700">Short step-by-step lessons. Pause whenever you like.</p>
      </div>
      <Link href="/learn/ask" className="flex items-center gap-3 rounded-2xl bg-butter-100 p-4">
        <MessageCircleQuestion size={22} strokeWidth={1.5} aria-hidden />
        <span><span className="block font-serif font-semibold">Ask the library</span><span className="text-[13px]">Answers come only from these lessons.</span></span>
      </Link>
      <div className="grid grid-cols-2 gap-3">
        {LESSONS.map((l, i) => (
          <Link key={l.slug} href={`/learn/${l.slug}`} aria-label={l.title}>
            <Tile icon={ICONS[l.slug as keyof typeof ICONS] ?? Brain} title={l.title} meta={`${l.steps.length} steps · ${l.minutes} min`} tone={TONES[i % TONES.length]} />
          </Link>
        ))}
      </div>
    </div>
  );
}
