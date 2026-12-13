import { OUTCOME } from "./palette";

type O = { kept: number; withdrew_less: number; withdrew_full: number };
const LABEL = { kept: "Kept it", withdrew_less: "Took less", withdrew_full: "Took full amount" } as const;
const ORDER = ["kept", "withdrew_less", "withdrew_full"] as const;

/** 100% stacked bars, one per arm. 2px surface gaps between segments; hover via native title. */
export function OutcomeBars({ rows }: { rows: { label: string; o: O }[] }) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-4 text-[12px]" aria-hidden>
        {ORDER.map((k) => <span key={k} className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: OUTCOME[k] }} />{LABEL[k]}</span>)}
      </div>
      {rows.map(({ label, o }) => {
        const n = o.kept + o.withdrew_less + o.withdrew_full;
        return (
          <div key={label} className="flex items-center gap-3">
            <span className="w-14 text-[13px]">{label}</span>
            <div className="flex h-6 flex-1 gap-[2px] overflow-hidden rounded" role="img" aria-label={`${label}: ${ORDER.map((k) => `${LABEL[k]} ${n ? Math.round((o[k] / n) * 100) : 0}%`).join(", ")}`}>
              {ORDER.map((k) => o[k] > 0 && (
                <div key={k} title={`${label} · ${LABEL[k]}: ${o[k]} of ${n} (${Math.round((o[k] / n) * 100)}%)`}
                  className="flex items-center justify-center text-[11px] first:rounded-l last:rounded-r hover:opacity-85"
                  style={{ width: `${(o[k] / n) * 100}%`, background: OUTCOME[k], color: k === "kept" ? "#faf6ea" : "#182617" }}>
                  {o[k] / n >= 0.12 ? `${Math.round((o[k] / n) * 100)}%` : ""}
                </div>
              ))}
            </div>
            <span className="w-12 text-right text-[12px] tabular-nums text-forest-700">n={n}</span>
          </div>
        );
      })}
    </div>
  );
}
