import { switchUser } from "@/app/actions";
import { getCurrentUser, getDemoUsers } from "@/lib/demo-user";

export async function UserSwitcher() {
  const [me, all] = await Promise.all([getCurrentUser(), getDemoUsers()]);
  return (
    <form action={switchUser} className="flex items-center gap-2" aria-label="Switch demo user">
      <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-forest-700">Demo as</span>
      <div className="flex gap-1">
        {all.map((u) => (
          <button key={u.id} name="userId" value={u.id} title={u.name} aria-pressed={u.id === me?.id}
            className={`h-7 w-7 rounded-full font-serif text-[13px] font-semibold text-forest-900 ring-offset-2 ring-offset-cream-50 pressable transition ${u.id === me?.id ? "ring-2 ring-forest-800" : "opacity-70 hover:opacity-100"}`}
            style={{ background: u.avatarColor }}>
            {u.name[0]}
          </button>
        ))}
      </div>
    </form>
  );
}
