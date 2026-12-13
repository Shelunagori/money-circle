import Link from "next/link";
import { Target, Flame, Users, BookOpen, Receipt } from "lucide-react";
import { getCurrentUser } from "@/lib/demo-user";
import { Card, Eyebrow, Heading, ProgressBar, Tile } from "@/components/ui";

function greeting(d = new Date()) {
  const h = d.getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

export default async function Home() {
  const me = await getCurrentUser();
  return (
    <div className="space-y-5">
      <div>
        <Heading>{greeting()}, {me?.name}.</Heading>
        <p className="mt-1 text-[14px] text-forest-700">Ten calm minutes is plenty. Start wherever feels easy.</p>
      </div>

      <Card tone="forest">
        <Eyebrow dark>Financial health score</Eyebrow>
        <div className="mt-2 flex items-end justify-between">
          <p className="font-serif text-[15px]">Steady and growing</p>
          <p className="font-serif text-[40px] leading-none">—</p>
        </div>
        <div className="mt-3"><ProgressBar value={0} dark label="Score" /></div>
        <p className="mt-2 text-[12px] text-sage-400">Score breakdown arrives in a later phase.</p>
      </Card>

      <div className="grid grid-cols-2 gap-3">
        <Tile icon={Flame} title="Money Ritual" meta="5 steps · 10 min" tone="butter" />
        <Link href="/goals"><Tile icon={Target} title="Goals" meta="Your pots" /></Link>
        <Link href="/circle"><Tile icon={Users} title="Your circle" meta="Sunday Circle" tone="forest" /></Link>
        <Link href="/learn"><Tile icon={BookOpen} title="Learn" meta="Bite-size lessons" /></Link>
        <Link href="/subscriptions"><Tile icon={Receipt} title="Subscriptions" meta="You using all of these?" /></Link>
      </div>
    </div>
  );
}
