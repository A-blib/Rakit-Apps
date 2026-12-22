import type { Metadata } from "next";
import { adminApi } from "@/lib/api/admin";
import { adminToken } from "@/lib/auth/session";
import { formatNumber } from "@/lib/format";

export const metadata: Metadata = { title: "Pendapatan" };

const rupiah = (value: number) => `Rp${formatNumber(value)}`;

export default async function RevenuePage() {
  const r = await adminApi.revenue(await adminToken());

  const rows = [
    { label: `Langganan (${formatNumber(r.subscriptionCount)} transaksi)`, value: rupiah(r.subscriptionAmount) },
    {
      label: `Fee ${r.feePercent}% template premium (${formatNumber(r.templateSales)} penjualan)`,
      value: rupiah(r.platformFee),
    },
  ];

  return (
    <div className="max-w-3xl space-y-6">
      <div className="border-b border-border/80 pb-4">
        <h1 className="text-xl font-bold tracking-tight text-navy dark:text-foreground sm:text-2xl">
          Pendapatan OrgSpace
        </h1>
        <p className="mt-1 text-xs text-muted">
          Dihitung dari pembayaran Midtrans yang sudah lunas. Semua uang masuk ke akun Midtrans OrgSpace.
        </p>
      </div>

      <div className="card p-5">
        <p className="text-[11px] font-bold uppercase tracking-wider text-muted">Pendapatan bersih OrgSpace</p>
        <p className="mt-2 font-mono text-3xl font-black tracking-tight text-navy dark:text-foreground">
          {rupiah(r.orgspaceIncome)}
        </p>
        <dl className="mt-4 divide-y divide-border/60 border-t border-border/60 text-xs">
          {rows.map((row) => (
            <div key={row.label} className="flex items-center justify-between py-3">
              <dt className="font-medium text-muted">{row.label}</dt>
              <dd className="font-mono font-semibold text-foreground">{row.value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="card overflow-hidden p-0">
        <div className="border-b border-border bg-surface-subtle/50 px-5 py-3 text-xs font-semibold uppercase tracking-wider text-muted">
          Penjualan template premium
        </div>
        <dl className="divide-y divide-border/60 text-xs">
          <div className="flex items-center justify-between px-5 py-3">
            <dt className="font-medium text-muted">Total dibayar pembeli</dt>
            <dd className="font-mono font-semibold text-foreground">{rupiah(r.templateGross)}</dd>
          </div>
          <div className="flex items-center justify-between px-5 py-3">
            <dt className="font-medium text-muted">Fee OrgSpace ({r.feePercent}%)</dt>
            <dd className="font-mono font-semibold text-foreground">{rupiah(r.platformFee)}</dd>
          </div>
          <div className="flex items-center justify-between px-5 py-3">
            <dt className="font-medium text-muted">Hak provider (belum dicairkan)</dt>
            <dd className="font-mono font-semibold text-foreground">{rupiah(r.providerShare)}</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
