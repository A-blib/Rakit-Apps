"use client";

import { useState } from "react";
import { axisTicks, niceMax } from "@/lib/chart";
import { formatCompact, formatDay, formatNumber } from "@/lib/format";
import type { DailyPoint } from "@/lib/api/types";

interface AreaChartProps {
  points: DailyPoint[];
  label: string;
}

/** Tren harian satu seri. Sorot, atau fokus lalu tekan panah kiri/kanan, untuk membaca nilai per hari. */
export function AreaChart({ points, label }: AreaChartProps) {
  const [active, setActive] = useState<number | null>(null);

  if (points.length === 0) {
    return <p className="flex h-44 items-center justify-center text-xs text-muted">Tidak ada data untuk periode ini.</p>;
  }

  const last = points.length - 1;
  const peak = Math.max(...points.map((p) => p.count));
  const max = niceMax(peak);
  // Koordinat dalam persen, jadi titik dan tooltip (HTML) selalu tepat di atas garis (SVG yang diregangkan).
  const x = (i: number) => (last === 0 ? 50 : (i / last) * 100);
  const y = (count: number) => 100 - (count / max) * 100;
  const line = points.map((p, i) => `${i === 0 ? "M" : "L"}${x(i)},${y(p.count)}`).join(" ");
  const total = points.reduce((sum, p) => sum + p.count, 0);
  const point = active === null ? null : points[active];

  const move = (step: number) => setActive((i) => Math.max(0, Math.min(last, (i ?? last) + step)));

  return (
    <figure>
      <div className="flex gap-2">
        <div className="flex h-44 flex-col justify-between text-right text-[11px] leading-none text-muted" aria-hidden>
          {axisTicks(max).map((tick) => (
            <span key={tick} className="-my-1.5">{formatCompact(tick)}</span>
          ))}
        </div>

        <div
          role="img"
          tabIndex={0}
          aria-label={
            point
              ? `${formatDay(point.date)}: ${formatNumber(point.count)}`
              : `${label}. Total ${formatNumber(total)}, tertinggi ${formatNumber(peak)}.`
          }
          aria-live="polite"
          className="relative h-44 min-w-0 flex-1 cursor-crosshair touch-pan-y rounded-xs outline-none focus-visible:ring-2 focus-visible:ring-primary"
          onPointerMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            setActive(Math.max(0, Math.min(last, Math.round(((e.clientX - rect.left) / rect.width) * last))));
          }}
          onPointerLeave={() => setActive(null)}
          onBlur={() => setActive(null)}
          onKeyDown={(e) => {
            if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
            e.preventDefault();
            move(e.key === "ArrowLeft" ? -1 : 1);
          }}
        >
          <div className="absolute inset-0 flex flex-col justify-between">
            {axisTicks(max).map((tick) => (
              <span key={tick} className="h-px bg-border" />
            ))}
          </div>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" aria-hidden>
            <path d={`${line} L${x(last)},100 L${x(0)},100 Z`} fill="var(--chart-1)" opacity="0.12" />
            <path
              d={line}
              fill="none"
              stroke="var(--chart-1)"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          {active !== null && point && (
            <>
              <span className="absolute inset-y-0 w-px bg-border-strong" style={{ left: `${x(active)}%` }} />
              <span
                className="absolute size-2.5 -translate-1/2 rounded-full ring-2 ring-surface"
                style={{ left: `${x(active)}%`, top: `${y(point.count)}%`, background: "var(--chart-1)" }}
              />
              <span
                className="pointer-events-none absolute top-0 z-10 rounded-lg border border-border-strong bg-surface px-2.5 py-1.5 text-xs whitespace-nowrap text-muted shadow-lg"
                style={{ left: `${x(active)}%`, transform: `translateX(-${x(active)}%)` }}
              >
                {formatDay(point.date)} · <strong className="text-foreground">{formatNumber(point.count)}</strong>
              </span>
            </>
          )}
        </div>
      </div>
      <figcaption className="mt-2 flex justify-between pl-8 text-[11px] text-muted">
        <span>{formatDay(points[0].date)}</span>
        {last > 1 && <span>{formatDay(points[Math.floor(last / 2)].date)}</span>}
        <span>{formatDay(points[last].date)}</span>
      </figcaption>
    </figure>
  );
}
