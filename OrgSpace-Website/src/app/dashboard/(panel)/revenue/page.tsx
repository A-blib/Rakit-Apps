import type { Metadata } from "next";
import { ShareBars } from "@/components/ShareBars";
import { StatCard } from "@/components/StatCard";
import { adminApi } from "@/lib/api/admin";
import { adminToken } from "@/lib/auth/session";
import { formatDateTime, formatMonth, formatNumber, formatRupiah, paymentTypeLabel } from "@/lib/format";
import { PageHeader } from "../PageHeader";
import { Panel } from "../Panel";
import { RevenueChart } from "../RevenueChart";

export const metadata: Metadata = { title: "Pendapatan" };

export default async function RevenuePage() {
  const r = await adminApi.revenue(await adminToken());
  const [previous, current] = r.months.slice(-2).map((m) => m.subscriptionAmount + m.platformFee);

  return (
    <div className="max-w-7xl space-y-6">
      <PageHeader
        title="Pendapatan"
        description="Dihitung dari pembayaran Midtrans yang sudah lunas. Semua uang masuk ke akun Midtrans OrgSpace."
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total pendapatan bersih" value={r.orgspaceIncome} format={formatRupiah} hint="Langganan + fee template" />
        <StatCard
          label="Bulan ini"
          value={current}
          previous={previous}
          format={formatRupiah}
          hint={previous === 0 ? "Bulan lalu: Rp0" : "vs bulan lalu"}
        />
        <StatCard label="Pelanggan aktif" value={r.activeSubscribers} hint={`${formatNumber(r.subscriptionCount)} kali bayar langganan`} />
        <StatCard label="Hak provider" value={r.providerShare} format={formatRupiah} hint="Belum dicairkan" />
      </div>

      <Panel title="Pendapatan per bulan" description="12 bulan terakhir, bagian OrgSpace saja">
        <RevenueChart months={r.months} />
        <details className="mt-5 text-xs">
          <summary className="cursor-pointer font-semibold text-link">Lihat sebagai tabel</summary>
          <div className="mt-3 overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>Bulan</th>
                  <th className="text-right">Langganan</th>
                  <th className="text-right">Fee template</th>
                  <th className="text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {r.months.toReversed().map((m) => (
                  <tr key={m.month}>
                    <td>{formatMonth(m.month)}</td>
                    <td className="text-right tabular-nums">{formatRupiah(m.subscriptionAmount)}</td>
                    <td className="text-right tabular-nums">{formatRupiah(m.platformFee)}</td>
                    <td className="text-right font-semibold tabular-nums">{formatRupiah(m.subscriptionAmount + m.platformFee)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Paket langganan" description="Nominal per paket">
          <ShareBars
            format={formatRupiah}
            items={r.plans.map((p) => ({ name: p.name, value: p.amount, note: `${formatNumber(p.count)}×` }))}
            empty="Belum ada langganan."
          />
        </Panel>
        <Panel title="Metode pembayaran" description="Total dibayar, termasuk hak provider">
          <ShareBars
            format={formatRupiah}
            items={r.paymentMethods.map((p) => ({ name: paymentTypeLabel(p.name), value: p.amount, note: `${formatNumber(p.count)}×` }))}
            empty="Belum ada pembayaran."
          />
        </Panel>
        <Panel title="Template premium" description={`${formatNumber(r.templateSales)} penjualan`}>
          <dl className="divide-y divide-border text-xs">
            {[
              ["Dibayar pembeli", r.templateGross],
              [`Fee OrgSpace (${r.feePercent}%)`, r.platformFee],
              ["Hak provider", r.providerShare],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-3 py-3 first:pt-0">
                <dt className="text-muted">{label}</dt>
                <dd className="font-semibold text-foreground">{formatRupiah(Number(value))}</dd>
              </div>
            ))}
          </dl>
        </Panel>
      </div>

      <Panel title="Template terlaris" description="5 template premium dengan penjualan terbesar">
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Template</th>
                <th>Provider</th>
                <th className="text-right">Terjual</th>
                <th className="text-right">Penjualan kotor</th>
                <th className="text-right">Fee OrgSpace</th>
              </tr>
            </thead>
            <tbody>
              {r.topTemplates.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-muted">Belum ada template premium yang terjual.</td>
                </tr>
              ) : (
                r.topTemplates.map((t) => (
                  <tr key={t.id}>
                    <td className="font-semibold">{t.name}</td>
                    <td className="text-muted">{t.providerName}</td>
                    <td className="text-right tabular-nums">{formatNumber(t.sales)}</td>
                    <td className="text-right tabular-nums">{formatRupiah(t.gross)}</td>
                    <td className="text-right font-semibold tabular-nums">{formatRupiah(t.platformFee)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel title="Pembayaran terbaru" description="10 pembayaran lunas terakhir">
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Waktu</th>
                <th>Pembeli</th>
                <th>Item</th>
                <th>Metode</th>
                <th className="text-right">Dibayar</th>
                <th className="text-right">Bagian OrgSpace</th>
              </tr>
            </thead>
            <tbody>
              {r.recentPayments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-muted">Belum ada pembayaran lunas.</td>
                </tr>
              ) : (
                r.recentPayments.map((p) => (
                  <tr key={p.orderCode}>
                    <td className="whitespace-nowrap text-muted">{formatDateTime(p.paidAt)}</td>
                    <td>
                      <p className="font-semibold">{p.userName}</p>
                      <p className="font-mono text-[11px] text-muted">{p.orderCode}</p>
                    </td>
                    <td>
                      <span className="text-muted">{p.type === "subscription" ? "Langganan" : "Template"}</span>{" "}
                      {p.item ?? "(sudah dihapus)"}
                    </td>
                    <td>{paymentTypeLabel(p.paymentType)}</td>
                    <td className="text-right tabular-nums">{formatRupiah(p.amount)}</td>
                    <td className="text-right font-semibold tabular-nums">{formatRupiah(p.income)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
