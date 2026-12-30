import { formatNumber, percentChange } from "@/lib/format";

interface StatCardProps {
  label: string;
  value: number;
  /** Nilai periode sebelumnya; diisi = kartu menampilkan perubahannya. */
  previous?: number;
  /** Keterangan di bawah angka (menggantikan "vs periode lalu"). */
  hint?: string;
  format?: (value: number) => string;
}

export function StatCard({ label, value, previous, hint, format = formatNumber }: StatCardProps) {
  const change = previous === undefined ? null : percentChange(value, previous);
  const note = hint ?? (previous === undefined ? null : change === null ? "Periode lalu: 0" : "vs periode lalu");

  return (
    <div className="card p-4 sm:p-5">
      <p className="text-xs font-medium text-muted">{label}</p>
      <p className="mt-2 text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">{format(value)}</p>
      {(change !== null || note) && (
        <p className="mt-2 flex flex-wrap items-center gap-x-1.5 text-xs text-muted">
          {change !== null && (
            <span className={`font-semibold ${change > 0 ? "text-success" : change < 0 ? "text-error" : "text-muted"}`}>
              {change > 0 ? "▲" : change < 0 ? "▼" : "="} {formatNumber(Math.abs(change))}%
            </span>
          )}
          {note}
        </p>
      )}
    </div>
  );
}
