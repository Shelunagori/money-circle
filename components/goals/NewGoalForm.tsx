"use client";
import { useActionState } from "react";
import { createGoalAction } from "@/app/(app)/goals/actions";
import { Button } from "@/components/ui";

export function NewGoalForm() {
  const [state, action, pending] = useActionState(createGoalAction, undefined);
  return (
    <form action={action} className="space-y-4">
      <label className="block text-[14px]">What's it for?
        <input name="name" maxLength={40} placeholder="A trip, a laptop, just because" className="mt-1 w-full rounded-xl border border-line bg-cream-50 p-3" />
      </label>
      <label className="block text-[14px]">How much would feel like enough?
        <input name="target" inputMode="decimal" placeholder="1,500" className="mt-1 w-full rounded-xl border border-line bg-cream-50 p-3" />
      </label>
      {state?.error && <p role="status" className="rounded-xl bg-butter-100 p-3 text-[13px]">{state.error}</p>}
      <Button variant="dark" type="submit" disabled={pending} className="w-full">Create goal</Button>
    </form>
  );
}
