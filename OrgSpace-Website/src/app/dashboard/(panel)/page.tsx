import Link from "next/link";
import type { Metadata } from "next";
import { AreaChart } from "@/components/AreaChart";
import { ShareBars } from "@/components/ShareBars";
import { StatCard } from "@/components/StatCard";
import { adminApi } from "@/lib/api/admin";
import { adminToken } from "@/lib/auth/session";
import { formatNumber, formatRupiah } from "@/lib/format";
import { parsePeriod } from "../period";
import { PageHeader } from "./PageHeader";
import { Panel } from "./Panel";
import { PeriodTabs } from "./PeriodTabs";
import { RevenueChart } from "./RevenueChart";

export const metadata: Metadata = { title: "Ringkasan" };

/** Monitoring utama: pendapatan, pertumbuhan pengguna, aktivitas, dan konten. Data diperbarui setiap halaman dibuka. */
export default async function OverviewPage({ searchParams }: PageProps<"/dashboard">) {
  const period = parsePeriod((await searchParams).period);
  const token = await adminToken();

  const [overview, signups, active, methods, platforms, system, revenue] = await Promise.all([
    adminApi.overview(token, period),
    adminApi.timeseries(token, "signups", period),
    adminApi.timeseries(token, "active_users", period),
    adminApi.signupMethods(token, period),
    adminApi.activePlatforms(token, period),
    adminApi.system(token).catch(() => null),
    adminApi.revenue(token),
  ]);

  const p = overview.period;
  const totals = overview.totals;
  const thisMonth = revenue.months[revenue.months.length - 1];

  return (
    <div className="max-w-7xl space-y-6">
      <PageHeader title="Ringkasan" description="Pendapatan, pertumbuhan pengguna, dan aktivitas OrgSpace dalam satu layar.">
        <PeriodTabs period={period} />
      </PageHeader>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Pendapatan per bulan" description="12 bulan terakhir, bagian OrgSpace" href="/dashboard/revenue" className="lg:col-span-2">
          <RevenueChart months={revenue.months} />
        </Panel>

        <Link
          href="/dashboard/revenue"
          className="flex flex-col justify-between gap-6 rounded-2xl border border-border bg-primary-container p-6 text-on-primary-container transition-colors hover:border-border-strong"
        >
          <div>
            <p className="text-sm font-medium">Total pendapatan bersih</p>
            <p className="mt-2 text-3xl font-extrabold tracking-tight">{formatRupiah(revenue.orgspaceIncome)}</p>
          </div>
          <dl className="space-y-3 text-sm">
            {[
              ["Bulan ini", formatRupiah(thisMonth.subscriptionAmount + thisMonth.platformFee)],
              ["Pelanggan aktif", formatNumber(revenue.activeSubscribers)],
              ["Template premium terjual", formatNumber(revenue.templateSales)],
              ["Hak provider", formatRupiah(revenue.providerShare)],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-3">
                <dt>{label}</dt>
                <dd className="font-bold">{value}</dd>
              </div>
            ))}
          </dl>
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Pendaftar baru" value={p.newUsers.current} previous={p.newUsers.previous} />
        <StatCard label="Pengguna aktif" value={p.activeUsers.current} previous={p.activeUsers.previous} />
        <StatCard label="Website baru" value={p.newWebsites.current} previous={p.newWebsites.previous} />
        <StatCard label="Website diterbitkan" value={p.publishes.current} previous={p.publishes.previous} />
        <StatCard label="Organisasi baru" value={p.newOrganizations.current} previous={p.newOrganizations.previous} />
        <StatCard label="Template dipakai" value={p.templateDownloads.current} previous={p.templateDownloads.previous} />
        <StatCard label="Kritik & saran" value={p.feedback.current} previous={p.feedback.previous} />
        <StatCard label="Request API" value={p.apiRequests.current} previous={p.apiRequests.previous} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Pendaftar baru per hari" description={`Total ${formatNumber(signups.total)} pada periode ini`}>
          <AreaChart points={signups.points} label="Pendaftar baru per hari" />
        </Panel>
        <Panel
          title="Pengguna aktif per hari"
          description={`Hari ini ${formatNumber(overview.active.today)} · 7 hari terakhir ${formatNumber(overview.active.last7Days)}`}
        >
          <AreaChart points={active.points} label="Pengguna aktif per hari" />
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Metode masuk" description="Pendaftar baru pada periode ini">
          <ShareBars
            items={[
              { name: "Email", value: methods.email },
              { name: "Google", value: methods.google },
              { name: "GitHub", value: methods.github },
            ]}
            empty="Belum ada pendaftar pada periode ini."
          />
        </Panel>
        <Panel title="Platform" description="Pengguna aktif pada periode ini">
          <ShareBars
            items={[
              { name: "Aplikasi Android", value: platforms.android },
              { name: "Portal web", value: platforms.web },
              { name: "Lainnya", value: platforms.other },
            ]}
            empty="Belum ada pengguna aktif pada periode ini."
          />
        </Panel>
        <Panel title="Total keseluruhan" description="Sejak awal">
          <dl className="divide-y divide-border text-xs">
            {[
              { label: "Pengguna", value: formatNumber(totals.users), href: "/dashboard/users" },
              { label: "Organisasi", value: formatNumber(totals.organizations) },
              { label: "Website online", value: `${formatNumber(totals.sitesOnline)} dari ${formatNumber(totals.websites)}` },
              { label: "Template tayang", value: formatNumber(totals.templatesPublished) },
              { label: "Kritik & saran terbuka", value: formatNumber(totals.feedbackOpen), href: "/dashboard/feedback" },
              { label: "Database", value: system?.databaseOk ? "Terhubung" : "Tidak terbaca", href: "/dashboard/system" },
            ].map((row) => (
              <div key={row.label} className="flex justify-between gap-3 py-2.5 first:pt-0">
                <dt className="text-muted">{row.label}</dt>
                <dd className="font-semibold text-foreground">
                  {row.href ? <Link href={row.href} className="text-link hover:underline">{row.value}</Link> : row.value}
                </dd>
              </div>
            ))}
          </dl>
        </Panel>
      </div>
    </div>
  );
}
