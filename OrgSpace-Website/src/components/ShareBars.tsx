import { formatNumber } from "@/lib/format";

interface ShareBarsProps {
  items: { name: string; value: number; note?: string }[];
  format?: (value: number) => string;
  empty?: string;
}

/** Komposisi sederhana: satu batang per baris dengan nilai dan persentasenya. */
export function ShareBars({ items, format = formatNumber, empty = "Belum ada data." }: ShareBarsProps) {
  const total = items.reduce((sum, item) => sum + item.value, 0);
  if (total === 0) return <p className="py-6 text-center text-xs text-muted">{empty}</p>;

  return (
    <ul className="space-y-4 text-xs">
      {items.map((item) => {
        const percent = Math.round((item.value / total) * 100);
        return (
          <li key={item.name}>
            <div className="flex items-baseline justify-between gap-3">
              <span className="font-medium text-foreground">
                {item.name}
                {item.note && <span className="ml-1.5 font-normal text-muted">{item.note}</span>}
              </span>
              <span className="whitespace-nowrap text-muted">
                <strong className="text-foreground">{format(item.value)}</strong> · {percent}%
              </span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface-subtle">
              <div className="h-full rounded-full" style={{ width: `${percent}%`, background: "var(--chart-1)" }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
