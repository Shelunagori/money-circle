import { notFound } from "next/navigation";
import { getLesson } from "@/content/lessons";
import { Player } from "@/components/learn/Player";

export default async function LessonPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ step?: string }> }) {
  const [{ slug }, { step }] = await Promise.all([params, searchParams]);
  const lesson = getLesson(slug);
  if (!lesson) notFound();
  return <Player lesson={lesson} startStep={Number(step) || 1} key={`${slug}-${step ?? 1}`} />;
}
