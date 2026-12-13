import { getDb } from "@/lib/db/client";
import { getCurrentUser } from "@/lib/demo-user";
import { getGratitude } from "@/lib/ritual/service";
import { Card, Eyebrow, Heading } from "@/components/ui";

export default async function GratitudePage() {
  const me = await getCurrentUser();
  const entries = await getGratitude(await getDb(), me.id);
  return (
    <div className="space-y-5">
      <div>
        <Eyebrow>Gratitude journal</Eyebrow>
        <Heading>Money moments worth keeping.</Heading>
      </div>
      {entries.length === 0 && <p className="text-[14px] text-forest-700">Your first entry arrives at the end of your next ritual.</p>}
      <ul className="space-y-3" data-testid="gratitude-list">
        {entries.map((e) => (
          <li key={e.id}><Card tone="cream">
            <p className="text-[12px] uppercase tracking-[0.14em] text-forest-700">{e.at.toLocaleDateString("en-US", { month: "short", day: "numeric" })}</p>
            <p className="mt-1 font-serif text-[16px] italic">{e.text}</p>
          </Card></li>
        ))}
      </ul>
    </div>
  );
}
