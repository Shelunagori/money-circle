"use client";
import { useState } from "react";
import { SERIES } from "./palette";

type Point = { week: number; circle: number | null; solo: number | null };
const W = 520, H = 220, PAD = { l: 40, r: 64, t: 12, b: 28 };

/** Two-series line chart: one y-axis, solo dashed (secondary encoding), direct end labels, crosshair tooltip. */
const FORMATS = { pct: (v: number) => `${Math.round(v * 100)}%`, score: (v: number) => v.toFixed(1) };

export function LineChart({ data, yMin, yMax, format: fmt, title }: { data: Point[]; yMin: number; yMax: number; format: keyof typeof FORMATS; title: string }) {
  const format = FORMATS[fmt];
  const [hover, setHover] = useState<number | null>(null);
  const x = (w: number) => PAD.l + ((w - 1) / Math.max(1, data.length - 1)) * (W - PAD.l - PAD.r);
  const y = (v: number) => PAD.t + (1 - (v - yMin) / (yMax - yMin)) * (H - PAD.t - PAD.b);
  const ticks = Array.from({ length: 5 }, (_, i) => yMin + ((yMax - yMin) * i) / 4);
  const path = (k: "circle" | "solo") => data.filter((d) => d[k] !== null).map((d, i) => `${i ? "L" : "M"}${x(d.week)},${y(d[k]!)}`).join("");
  const last = data.at(-1)!;
  const endY = { circle: y(last.circle ?? yMin), solo: y(last.solo ?? yMin) };
  if (Math.abs(endY.circle - endY.solo) < 14) { const mid = (endY.circle + endY.solo) / 2, up = endY.circle <= endY.solo ? -1 : 1; endY.circle = mid + up * 7; endY.solo = mid - up * 7; }
  const h = hover !== null ? data[hover] : null;

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={title}
        onMouseLeave={() => setHover(null)}
        onMouseMove={(e) => {
          const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
          const px = ((e.clientX - r.left) / r.width) * W;
          const i = Math.round(((px - PAD.l) / (W - PAD.l - PAD.r)) * (data.length - 1));
          setHover(Math.max(0, Math.min(data.length - 1, i)));
        }}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} stroke="#e8e4d9" />
            <text x={PAD.l - 6} y={y(t) + 4} fontSize="10" textAnchor="end" fill="#3f503d">{format(t)}</text>
          </g>
        ))}
        {data.map((d) => <text key={d.week} x={x(d.week)} y={H - 8} fontSize="10" textAnchor="middle" fill="#3f503d">W{d.week}</text>)}
        {(["circle", "solo"] as const).map((k) => (
          <g key={k}>
            <path d={path(k)} fill="none" stroke={SERIES[k].color} strokeWidth="2" strokeDasharray={SERIES[k].dash} strokeLinejoin="round" />
            <text x={W - PAD.r + 6} y={endY[k] + 4} fontSize="11" fill="#182617">{SERIES[k].label}</text>
          </g>
        ))}
        {h && (
          <g pointerEvents="none">
            <line x1={x(h.week)} x2={x(h.week)} y1={PAD.t} y2={H - PAD.b} stroke="#9fb09a" />
            {(["circle", "solo"] as const).map((k) => h[k] !== null && <circle key={k} cx={x(h.week)} cy={y(h[k]!)} r="4.5" fill={SERIES[k].color} stroke="#faf6ea" strokeWidth="2" />)}
          </g>
        )}
      </svg>
      {h && (
        <div className="pointer-events-none absolute top-1 rounded-lg bg-forest-900 px-2 py-1 text-[12px] text-cream-100 shadow"
          style={{ left: `${(x(h.week) / W) * 100}%`, transform: "translateX(-50%)" }}>
          Week {h.week} · Circle {h.circle === null ? "–" : format(h.circle)} · Solo {h.solo === null ? "–" : format(h.solo)}
        </div>
      )}
    </div>
  );
}
