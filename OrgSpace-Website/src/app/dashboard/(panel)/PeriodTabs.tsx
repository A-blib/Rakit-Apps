import Link from "next/link";
import type { StatsPeriod } from "@/lib/api/types";
import { PERIODS } from "../period";

export function PeriodTabs({ period }: { period: StatsPeriod }) {
  return (
    <nav className="inline-flex shrink-0 self-start rounded-full border border-border bg-surface p-1 sm:self-auto" aria-label="Periode">
      {PERIODS.map((item) => (
        <Link
          key={item.value}
          href={`?period=${item.value}`}
          aria-current={item.value === period ? "page" : undefined}
          className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
            item.value === period ? "bg-primary text-on-primary" : "text-muted hover:text-foreground"
          }`}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
