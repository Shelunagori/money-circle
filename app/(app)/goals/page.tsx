import Link from "next/link";
import { Repeat } from "lucide-react";
import { getDb } from "@/lib/db/client";
import { getCurrentUser } from "@/lib/demo-user";
import { getGoals } from "@/lib/goals/service";
import { formatCents } from "@/lib/money";
import { Card, Eyebrow, Heading, ProgressBar, Pill } from "@/components/ui";

export default async function GoalsPage() {
  const me = await getCurrentUser();
  const goals = await getGoals(await getDb(), me.id);
  return (
    <div className="space-y-5">
      <div>
        <Eyebrow>Savings goals</Eyebrow>
        <Heading>Every goal gets its own pot.</Heading>
      </div>
      {goals.map((g) => (
        <Card key={g.id} className="space-y-2" >
          <div className="flex items-baseline justify-between" data-testid={`goal-${g.name}`}>
            <p className="font-serif text-[18px] font-semibold">{g.name}</p>
            <p className="text-[13px] tabular-nums">{Math.round((g.balanceCents / g.targetCents) * 100)}%</p>
          </div>
          <ProgressBar value={g.balanceCents} max={g.targetCents} label={`${g.name} progress`} />
          <p className="text-[13px] text-forest-700">{formatCents(g.balanceCents, { cents: false })} of {formatCents(g.targetCents, { cents: false })}</p>
          <div className="flex items-center justify-between pt-1">
            {g.auto ? <Pill><Repeat size={12} className="mr-1" aria-hidden />{formatCents(g.auto.amountCents, { cents: false })} {g.auto.cadence}</Pill> : <span />}
            {g.balanceCents > 0 && <Link href={`/goals/${g.id}/withdraw`} className="text-[13px] underline">Withdraw</Link>}
          </div>
        </Card>
      ))}
    </div>
  );
}
