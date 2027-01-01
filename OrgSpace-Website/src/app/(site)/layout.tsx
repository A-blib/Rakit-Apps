import Image from "next/image";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";

/** Kerangka halaman publik (landing & docs): header + footer terang ringkas selaras dengan CTA akhir. */
export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <SiteHeader />
      {/* Tarik main ke belakang header melayang (mobile 68px, sm+ 80px) agar latar hero penuh sampai tepi atas */}
      <main className="flex-1 -mt-[68px] sm:-mt-20 w-full overflow-x-clip">{children}</main>
      <footer className="relative w-full overflow-hidden border-t border-[#DCE3EC] dark:border-t-0 bg-[#EEF5FF] dark:bg-[#050F1D] text-[#475569] dark:text-[#A9B8D4] transition-colors duration-[400ms]">
        {/* Horizon bercahaya samar di tepi bawah (khusus dark mode) */}
        <div aria-hidden="true" className="night-only night-cta-horizon pointer-events-none absolute inset-x-0 bottom-0 h-32" />
        <div aria-hidden="true" className="night-only night-cta-horizon-line pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px]" />

        <div className="relative z-10 mx-auto max-w-[1200px] px-4 sm:px-6 pt-8 pb-[max(2rem,env(safe-area-inset-bottom))]">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            {/* Kiri: logo yang sudah ada */}
            <Link
              href="/"
              className="inline-flex min-h-[44px] md:min-h-0 items-center gap-2.5 shrink-0 rounded-[10px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1677FF] dark:focus-visible:outline-[#38E1FF]"
            >
              <Image
                src="/images/orgspace-emblem.png"
                alt="Logo OrgSpace"
                width={28}
                height={30}
                className="h-7.5 w-auto object-contain select-none"
              />
              <span className="text-lg font-extrabold tracking-tight text-[#0B1E36] dark:text-[#F2F6FF]">
                OrgSpace
              </span>
            </Link>

            {/* Kanan: tautan navigasi yang sudah ada */}
            <nav aria-label="Tautan footer" className="flex flex-wrap items-center justify-center gap-x-6 gap-y-1 text-sm font-medium">
              <Link href="/docs" className="footer-nav-link min-h-[44px] md:min-h-0 hover:text-[#0B1E36] dark:hover:text-[#38E1FF] transition-colors">
                Dokumentasi
              </Link>
              <Link
                href="/docs/kirim-kritik-dan-saran"
                className="footer-nav-link min-h-[44px] md:min-h-0 hover:text-[#0B1E36] dark:hover:text-[#38E1FF] transition-colors"
              >
                Kritik &amp; saran
              </Link>
              <Link href="/dashboard" className="footer-nav-link min-h-[44px] md:min-h-0 hover:text-[#0B1E36] dark:hover:text-[#38E1FF] transition-colors">
                Dashboard Tim
              </Link>
            </nav>
          </div>

          <div className="mt-5 pt-4 border-t border-[#DCE3EC]/70 dark:border-[#38E1FF]/15 text-center text-xs sm:text-sm text-[#64748B] dark:text-[#A9B8D4]">
            <span>© {new Date().getFullYear()} OrgSpace — Platform Website Organisasi Modern.</span>
          </div>
        </div>
      </footer>
    </>
  );
}
