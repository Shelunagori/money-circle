import { Eyebrow, Heading } from "@/components/ui";
import { DISCLAIMER } from "@/lib/rag/answer";
import { AskForm } from "./AskForm";

export default function AskPage() {
  return (
    <div className="space-y-4">
      <div>
        <Eyebrow>Ask the library</Eyebrow>
        <Heading>Curious about something?</Heading>
        <p className="mt-1 text-[14px] text-forest-700">I'll answer from our lessons and show you where it came from. If it's not in there, I'll say so.</p>
      </div>
      <AskForm disclaimer={DISCLAIMER} />
    </div>
  );
}
