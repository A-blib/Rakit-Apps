"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

interface MenuItem {
  href: string;
  label: string;
  /** Isi <svg viewBox="0 0 20 20">. */
  icon: React.ReactNode;
}

const MENU_SECTIONS: { title: string; items: MenuItem[] }[] = [
  {
    title: "Analitik",
    items: [
      {
        href: "/dashboard",
        label: "Ringkasan",
        icon: (
          <>
            <path d="M2 10a8 8 0 018-8v8h8a8 8 0 11-16 0z" />
            <path d="M12 2.252A8.014 8.014 0 0117.748 8H12V2.252z" />
          </>
        ),
      },
      {
        href: "/dashboard/revenue",
        label: "Pendapatan",
        icon: (
          <>
            <path d="M4 4a2 2 0 00-2 2v1h16V6a2 2 0 00-2-2H4z" />
            <path fillRule="evenodd" d="M18 9H2v5a2 2 0 002 2h12a2 2 0 002-2V9zM4 13a1 1 0 011-1h1a1 1 0 110 2H5a1 1 0 01-1-1zm5-1a1 1 0 100 2h1a1 1 0 100-2H9z" clipRule="evenodd" />
          </>
        ),
      },
      {
        href: "/dashboard/users",
        label: "Pengguna",
        icon: (
          <>
            <path d="M9 6a3 3 0 11-6 0 3 3 0 016 0zM17 6a3 3 0 11-6 0 3 3 0 016 0zM12.93 17c.046-.327.07-.66.07-1a6.97 6.97 0 00-1.5-4.33A5 5 0 0119 16v1h-6.07zM6 11a5 5 0 015 5v1H1v-1a5 5 0 015-5z" />
          </>
        ),
      },
      {
        href: "/dashboard/traffic",
        label: "Lalu Lintas API",
        icon: (
          <>
            <path fillRule="evenodd" d="M12 7a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0V8.414l-4.293 4.293a1 1 0 01-1.414 0L8 10.414l-4.293 4.293a1 1 0 01-1.414-1.414l5-5a1 1 0 011.414 0L11 10.586 14.586 7H12z" clipRule="evenodd" />
          </>
        ),
      },
    ],
  },
  {
    title: "Konten portal",
    items: [
      {
        href: "/dashboard/landing",
        label: "Konten Landing",
        icon: (
          <>
            <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" />
          </>
        ),
      },
      {
        href: "/dashboard/info",
        label: "Info Terbaru",
        icon: (
          <>
            <path fillRule="evenodd" d="M18 3a1 1 0 00-1.447-.894L8.763 6H5a3 3 0 000 6h.28l1.771 5.316A1 1 0 008 18h1a1 1 0 001-1v-4.382l6.553 3.276A1 1 0 0018 15V3z" clipRule="evenodd" />
          </>
        ),
      },
      {
        href: "/dashboard/docs",
        label: "Dokumentasi",
        icon: (
          <>
            <path d="M9 4.804A7.968 7.968 0 005.5 4c-1.255 0-2.443.29-3.5.804v10A7.969 7.969 0 015.5 14c1.669 0 3.218.51 4.5 1.385A7.962 7.962 0 0114.5 14c1.255 0 2.443.29 3.5.804v-10A7.968 7.968 0 0014.5 4c-1.255 0-2.443.29-3.5.804V12a1 1 0 11-2 0V4.804z" />
          </>
        ),
      },
    ],
  },
  {
    title: "Dukungan & sistem",
    items: [
      {
        href: "/dashboard/feedback",
        label: "Kritik & Saran",
        icon: (
          <>
            <path fillRule="evenodd" d="M18 10c0 3.866-3.582 7-8 7a8.841 8.841 0 01-4.083-.98L2 17l1.338-3.123C2.493 12.767 2 11.434 2 10c0-3.866 3.582-7 8-7s8 3.134 8 7zM7 9H5v2h2V9zm8 0h-2v2h2V9zm-5 0H8v2h2V9z" clipRule="evenodd" />
          </>
        ),
      },
      {
        href: "/dashboard/system",
        label: "Status Sistem",
        icon: (
          <>
            <path fillRule="evenodd" d="M2 5a2 2 0 012-2h12a2 2 0 012 2v2a2 2 0 01-2 2H4a2 2 0 01-2-2V5zm14 1a1 1 0 11-2 0 1 1 0 012 0zM2 13a2 2 0 012-2h12a2 2 0 012 2v2a2 2 0 01-2 2H4a2 2 0 01-2-2v-2zm14 1a1 1 0 11-2 0 1 1 0 012 0z" clipRule="evenodd" />
          </>
        ),
      },
      {
        href: "/dashboard/settings",
        label: "Pengaturan",
        icon: (
          <>
            <path fillRule="evenodd" d="M11.49 3.17c-.38-1.56-2.6-1.56-2.98 0a1.532 1.532 0 01-2.286.948c-1.372-.836-2.942.734-2.106 2.106.54.886.061 2.042-.947 2.287-1.561.379-1.561 2.6 0 2.978a1.532 1.532 0 01.947 2.287c-.836 1.372.734 2.942 2.106 2.106a1.532 1.532 0 012.287.947c.379 1.561 2.6 1.561 2.978 0a1.533 1.533 0 012.287-.947c1.372.836 2.942-.734 2.106-2.106a1.533 1.533 0 01.947-2.287c1.561-.379 1.561-2.6 0-2.978a1.532 1.532 0 01-.947-2.287c.836-1.372-.734-2.942-2.106-2.106a1.532 1.532 0 01-2.287-.947zM10 13a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd" />
          </>
        ),
      },
    ],
  },
];

/** HP: satu baris yang bisa digeser. Desktop: daftar berkelompok di sidebar. */
export function SidebarNav() {
  const pathname = usePathname();

  return (
    <nav className="flex gap-1 overflow-x-auto px-3 py-2 md:flex-col md:gap-5 md:py-4" aria-label="Menu dashboard">
      {MENU_SECTIONS.map((section) => (
        <div key={section.title} className="flex gap-1 md:flex-col">
          <p className="hidden px-3 pb-1 text-xs font-semibold text-muted md:block">{section.title}</p>
          {section.items.map((item) => {
            const active = item.href === "/dashboard" ? pathname === item.href : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] whitespace-nowrap transition-colors ${
                  active
                    ? "bg-primary-container font-bold text-on-primary-container"
                    : "font-medium text-muted hover:bg-surface-subtle hover:text-foreground"
                }`}
              >
                <svg className="size-4.5 shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
                  {item.icon}
                </svg>
                {item.label}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
