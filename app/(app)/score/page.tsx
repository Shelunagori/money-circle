import Link from "next/link";
import { getDb } from "@/lib/db/client";
import { getCurrentUser } from "@/lib/demo-user";
import { getOverview } from "@/lib/overview";
import { Card, Eyebrow, Heading, ProgressBar } from "@/components/ui";

export default async function ScorePage() {
  const me = await getCurrentUser();
  const { score } = await getOverview(await getDb(), me.id);
  return (
    <div className="space-y-5">
      <div>
        <Eyebrow>Financial health score</Eyebrow>
        <Heading>What makes up your number.</Heading>
        <p className="mt-1 text-[14px] text-forest-700">Four parts, weighted equally. Each one comes with one easy next step.</p>
      </div>
      <Card tone="forest">
        <div className="flex items-end justify-between">
          <p className="text-[17px] font-semibold">{score.label}</p>
          <p className="font-serif text-[48px] font-bold leading-none tabular-nums" data-testid="score-total">{score.total}</p>
        </div>
        <div className="mt-3"><ProgressBar value={score.total} max={100} dark label="Score" /></div>
      </Card>
      {score.parts.map((p) => (
        <Card key={p.key} className="space-y-2" >
          <div className="flex items-baseline justify-between" data-testid={`part-${p.key}`}>
            <p className="font-serif text-[17px] font-semibold">{p.label}</p>
            <p className="text-[13px] tabular-nums">{p.value}/100</p>
          </div>
          <ProgressBar value={p.value} max={100} label={p.label} />
          <p className="text-[13px] text-forest-700">{p.detail}</p>
          {p.next && <Link href={p.href} className="block text-[13px] underline">{p.next}</Link>}
        </Card>
      ))}
      <p className="text-[12px] text-forest-700">Illustrative score on synthetic data. Essentials are assumed to be $2,500 a month.</p>
    </div>
  );
}
