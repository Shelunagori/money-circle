import { notFound } from "next/navigation";
import { getDb } from "@/lib/db/client";
import { getCurrentUser } from "@/lib/demo-user";
import { getGoal } from "@/lib/goals/service";
import { Eyebrow } from "@/components/ui";
import { WithdrawFlow } from "@/components/goals/WithdrawFlow";

export default async function WithdrawPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await getCurrentUser();
  const g = await getGoal(await getDb(), me.id, Number(id));
  if (!g) notFound();
  return (
    <div className="space-y-4">
      <Eyebrow>Withdraw · {g.name}</Eyebrow>
      <WithdrawFlow key={`${me.id}-${g.id}`} goalId={g.id} goalName={g.name} balanceCents={g.balanceCents} />
    </div>
  );
}
