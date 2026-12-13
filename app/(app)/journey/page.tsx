import Link from "next/link";
import { Check } from "lucide-react";
import { getDb } from "@/lib/db/client";
import { getCurrentUser } from "@/lib/demo-user";
import { getOverview } from "@/lib/overview";
import { Eyebrow, Heading } from "@/components/ui";

export default async function JourneyPage() {
  const me = await getCurrentUser();
  const { journey } = await getOverview(await getDb(), me.id);
  return (
    <div className="space-y-5">
      <div>
        <Eyebrow>Your money journey</Eyebrow>
        <Heading>One step at a time.</Heading>
        <p className="mt-1 text-[14px] text-forest-700">{journey.current ? `You're on step ${journey.current}.` : "Every step is done. Lovely work."}</p>
      </div>
      <ol className="space-y-3">
        {journey.steps.map((s, i) => {
          const isCurrent = journey.current === i + 1;
          return (
            <li key={s.title} data-testid={`journey-step-${i + 1}`} data-done={s.done}
              className={`flex gap-3 rounded-2xl p-4 ${isCurrent ? "bg-butter-100" : "bg-sand-200"}`}>
              <span className={`flex size-8 shrink-0 items-center justify-center rounded-full text-[13px] ${s.done ? "bg-forest-800 text-cream-50" : "border border-forest-700"}`}>
                {s.done ? <Check size={16} aria-label="Done" /> : i + 1}
              </span>
              <div>
                <p className="font-serif text-[17px] font-semibold">{s.title}</p>
                <p className="text-[13px] text-forest-700">{s.sub}</p>
                {isCurrent && <Link href={s.href} className="mt-1 inline-block text-[13px] underline">Take this step</Link>}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
