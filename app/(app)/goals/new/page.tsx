import { Eyebrow, Heading } from "@/components/ui";
import { NewGoalForm } from "@/components/goals/NewGoalForm";

export default function NewGoalPage() {
  return (
    <div className="space-y-5">
      <div>
        <Eyebrow>New goal</Eyebrow>
        <Heading>Give it a name and a number.</Heading>
        <p className="mt-1 text-[14px] text-forest-700">Naming it makes it feel real. Any number is a fine start.</p>
      </div>
      <NewGoalForm />
    </div>
  );
}
