"use server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { DEMO_COOKIE, resolveDemoUser } from "@/lib/demo-user";
import { getDb } from "@/lib/db/client";
import { S, parseInput } from "@/lib/validation";

export async function switchUser(formData: FormData) {
  const p = parseInput(S.switchUser, { userId: String(formData.get("userId") ?? "") });
  if (!p.ok || !(await resolveDemoUser(await getDb(), p.data.userId))) return; // only real demo users
  (await cookies()).set(DEMO_COOKIE, p.data.userId, { path: "/", sameSite: "lax", httpOnly: true });
  revalidatePath("/", "layout");
}
