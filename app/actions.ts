"use server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { DEMO_COOKIE } from "@/lib/demo-user";

export async function switchUser(formData: FormData) {
  const id = String(formData.get("userId") ?? "");
  if (!/^[a-z]+$/.test(id)) return;
  (await cookies()).set(DEMO_COOKIE, id, { path: "/", sameSite: "lax", httpOnly: true });
  revalidatePath("/", "layout");
}
