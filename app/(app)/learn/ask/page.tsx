import { LargeTitle } from "@/components/ui/LargeTitle";
import { DISCLAIMER } from "@/lib/rag/answer";
import { AskChat } from "./AskChat";

export default function AskPage() {
  return (
    <div className="flex flex-1 flex-col gap-4">
      <LargeTitle eyebrow="Ask the library" title="Curious about something?" />
      <AskChat disclaimer={DISCLAIMER} />
    </div>
  );
}
