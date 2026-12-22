import { StackedBarChart } from "@/components/BarChart";
import type { RevenueMonth } from "@/lib/api/types";
import { formatMonth, formatMonthShort } from "@/lib/format";

/** Pendapatan OrgSpace per bulan: langganan + fee template premium. */
export function RevenueChart({ months }: { months: RevenueMonth[] }) {
  return (
    <StackedBarChart
      title="Pendapatan OrgSpace per bulan"
      series={["Langganan", "Fee template premium"]}
      columns={months.map((m) => ({
        key: m.month,
        label: formatMonthShort(m.month),
        detail: formatMonth(m.month),
        values: [m.subscriptionAmount, m.platformFee],
      }))}
    />
  );
}
