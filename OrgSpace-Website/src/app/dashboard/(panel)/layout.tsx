import { cookies } from "next/headers";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { requireAdmin } from "@/lib/auth/session";
import { logout } from "../actions";
import { SidebarNav } from "./SidebarNav";
import { DARK_STYLE_COOKIE } from "./theme";
import "./panel.css";

/** Semua halaman di grup (panel) hanya untuk admin; pemeriksaannya di sini (requireAdmin). */
export default async function PanelLayout({ children }: LayoutProps<"/dashboard">) {
  const { admin } = await requireAdmin();
  const darkStyle = (await cookies()).get(DARK_STYLE_COOKIE)?.value === "mono" ? "mono" : "blue";

  const initials =
    admin.displayName
      .split(" ")
      .map((n) => n[0])
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase() || "AD";

  return (
    <div
      id="panel"
      data-panel
      data-dark-style={darkStyle}
      className="flex min-h-screen flex-1 flex-col md:h-screen md:flex-row md:overflow-hidden"
    >
      <aside className="z-20 flex shrink-0 flex-col border-b border-border bg-surface md:h-screen md:w-64 md:border-r md:border-b-0">
        <div className="flex items-center justify-between px-5 py-4">
          <Link href="/dashboard" title="Ke Ringkasan">
            <Logo size="sm" withSubtitle />
          </Link>
          <Link
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg p-2 text-muted hover:bg-surface-subtle hover:text-foreground"
            aria-label="Buka situs publik di tab baru"
            title="Buka situs publik"
          >
            <svg className="size-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
              <path d="M11 3a1 1 0 100 2h2.586l-6.293 6.293a1 1 0 101.414 1.414L15 6.414V9a1 1 0 102 0V4a1 1 0 00-1-1h-5z" />
              <path d="M5 5a2 2 0 00-2 2v8a2 2 0 002 2h8a2 2 0 002-2v-3a1 1 0 10-2 0v3H5V7h3a1 1 0 000-2H5z" />
            </svg>
          </Link>
        </div>

        <div className="min-h-0 flex-1 md:overflow-y-auto">
          <SidebarNav />
        </div>

        <div className="flex items-center gap-3 border-t border-border p-4">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-on-primary">
            {initials}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-foreground">{admin.displayName}</p>
            <p className="truncate text-[11px] text-muted">{admin.email}</p>
          </div>
          <form action={logout}>
            <button
              type="submit"
              className="cursor-pointer rounded-lg px-2.5 py-2 text-xs font-semibold text-muted hover:bg-surface-subtle hover:text-error"
            >
              Keluar
            </button>
          </form>
        </div>
      </aside>

      <main className="panel-content min-w-0 flex-1 p-4 sm:p-6 md:h-screen md:overflow-y-auto md:p-8">{children}</main>
    </div>
  );
}
