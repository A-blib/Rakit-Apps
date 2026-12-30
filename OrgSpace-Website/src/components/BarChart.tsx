import { axisTicks, niceMax } from "@/lib/chart";
import { formatCompact, formatRupiah } from "@/lib/format";

interface StackedBarChartProps {
  title: string;
  /** Maksimal dua seri: warnanya --chart-1 dan --chart-2 sesuai urutan. */
  series: [string, string];
  columns: { key: string; label: string; detail: string; values: [number, number] }[];
}

const COLORS = ["var(--chart-1)", "var(--chart-2)"];

/** Grafik batang bertumpuk dalam rupiah. Tooltip muncul saat disorot atau difokus (CSS saja, tanpa JavaScript). */
export function StackedBarChart({ title, series, columns }: StackedBarChartProps) {
  const max = niceMax(Math.max(0, ...columns.map((c) => c.values[0] + c.values[1])));

  return (
    <figure aria-label={title}>
      <div className="mb-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
        {series.map((name, i) => (
          <span key={name} className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-xs" style={{ background: COLORS[i] }} />
            {name}
          </span>
        ))}
      </div>

      <div className="flex gap-2">
        <div className="flex h-52 flex-col justify-between text-right text-[11px] leading-none text-muted" aria-hidden>
          {axisTicks(max).map((tick) => (
            <span key={tick} className="-my-1.5">{formatCompact(tick)}</span>
          ))}
        </div>

        <div className="min-w-0 flex-1">
          <div className="relative h-52">
            <div className="absolute inset-0 flex flex-col justify-between" aria-hidden>
              {axisTicks(max).map((tick) => (
                <span key={tick} className="h-px bg-border" />
              ))}
            </div>
            <div className="absolute inset-0 flex">
              {columns.map((column, i) => {
                const total = column.values[0] + column.values[1];
                const side = i < columns.length / 3 ? "left-0" : i >= (columns.length * 2) / 3 ? "right-0" : "left-1/2 -translate-x-1/2";
                return (
                  <div
                    key={column.key}
                    tabIndex={0}
                    role="img"
                    aria-label={`${column.detail}: ${series[0]} ${formatRupiah(column.values[0])}, ${series[1]} ${formatRupiah(column.values[1])}`}
                    className="group relative flex h-full flex-1 flex-col items-center justify-end gap-0.5 rounded-t-md outline-none hover:bg-surface-subtle/60 focus-visible:bg-surface-subtle"
                  >
                    {[1, 0].map((s) =>
                      column.values[s] > 0 ? (
                        <span
                          key={s}
                          className={`w-3/5 max-w-6 ${s === 1 || column.values[1] === 0 ? "rounded-t" : ""}`}
                          // Minimal 2px agar nilai kecil di samping nilai besar tetap terlihat.
                          style={{ height: `${(column.values[s] / max) * 100}%`, minHeight: 2, background: COLORS[s] }}
                        />
                      ) : null,
                    )}
                    <div
                      className={`pointer-events-none invisible absolute top-0 z-10 w-max rounded-lg border border-border-strong bg-surface p-2.5 text-xs text-muted shadow-lg group-hover:visible group-focus-visible:visible ${side}`}
                    >
                      <p className="font-semibold text-foreground">{column.detail}</p>
                      {series.map((name, s) => (
                        <p key={name} className="mt-1 flex items-center gap-1.5">
                          <span className="size-2 rounded-xs" style={{ background: COLORS[s] }} />
                          {name}
                          <strong className="ml-auto pl-4 text-foreground">{formatRupiah(column.values[s])}</strong>
                        </p>
                      ))}
                      <p className="mt-1 flex justify-between border-t border-border pt-1">
                        Total <strong className="text-foreground">{formatRupiah(total)}</strong>
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="mt-2 flex text-[11px] text-muted" aria-hidden>
            {columns.map((column) => (
              <span key={column.key} className="flex-1 text-center">{column.label}</span>
            ))}
          </div>
        </div>
      </div>
    </figure>
  );
}
