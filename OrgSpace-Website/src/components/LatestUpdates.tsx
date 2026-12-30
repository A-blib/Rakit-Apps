"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import type { PortalUpdate, PortalUpdateCategory } from "@/lib/api/types";
import { UPDATE_CATEGORY_LABEL, formatDate, updateImageSrc } from "@/lib/format";

/**
 * Data fallback contoh jika tabel portal_updates di backend belum memiliki berita tayang.
 * Memastikan section berita tetap tampil memukau dan informatif bagi pengunjung landing page.
 */
const FALLBACK_UPDATES: PortalUpdate[] = [
  {
    id: "bfb82e06-a359-47f0-b979-5a9cd10baa7e",
    category: "fitur",
    status: "published",
    title: "Pratinjau Interaktif Template Langsung di Portal",
    summary:
      "Kini pengurus organisasi dapat mencoba dan menjelajahi template website secara live sebelum menerbitkan ke publik.",
    content: null,
    imageAlt: "Pratinjau Template Interaktif",
    imageUpdatedAt: null,
    publishedAt: "2026-10-27T20:46:27Z",
    displayDays: null,
    expiresAt: null,
    expired: false,
    updatedAt: "2026-10-27T20:46:27Z",
  },
  {
    id: "d2b2de5d-1d9c-48dc-b736-ed8c893a1be9",
    category: "desain",
    status: "published",
    title: "Pembaruan Antarmuka & Sistem Navigasi OrgSpace",
    summary:
      "Tampilan dashboard dan website builder kini lebih responsif, cepat, dan nyaman digunakan langsung dari smartphone.",
    content: null,
    imageAlt: "Desain Baru OrgSpace",
    imageUpdatedAt: null,
    publishedAt: "2026-10-28T14:20:00Z",
    displayDays: null,
    expiresAt: null,
    expired: false,
    updatedAt: "2026-10-28T14:20:00Z",
  },
  {
    id: "e4f5a6b7-8c9d-0e1f-2a3b-4c5d6e7f8a9b",
    category: "optimasi",
    status: "published",
    title: "Peningkatan Kecepatan Hosting & Sertifikat SSL Otomatis",
    summary:
      "Setiap website organisasi yang diterbitkan otomatis dilengkapi kompresi aset cepat dan sertifikat keamanan SSL gratis.",
    content: null,
    imageAlt: "Kecepatan Hosting OrgSpace",
    imageUpdatedAt: null,
    publishedAt: "2026-11-01T09:15:00Z",
    displayDays: null,
    expiresAt: null,
    expired: false,
    updatedAt: "2026-11-01T09:15:00Z",
  },
];

/**
 * Pemetaan foto lokal yang tersedia di /public/problem/.
 * Berita yang belum memiliki file foto akan menampilkan gradasi biru lembut agar tidak terjadi 404.
 */
const LOCAL_NEWS_MEDIA: Record<string, { src: string; alt: string }> = {
  "Pratinjau Interaktif Template Langsung di Portal": {
    src: "/problem/news-preview.jpeg",
    alt: "Tangan pengguna membuka pratinjau template website organisasi di laptop pada portal OrgSpace",
  },
  "Pembaruan Antarmuka & Sistem Navigasi OrgSpace": {
    src: "/problem/news-design.png",
    alt: "Laptop dan smartphone menampilkan pembaruan antarmuka dashboard biru OrgSpace dengan palet warna dan pena stylus",
  },
  "Peningkatan Kecepatan Hosting & Sertifikat SSL Otomatis": {
    src: "/problem/news-speed.png",
    alt: "Laptop di meja gelap dengan jejak cahaya biru dan gembok logam yang melambangkan kecepatan hosting dan keamanan SSL",
  },
};

interface CategoryStyle {
  pillClass: string;
  activeRowClass: string;
  ctaHoverClass: string;
  progressBg: string;
}

const CATEGORY_STYLES: Record<PortalUpdateCategory | "default", CategoryStyle> = {
  fitur: {
    pillClass:
      "bg-blue-50 dark:bg-blue-950/60 text-[#0070E0] dark:text-[#66B2FF] border-blue-200/80 dark:border-blue-800/70",
    activeRowClass:
      "border-blue-300/90 dark:border-blue-500/70 bg-blue-50/55 dark:bg-[#0F2A54] shadow-[0_14px_30px_-18px_rgba(22,119,255,0.35)]",
    ctaHoverClass:
      "hover:border-[#1677FF] hover:bg-[#1677FF] hover:text-white hover:shadow-md hover:shadow-blue-500/20",
    progressBg: "bg-[#1677FF]",
  },
  desain: {
    pillClass:
      "bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border-purple-200/80 dark:border-purple-800/70",
    activeRowClass:
      "border-purple-300/90 dark:border-purple-500/70 bg-purple-50/55 dark:bg-[#1E1E52] shadow-[0_14px_30px_-18px_rgba(124,58,237,0.35)]",
    ctaHoverClass:
      "hover:border-purple-600 hover:bg-purple-600 hover:text-white hover:shadow-md hover:shadow-purple-500/20",
    progressBg: "bg-purple-600",
  },
  optimasi: {
    pillClass:
      "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-800/70",
    activeRowClass:
      "border-emerald-300/90 dark:border-emerald-500/70 bg-emerald-50/55 dark:bg-[#0B333C] shadow-[0_14px_30px_-18px_rgba(5,150,105,0.35)]",
    ctaHoverClass:
      "hover:border-emerald-600 hover:bg-emerald-600 hover:text-white hover:shadow-md hover:shadow-emerald-500/20",
    progressBg: "bg-emerald-500",
  },
  lainnya: {
    pillClass:
      "bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border-sky-200/80 dark:border-sky-800/70",
    activeRowClass:
      "border-sky-300/90 dark:border-sky-500/70 bg-sky-50/55 dark:bg-[#0D2C4F] shadow-[0_14px_30px_-18px_rgba(2,132,199,0.35)]",
    ctaHoverClass:
      "hover:border-sky-600 hover:bg-sky-600 hover:text-white hover:shadow-md hover:shadow-sky-500/20",
    progressBg: "bg-sky-500",
  },
  default: {
    pillClass:
      "bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border-sky-200/80 dark:border-sky-800/70",
    activeRowClass:
      "border-sky-300/90 dark:border-sky-500/70 bg-sky-50/55 dark:bg-[#0D2C4F] shadow-[0_14px_30px_-18px_rgba(2,132,199,0.35)]",
    ctaHoverClass:
      "hover:border-sky-600 hover:bg-sky-600 hover:text-white hover:shadow-md hover:shadow-sky-500/20",
    progressBg: "bg-sky-500",
  },
};

function getCategoryStyle(category: PortalUpdateCategory): CategoryStyle {
  return CATEGORY_STYLES[category] ?? CATEGORY_STYLES.default;
}

function getCategoryLabel(category: PortalUpdateCategory): string {
  return UPDATE_CATEGORY_LABEL[category] ?? "Informasi";
}

function parseTimestamp(update: PortalUpdate): number {
  const raw = update.publishedAt ?? update.updatedAt ?? "";
  const time = Date.parse(raw);
  return Number.isNaN(time) ? 0 : time;
}

/** Visual berita: foto dari backend, foto lokal di /public/problem/, atau gradasi biru lembut. */
function NewsMedia({
  update,
  compact = false,
  hoverClassName = "",
}: {
  update: PortalUpdate;
  compact?: boolean;
  hoverClassName?: string;
}) {
  const backendImage = updateImageSrc(update);
  const localPhoto = LOCAL_NEWS_MEDIA[update.title];

  if (backendImage) {
    return (
      <Image
        src={backendImage}
        alt={update.imageAlt ?? `Foto berita ${update.title}`}
        fill
        loading="lazy"
        unoptimized
        sizes={compact ? "88px" : "(min-width: 768px) 720px, 100vw"}
        className={`night-news-photo object-cover object-center transition-transform duration-500 ease-out ${hoverClassName}`}
      />
    );
  }

  if (localPhoto) {
    return (
      <Image
        src={localPhoto.src}
        alt={localPhoto.alt}
        fill
        loading="lazy"
        sizes={compact ? "88px" : "(min-width: 768px) 720px, 100vw"}
        className={`night-news-photo object-cover object-center transition-transform duration-500 ease-out ${hoverClassName}`}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`h-full w-full bg-gradient-to-br from-[#DBEAFE] via-[#EBF5FF] to-[#93C5FD] dark:from-[#0B1E36] dark:via-[#12325E] dark:to-[#1E4E8C] transition-transform duration-500 ease-out ${hoverClassName}`}
    />
  );
}

/**
 * Section "Berita terbaru dari kami" bergaya majalah.
 * Menampilkan maksimal 3 berita terbaru (terbaru duluan) dengan auto-advance 6 detik di desktop.
 */
export function LatestUpdates({ updates }: { updates: PortalUpdate[] }) {
  const sectionRef = useRef<HTMLElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [entered, setEntered] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isInView, setIsInView] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const displayUpdates = useMemo(() => {
    const source = updates && updates.length > 0 ? updates : FALLBACK_UPDATES;
    return [...source].sort((a, b) => parseTimestamp(b) - parseTimestamp(a)).slice(0, 3);
  }, [updates]);

  const count = displayUpdates.length;
  const safeIndex = count > 0 ? Math.min(activeIndex, count - 1) : 0;
  const autoAdvanceActive = isDesktop && !reducedMotion && count > 1;
  const progressPaused = isPaused || !isInView;

  // Pantau ukuran layar (md: 768px) dan preferensi prefers-reduced-motion
  useEffect(() => {
    const mqDesktop = window.matchMedia("(min-width: 768px)");
    const mqMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    const sync = () => {
      setIsDesktop(mqDesktop.matches);
      setReducedMotion(mqMotion.matches);
      if (mqMotion.matches) setEntered(true);
    };
    sync();

    mqDesktop.addEventListener("change", sync);
    mqMotion.addEventListener("change", sync);
    return () => {
      mqDesktop.removeEventListener("change", sync);
      mqMotion.removeEventListener("change", sync);
    };
  }, []);

  // Pantau visibilitas section: memicu animasi masuk sekali & menjeda auto-advance saat di luar layar
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      const id = window.requestAnimationFrame(() => {
        setEntered(true);
        setIsInView(true);
      });
      return () => window.cancelAnimationFrame(id);
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsInView(entry.isIntersecting);
        if (entry.isIntersecting) setEntered(true);
      },
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const handleAdvance = () => {
    if (count <= 1) return;
    setActiveIndex((prev) => (prev + 1) % count);
  };

  return (
    <section
      ref={sectionRef}
      id="berita-terbaru"
      className="relative w-full overflow-x-clip bg-gradient-to-b from-white via-[#F0F7FF] to-white dark:bg-none dark:bg-[#050F1D] pt-5 pb-5 md:pt-8 md:pb-8 scroll-mt-[110px] text-[#0B1E36] dark:text-[#F2F6FF] transition-colors duration-[400ms]"
      aria-labelledby="berita-terbaru-heading"
    >
      {/* Pendar lembut tanpa garis pemisah */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute top-[10%] left-[8%] h-[320px] w-[320px] rounded-full bg-[#8CC2FF]/22 dark:bg-[#1677FF]/14 blur-3xl" />
        <div className="absolute bottom-[8%] right-[6%] h-[360px] w-[360px] rounded-full bg-[#00C9F2]/12 dark:bg-[#0B5ED7]/18 blur-3xl" />
      </div>

      <div className="relative z-10 mx-auto max-w-[1200px] px-4 sm:px-6">
        {/* Header Section */}
        <div
          className={`flex flex-col items-center text-center max-w-3xl mx-auto ${
            entered ? "news-header-in" : "pop-waiting"
          }`}
        >
          <h2
            id="berita-terbaru-heading"
            className="text-[30px] sm:text-[36px] lg:text-[40px] font-black tracking-tight text-[#0B1E36] dark:text-white leading-[1.12]"
          >
            Berita terbaru dari kami
          </h2>

          <p className="mt-3 max-w-2xl text-[15px] sm:text-[16px] text-[#475569] dark:text-slate-300 leading-relaxed">
            Ikuti rilis fitur terbaru, tips optimasi website organisasi, dan kabar pengembangan ekosistem OrgSpace.
          </p>
        </div>

        {/* Tata Letak Majalah: 60% kartu unggulan di kiri, 40% daftar 3 baris di kanan */}
        <div
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onFocusCapture={() => setIsPaused(true)}
          onBlurCapture={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
              setIsPaused(false);
            }
          }}
          className={`mt-10 sm:mt-12 grid gap-8 items-stretch ${
            count === 1
              ? "grid-cols-1 max-w-[720px] mx-auto"
              : "grid-cols-1 md:grid-cols-[minmax(0,6fr)_minmax(0,4fr)]"
          }`}
        >
          {/* Kolom Kiri (60%): Kartu Unggulan — semua slide bertumpuk di sel grid yang sama agar tinggi tidak melompat */}
          <div
            className={`group/featured relative grid overflow-hidden rounded-[24px] border border-slate-200/90 dark:border-[#38E1FF]/20 bg-white dark:bg-[rgba(16,28,51,0.65)] dark:backdrop-blur-md shadow-[0_18px_40px_-24px_rgba(11,30,54,0.22)] dark:shadow-[0_22px_48px_-24px_rgba(0,0,0,0.75)] ${
              entered ? "news-featured-in" : "opacity-0 translate-y-6"
            }`}
          >
            {displayUpdates.map((update, idx) => {
              const isActive = idx === safeIndex;
              const style = getCategoryStyle(update.category);

              return (
                <article
                  key={update.id}
                  aria-hidden={!isActive || undefined}
                  className={`news-featured-slide col-start-1 row-start-1 flex flex-col bg-white dark:bg-transparent ${
                    isActive
                      ? "z-10 opacity-100 translate-y-0 pointer-events-auto"
                      : "z-0 opacity-0 translate-y-2 pointer-events-none"
                  }`}
                >
                  {/* Foto di atas: lebar penuh, tinggi 260px, gradasi bawah navy lembut */}
                  <div className="relative h-[260px] w-full shrink-0 overflow-hidden rounded-t-[24px] border-b border-slate-100 dark:border-[#38E1FF]/15">
                    <NewsMedia update={update} hoverClassName="group-hover/featured:scale-105" />

                    {/* Gradasi bawah lembut agar badge kategori & tanggal selalu terbaca */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#07152B]/75 via-[#07152B]/20 to-transparent dark:from-[#050F1D]/92 dark:via-[#050F1D]/40 dark:to-transparent"
                    />

                    <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-center justify-between gap-2 p-4 sm:p-5">
                      <span className="inline-flex items-center rounded-full border border-white/30 bg-white/95 dark:bg-[#07152B]/90 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#0B1E36] dark:text-white shadow-sm backdrop-blur-xs">
                        {getCategoryLabel(update.category)}
                      </span>
                      {update.publishedAt && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#07152B]/65 px-3 py-1 text-xs font-semibold text-white shadow-sm backdrop-blur-xs">
                          <svg className="size-3.5 text-[#7CC4FF]" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                            <path
                              fillRule="evenodd"
                              d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z"
                              clipRule="evenodd"
                            />
                          </svg>
                          {formatDate(update.publishedAt)}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Detail Berita Unggulan */}
                  <div className="flex flex-1 flex-col p-6 sm:p-7">
                    <h3 className="text-[22px] sm:text-[24px] font-bold text-[#0B1E36] dark:text-white leading-[1.28]">
                      {update.title}
                    </h3>

                    <p className="mt-2.5 flex-1 text-[15px] text-[#475569] dark:text-slate-300 leading-relaxed line-clamp-3">
                      {update.summary}
                    </p>

                    <div className="mt-6">
                      <a
                        href={`/info/${update.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        tabIndex={isActive ? 0 : -1}
                        className={`night-btn-glow night-btn-cyan group/cta inline-flex min-h-[44px] md:min-h-0 items-center justify-center gap-2 rounded-xl border border-slate-200/90 dark:border-[#38E1FF]/32 bg-slate-50/80 dark:bg-[#08162B] px-5 py-2.5 text-sm font-bold text-[#0B1E36] dark:text-[#F2F6FF] transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1677FF] ${style.ctaHoverClass}`}
                        aria-label={`Lihat detail berita: ${update.title} (tab baru)`}
                      >
                        <span>Baca Selengkapnya</span>
                        <svg className="size-4 transition-transform duration-200 group-hover/cta:translate-x-0.5 group-hover/cta:-translate-y-0.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                          <path
                            fillRule="evenodd"
                            d="M5.22 14.78a.75.75 0 001.06 0l7.22-7.22v5.69a.75.75 0 001.5 0v-7.5a.75.75 0 00-.75-.75h-7.5a.75.75 0 000 1.5h5.69l-7.22 7.22a.75.75 0 000 1.06z"
                            clipRule="evenodd"
                          />
                        </svg>
                      </a>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Kolom Kanan (40%): Daftar semua 3 berita sebagai baris interaktif */}
          {count > 1 && (
            <div className="flex flex-col justify-between gap-4" role="tablist" aria-label="Pilih berita unggulan">
              {displayUpdates.map((update, idx) => {
                const isActive = idx === safeIndex;
                const style = getCategoryStyle(update.category);

                return (
                  <button
                    key={update.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveIndex(idx)}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onFocus={() => setActiveIndex(idx)}
                    style={entered ? { animationDelay: `${500 + idx * 240}ms` } : undefined}
                    className={`group/row relative flex flex-1 items-center gap-4 overflow-hidden rounded-[24px] border p-4 text-left transition-colors duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1677FF] dark:backdrop-blur-md ${
                      entered ? "news-row-in" : "opacity-0 translate-x-6"
                    } ${
                      isActive
                        ? style.activeRowClass
                        : "border-slate-200/90 dark:border-[#38E1FF]/16 bg-white/95 dark:bg-[rgba(16,28,51,0.65)] shadow-[0_10px_28px_-22px_rgba(11,30,54,0.2)] hover:border-slate-300 dark:hover:border-[#38E1FF]/38"
                    }`}
                  >
                    {/* Thumbnail 88x88 dengan sudut 14px */}
                    <div className="relative size-[88px] shrink-0 overflow-hidden rounded-[14px] border border-slate-100 dark:border-[#38E1FF]/18">
                      <NewsMedia update={update} compact hoverClassName="group-hover/row:scale-105" />
                      <div aria-hidden="true" className="hidden dark:block pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050F1D]/65 via-transparent to-transparent" />
                    </div>

                    {/* Metadata & Judul (maks 2 baris) */}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider leading-tight ${style.pillClass}`}
                        >
                          {getCategoryLabel(update.category)}
                        </span>
                        {update.publishedAt && (
                          <span className="text-[11px] font-medium text-[#64748B] dark:text-slate-300">
                            {formatDate(update.publishedAt)}
                          </span>
                        )}
                      </div>

                      <h3 className="mt-2 text-[16px] font-bold text-[#0B1E36] dark:text-white leading-snug line-clamp-2">
                        {update.title}
                      </h3>
                    </div>

                    {/* Garis progres tipis 6s pada baris aktif (dark: neon glow) */}
                    {isActive && autoAdvanceActive && (
                      <span
                        key={`${update.id}-${safeIndex}`}
                        aria-hidden="true"
                        onAnimationEnd={handleAdvance}
                        style={{ animationPlayState: progressPaused ? "paused" : "running" }}
                        className={`news-progress-bar pointer-events-none absolute inset-x-0 bottom-0 h-[3px] origin-left dark:shadow-[0_0_12px_rgba(56,225,255,0.85)] ${style.progressBg}`}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
