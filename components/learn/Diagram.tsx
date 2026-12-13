import type { DiagramKey } from "@/content/lessons";

/**
 * Simple animated SVG per lesson step. Re-mounted on step change (keyed by step) so animations replay.
 * Colours come from the design tokens; motion is disabled by prefers-reduced-motion in globals.css.
 */
const C = { forest: "#24382a", sage: "#9fb09a", sand: "#ece0c8", butter: "#e3d67e", butterLight: "#f5e8c0", cream: "#faf6ea" };

export function Diagram({ kind, label }: { kind: DiagramKey; label: string }) {
  return (
    <svg viewBox="0 0 320 180" role="img" aria-label={label} className="h-auto w-full">
      <rect width="320" height="180" rx="20" fill={C.forest} />
      {BODY[kind]}
    </svg>
  );
}

const pulse = { className: "dg-pulse" };
const rise = (delay = 0) => ({ className: "dg-rise", style: { animationDelay: `${delay}ms` } });
const grow = (delay = 0) => ({ className: "dg-grow", style: { animationDelay: `${delay}ms` } });
const flow = { className: "dg-flow" };

const T = ({ x, y, children, size = 12, fill = C.cream }: { x: number; y: number; children: React.ReactNode; size?: number; fill?: string }) => (
  <text x={x} y={y} fontSize={size} fill={fill} textAnchor="middle" fontFamily="var(--font-work-sans)">{children}</text>
);

const BODY: Record<DiagramKey, React.ReactNode> = {
  brain: (
    <g>
      <circle cx="160" cy="85" r="46" fill={C.sage} opacity=".25" {...pulse} />
      <circle cx="160" cy="85" r="30" fill={C.butter} {...rise()} />
      <T x={160} y={90} fill={C.forest}>alarm</T>
      <T x={70} y={158}>heart rate ↑</T><T x={160} y={158}>focus ↓</T><T x={250} y={158}>planning ↓</T>
    </g>
  ),
  ostrich: (
    <g>
      <rect x="40" y="40" width="100" height="70" rx="10" fill={C.sand} {...rise()} />
      <T x={90} y={80} fill={C.forest}>good news</T>
      <rect x="180" y="40" width="100" height="70" rx="10" fill={C.sage} opacity=".35" {...rise(300)} />
      <T x={230} y={80}>bad news</T>
      <T x={90} y={140}>👀 look more</T><T x={230} y={140}>🙈 look less</T>
    </g>
  ),
  loop: (
    <g>
      <circle cx="160" cy="88" r="52" fill="none" stroke={C.sage} strokeWidth="3" strokeDasharray="6 6" {...flow} />
      <T x={160} y={34}>don't look</T><T x={232} y={94}>unknown grows</T><T x={160} y={156}>harder to look</T>
      <circle cx="160" cy="88" r="16" fill={C.butter} {...pulse} />
    </g>
  ),
  flow: (
    <g>
      <rect x="24" y="66" width="72" height="44" rx="10" fill={C.sand} /><T x={60} y={93} fill={C.forest}>payday</T>
      <path d="M100 88 H210" stroke={C.butter} strokeWidth="4" strokeDasharray="8 8" {...flow} />
      <rect x="214" y="66" width="82" height="44" rx="10" fill={C.butterLight} {...rise(400)} /><T x={255} y={93} fill={C.forest}>your pot</T>
      <T x={160} y={140}>set once · repeats on its own</T>
    </g>
  ),
  default: (
    <g>
      <rect x="50" y="110" width="60" height="0" fill={C.sage} {...grow()} style={{ ["--h" as string]: "40px", animationDelay: "0ms" }} />
      <rect x="200" y="110" width="60" height="0" fill={C.butter} {...grow(300)} style={{ ["--h" as string]: "86px", animationDelay: "300ms" }} />
      <line x1="30" y1="110" x2="290" y2="110" stroke={C.sage} />
      <T x={80} y={135}>opt in</T><T x={230} y={135}>auto-enrolled</T>
      <T x={160} y={164} size={11} fill={C.sage}>same choice, different default</T>
    </g>
  ),
  pots: (
    <g>
      {["rainy day", "trip", "cushion"].map((l, i) => (
        <g key={l} {...rise(i * 200)}>
          <rect x={30 + i * 95} y="50" width="75" height="80" rx="14" fill={i === 1 ? C.butterLight : C.sand} />
          <T x={67 + i * 95} y={96} fill={C.forest}>{l}</T>
        </g>
      ))}
      <T x={160} y={160}>money with a label is harder to spend</T>
    </g>
  ),
  cushion: (
    <g>
      <rect x="110" y="30" width="100" height="110" rx="16" fill="none" stroke={C.sage} strokeWidth="2" />
      <rect x="112" y="138" width="96" height="0" rx="12" fill={C.butter} className="dg-fill" />
      <T x={160} y={162}>a cushion between you and surprises</T>
    </g>
  ),
  runway: (
    <g>
      {Array.from({ length: 6 }, (_, i) => (
        <rect key={i} x={30 + i * 45} y="70" width="38" height="36" rx="8" fill={i < 3 ? C.butter : C.sage} opacity={i < 3 ? 1 : 0.3} {...rise(i * 150)} />
      ))}
      <T x={160} y={60}>months of essentials covered</T>
      <T x={160} y={140}>runway = fund ÷ monthly essentials</T>
    </g>
  ),
  shield: (
    <g>
      <path d="M160 30 L210 50 V95 C210 125 185 145 160 152 C135 145 110 125 110 95 V50 Z" fill={C.sand} {...rise()} />
      <T x={160} y={100} fill={C.forest}>easy to reach</T>
      <T x={160} y={172} size={11} fill={C.sage}>low risk · not tied to markets</T>
    </g>
  ),
  "tax-now": (
    <g>
      <rect x="30" y="60" width="80" height="50" rx="10" fill={C.sand} /><T x={70} y={90} fill={C.forest}>taxed now</T>
      <path d="M115 85 H200" stroke={C.butter} strokeWidth="4" strokeDasharray="8 8" {...flow} />
      <rect x="205" y="60" width="90" height="50" rx="10" fill={C.butterLight} {...rise(400)} /><T x={250} y={82} fill={C.forest}>qualified</T><T x={250} y={98} fill={C.forest}>withdrawals</T>
      <T x={160} y={145}>Roth: pay tax going in, not coming out</T>
    </g>
  ),
  growth: (
    <g>
      <polyline points="30,140 80,132 130,120 180,100 230,72 290,34" fill="none" stroke={C.butter} strokeWidth="4" className="dg-draw" />
      <line x1="30" y1="145" x2="290" y2="145" stroke={C.sage} />
      <T x={160} y={168}>time gives growth room to compound</T>
    </g>
  ),
  rules: (
    <g>
      {["yearly limits", "income limits", "withdrawal rules"].map((l, i) => (
        <g key={l} {...rise(i * 200)}>
          <rect x="60" y={30 + i * 42} width="200" height="32" rx="16" fill={C.sand} />
          <T x={160} y={51 + i * 42} fill={C.forest}>{l}</T>
        </g>
      ))}
      <T x={160} y={172} size={11} fill={C.sage}>check irs.gov for current numbers</T>
    </g>
  ),
  ritual: (
    <g>
      {[1, 2, 3, 4, 5].map((n, i) => (
        <g key={n} {...rise(i * 150)}>
          <circle cx={48 + i * 56} cy="80" r="20" fill={n === 5 ? C.butter : C.sand} />
          <T x={48 + i * 56} y={85} fill={C.forest}>{n}</T>
        </g>
      ))}
      <T x={160} y={140}>ten calm minutes, once a week</T>
    </g>
  ),
  "peak-end": (
    <g>
      <polyline points="30,120 80,110 120,50 160,105 220,100 290,60" fill="none" stroke={C.sage} strokeWidth="3" className="dg-draw" />
      <circle cx="120" cy="50" r="7" fill={C.butter} {...pulse} /><T x={120} y={38}>peak</T>
      <circle cx="290" cy="60" r="7" fill={C.butter} {...pulse} /><T x={276} y={48}>end</T>
      <T x={160} y={160}>so the ritual ends on gratitude</T>
    </g>
  ),
};
