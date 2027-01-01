"use client";

import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import Link from "next/link";
import { ALL_TESTIMONIALS, type TestimonialItem } from "@/lib/testimonials-data";

interface CategoryAccent {
  hex: string;
  shadowRgba: string;
  tagClass: string;
}

const CATEGORY_ACCENTS: Record<TestimonialItem["categoryKey"] | "user", CategoryAccent> = {
  bem: {
    hex: "#2563EB",
    shadowRgba: "rgba(37, 99, 235, 0.26)",
    tagClass:
      "bg-blue-50 text-blue-700 border-blue-200/80 dark:bg-blue-950/60 dark:text-sky-200 dark:border-blue-800/70",
  },
  osis: {
    hex: "#7C3AED",
    shadowRgba: "rgba(124, 58, 237, 0.26)",
    tagClass:
      "bg-purple-50 text-purple-700 border-purple-200/80 dark:bg-purple-950/60 dark:text-purple-200 dark:border-purple-800/70",
  },
  ukm: {
    hex: "#D97706",
    shadowRgba: "rgba(217, 119, 6, 0.26)",
    tagClass:
      "bg-amber-50 text-amber-800 border-amber-200/80 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-800/70",
  },
  himpunan: {
    hex: "#4F46E5",
    shadowRgba: "rgba(79, 70, 229, 0.26)",
    tagClass:
      "bg-indigo-50 text-indigo-700 border-indigo-200/80 dark:bg-indigo-950/60 dark:text-indigo-200 dark:border-indigo-800/70",
  },
  pramuka: {
    hex: "#0D9488",
    shadowRgba: "rgba(13, 148, 136, 0.26)",
    tagClass:
      "bg-teal-50 text-teal-700 border-teal-200/80 dark:bg-teal-950/60 dark:text-teal-200 dark:border-teal-800/70",
  },
  komunitas: {
    hex: "#E11D48",
    shadowRgba: "rgba(225, 29, 72, 0.24)",
    tagClass:
      "bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-800/70",
  },
  user: {
    hex: "#059669",
    shadowRgba: "rgba(5, 150, 105, 0.28)",
    tagClass:
      "bg-emerald-50 text-emerald-700 border-emerald-200/90 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-800/70",
  },
};

function getCategoryAccent(item: TestimonialItem): CategoryAccent {
  if (item.isUserAdded) return CATEGORY_ACCENTS.user;
  return CATEGORY_ACCENTS[item.categoryKey] ?? CATEGORY_ACCENTS.bem;
}

/** Kartu testimoni (440px desktop / 300px mobile, padding 32px, radius 24px, tinggi otomatis seragam per baris). */
function TestimonialCard({
  item,
  onSelect,
  isDuplicate = false,
  className = "",
}: {
  item: TestimonialItem;
  onSelect: (item: TestimonialItem) => void;
  isDuplicate?: boolean;
  className?: string;
}) {
  const accent = getCategoryAccent(item);
  const cardStyle = {
    borderTopColor: accent.hex,
    "--tstm-accent-shadow": accent.shadowRgba,
  } as CSSProperties;

  return (
    <button
      type="button"
      tabIndex={isDuplicate ? -1 : 0}
      aria-hidden={isDuplicate || undefined}
      onClick={() => onSelect(item)}
      style={cardStyle}
      className={`tstm-card group relative flex flex-col justify-between gap-5 overflow-hidden rounded-[24px] border border-t-[3px] border-slate-200/90 dark:border-[#38E1FF]/18 bg-white/95 dark:bg-[rgba(16,28,51,0.65)] dark:backdrop-blur-md p-8 text-left shadow-xs dark:shadow-[0_18px_40px_-20px_rgba(0,0,0,0.75)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0099FF] ${className}`}
    >
      {/* Cahaya atas berwarna lembut khusus dark mode */}
      <span
        aria-hidden="true"
        className="hidden dark:block pointer-events-none absolute inset-x-0 top-0 h-20 opacity-45"
        style={{ background: `radial-gradient(ellipse 75% 100% at 50% 0%, ${accent.hex}55 0%, transparent 72%)` }}
      />
      <div className="flex flex-col gap-5 min-w-0 w-full">
        {/* Bintang, Tag Kategori & tanda kutip kecil di kanan atas tepat di bawah tag (tidak di belakang teks) */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-1 pt-0.5 text-amber-400" aria-label={`${item.rating || 5} dari 5 bintang`}>
            {[...Array(item.rating || 5)].map((_, i) => (
              <svg key={i} className="size-4 fill-current" viewBox="0 0 20 20" aria-hidden="true">
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
              </svg>
            ))}
          </div>
          <div className="flex flex-col items-end gap-2 shrink-0">
            <span
              className={`max-w-[190px] truncate rounded-full border px-2.5 py-0.5 text-[11px] font-bold leading-tight ${accent.tagClass}`}
            >
              {item.isUserAdded ? "Ulasan Baru" : item.category}
            </span>
            <svg
              aria-hidden="true"
              viewBox="0 0 64 48"
              style={{ color: accent.hex }}
              className="pointer-events-none select-none h-5 w-7 opacity-25 dark:opacity-35"
              fill="currentColor"
            >
              <path d="M18.4 0C7.8 5.2 0 15.6 0 28.4 0 39.2 6.8 48 16.4 48c7.6 0 13.6-5.6 13.6-13.2 0-7.2-5.2-12.4-12-12.4-1.6 0-3.2.4-4.4 1 .8-6.2 5-12.2 11.2-15.8L18.4 0zm34 0C41.8 5.2 34 15.6 34 28.4 34 39.2 40.8 48 50.4 48c7.6 0 13.6-5.6 13.6-13.2 0-7.2-5.2-12.4-12-12.4-1.6 0-3.2.4-4.4 1 .8-6.2 5-12.2 11.2-15.8L52.4 0z" />
            </svg>
          </div>
        </div>

        {/* Kutipan 16px tidak miring, line-height 1.75, maks 4 baris */}
        <p className="text-[16px] not-italic text-[#334155] dark:text-slate-200 leading-[1.75] line-clamp-4">
          &ldquo;{item.content}&rdquo;
        </p>
      </div>

      {/* Blok Penulis: nama, peran, dan organisasi pada baris terpisah tanpa terpotong "..." */}
      <div className="flex items-start gap-3 min-w-0 w-full">
        <div
          style={{ backgroundColor: accent.hex }}
          className="flex size-10 shrink-0 items-center justify-center rounded-xl font-bold text-xs text-white shadow-xs"
        >
          {item.avatarText}
        </div>
        <div className="min-w-0 flex flex-col gap-0.5">
          <p className="text-[14px] font-bold text-[#0B1E36] dark:text-white leading-snug">{item.name}</p>
          <p className="text-[13px] text-[#64748B] dark:text-slate-300 leading-snug">{item.role}</p>
          <p className="text-[12px] font-semibold text-[#0070BA] dark:text-[#00C9F2] leading-snug">{item.org}</p>
        </div>
      </div>
    </button>
  );
}

export function TestimonialsSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const [userTestimonials, setUserTestimonials] = useState<TestimonialItem[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeQuote, setActiveQuote] = useState<TestimonialItem | null>(null);
  const [headerEntered, setHeaderEntered] = useState(false);

  // Form states
  const [name, setName] = useState("");
  const [org, setOrg] = useState("");
  const [role, setRole] = useState("");
  const [content, setContent] = useState("");
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);

  // Animasi fade-up header sekali saja saat section terlihat
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || headerEntered) return;
    if (typeof IntersectionObserver === "undefined") {
      const id = window.requestAnimationFrame(() => setHeaderEntered(true));
      return () => window.cancelAnimationFrame(id);
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setHeaderEntered(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [headerEntered]);

  // Tutup popup kutipan penuh atau form testimoni lewat tombol Escape
  useEffect(() => {
    if (!activeQuote && !isModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setActiveQuote(null);
        setIsModalOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeQuote, isModalOpen]);

  // Load testimonials from localStorage safely on client
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const stored = localStorage.getItem("orgspace_user_testimonials");
        if (stored) {
          const parsed = JSON.parse(stored) as TestimonialItem[];
          if (Array.isArray(parsed) && parsed.length > 0) {
            setUserTestimonials(parsed);
          }
        }
      } catch {
        // Fallback silently if localStorage is not accessible
      }
    }, 0);

    return () => clearTimeout(timer);
  }, []);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim() || !org.trim() || !content.trim()) return;

    // Create initials
    const initials =
      name
        .split(" ")
        .map((n) => n[0])
        .filter(Boolean)
        .slice(0, 2)
        .join("")
        .toUpperCase() || "PL";

    const newTestimonial: TestimonialItem = {
      id: `user-${Date.now()}`,
      name: name.trim(),
      role: role.trim() || "Pengurus Organisasi",
      org: org.trim(),
      category: "Testimoni Pengguna",
      categoryKey: "komunitas",
      rating,
      date: "Baru saja",
      content: content.trim(),
      avatarBg: "bg-emerald-600 text-white",
      avatarText: initials,
      isUserAdded: true,
    };

    const updated = [newTestimonial, ...userTestimonials];
    setUserTestimonials(updated);

    try {
      localStorage.setItem("orgspace_user_testimonials", JSON.stringify(updated));
    } catch {
      // Ignore storage errors
    }

    setSubmitted(true);
    setTimeout(() => {
      setSubmitted(false);
      setIsModalOpen(false);
      setName("");
      setOrg("");
      setRole("");
      setContent("");
      setRating(5);
    }, 1600);
  }

  const allTestimonials = [...userTestimonials, ...ALL_TESTIMONIALS];
  // Landing page HANYA menampilkan 6 kartu testimoni (baris 1: 1-3, baris 2: 4-6)
  const visibleTestimonials = allTestimonials.slice(0, 6);
  const rowOneItems = visibleTestimonials.slice(0, 3);
  const rowTwoItems = visibleTestimonials.slice(3, 6);
  const activeQuoteAccent = activeQuote ? getCategoryAccent(activeQuote) : null;

  return (
    <section
      ref={sectionRef}
      id="testimoni"
      className="relative w-full overflow-x-clip bg-gradient-to-b from-white via-[#F0F7FF] to-white dark:bg-none dark:bg-[#050F1D] text-[#0B1E36] dark:text-[#F2F6FF] pt-5 pb-5 md:pt-8 md:pb-8 scroll-mt-[110px] transition-colors duration-[400ms]"
    >
      {/* Pendar cahaya lembut di latar tanpa garis pemisah */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute top-[6%] left-[10%] h-[320px] w-[320px] rounded-full bg-[#8CC2FF]/22 dark:bg-[#1677FF]/14 blur-3xl" />
        <div className="absolute top-[22%] right-[8%] h-[360px] w-[360px] rounded-full bg-[#00C9F2]/12 dark:bg-[#0B5ED7]/18 blur-3xl" />
      </div>

      {/* Header dengan jarak lega */}
      <div
        className={`relative z-10 mx-auto max-w-3xl px-4 sm:px-6 text-center ${
          headerEntered ? "tstm-header-in" : "pop-waiting"
        }`}
      >
        <h2 className="text-[30px] sm:text-[36px] lg:text-[40px] font-black tracking-tight text-[#0B1E36] dark:text-white leading-[1.08]">
          Kata Pelanggan Kami
        </h2>

        <p className="mt-6 text-[15px] sm:text-[16px] text-[#64748B] dark:text-slate-300 leading-relaxed">
          Cerita dan pengalaman langsung dari rekan-rekan pengurus yang telah mencoba kemudahan membuat website organisasi dengan OrgSpace.
        </p>

        {/* Tombol Tulis Testimoni Utama */}
        <div className="mt-8 flex justify-center">
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="night-btn-glow night-btn-cyan inline-flex min-h-[44px] sm:h-10 items-center gap-2 rounded-full border border-[#0099FF] dark:border-[#38E1FF]/50 bg-blue-50/80 dark:bg-[rgba(16,28,51,0.68)] px-6 text-xs sm:text-sm font-bold text-[#0070BA] dark:text-[#38E1FF] shadow-xs hover:bg-[#0099FF] hover:text-white hover:shadow-md hover:scale-105 active:scale-95 transition-all duration-200 cursor-pointer"
          >
            <svg className="size-4 shrink-0" viewBox="0 0 20 20" fill="currentColor">
              <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
            </svg>
            <span>Tulis Testimoni Kamu</span>
          </button>
        </div>
      </div>

      {/* Desktop: Dua baris marquee mulus (jarak 72px dari header, 40px antar kartu & antar baris, py-3 untuk lift/shadow) */}
      <div className="tstm-marquee-wrap tstm-edge-fade relative z-10 mt-[60px] hidden md:block w-full overflow-x-clip">
        {/* Baris 1 (item 1-3, bergerak ke kiri) */}
        <div className="tstm-row w-full py-3">
          <div className="tstm-track tstm-track-left flex w-max items-stretch">
            <div className="flex shrink-0 items-stretch gap-10 pr-10">
              {rowOneItems.map((item) => (
                <TestimonialCard
                  key={`r1-a-${item.id}`}
                  item={item}
                  onSelect={setActiveQuote}
                  className="w-[440px] shrink-0"
                />
              ))}
              {rowOneItems.map((item) => (
                <TestimonialCard
                  key={`r1-b-${item.id}`}
                  item={item}
                  isDuplicate
                  onSelect={setActiveQuote}
                  className="w-[440px] shrink-0"
                />
              ))}
            </div>
            <div className="flex shrink-0 items-stretch gap-10 pr-10" aria-hidden="true">
              {rowOneItems.map((item) => (
                <TestimonialCard
                  key={`r1-c-${item.id}`}
                  item={item}
                  isDuplicate
                  onSelect={setActiveQuote}
                  className="w-[440px] shrink-0"
                />
              ))}
              {rowOneItems.map((item) => (
                <TestimonialCard
                  key={`r1-d-${item.id}`}
                  item={item}
                  isDuplicate
                  onSelect={setActiveQuote}
                  className="w-[440px] shrink-0"
                />
              ))}
            </div>
          </div>
        </div>

        {/* Baris 2 (item 4-6, bergerak ke kanan) — 12px + 16px + 12px = 40px jarak visual antar kartu */}
        <div className="tstm-row mt-4 w-full py-3">
          <div className="tstm-track tstm-track-right flex w-max items-stretch">
            <div className="flex shrink-0 items-stretch gap-10 pr-10">
              {rowTwoItems.map((item) => (
                <TestimonialCard
                  key={`r2-a-${item.id}`}
                  item={item}
                  onSelect={setActiveQuote}
                  className="w-[440px] shrink-0"
                />
              ))}
              {rowTwoItems.map((item) => (
                <TestimonialCard
                  key={`r2-b-${item.id}`}
                  item={item}
                  isDuplicate
                  onSelect={setActiveQuote}
                  className="w-[440px] shrink-0"
                />
              ))}
            </div>
            <div className="flex shrink-0 items-stretch gap-10 pr-10" aria-hidden="true">
              {rowTwoItems.map((item) => (
                <TestimonialCard
                  key={`r2-c-${item.id}`}
                  item={item}
                  isDuplicate
                  onSelect={setActiveQuote}
                  className="w-[440px] shrink-0"
                />
              ))}
              {rowTwoItems.map((item) => (
                <TestimonialCard
                  key={`r2-d-${item.id}`}
                  item={item}
                  isDuplicate
                  onSelect={setActiveQuote}
                  className="w-[440px] shrink-0"
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Mobile (<768px): 1 baris swipe native, kartu 300px, gap 20px, tanpa gerak otomatis.
          Pada prefers-reduced-motion: diubah menjadi grid statis 3x2 lewat CSS. */}
      <div className="tstm-static-wrap relative z-10 mt-[60px] md:hidden w-full">
        <div className="tstm-static-list flex items-stretch gap-5 overflow-x-auto snap-x snap-mandatory no-scrollbar px-4 py-3">
          {visibleTestimonials.map((item) => (
            <TestimonialCard
              key={`static-${item.id}`}
              item={item}
              onSelect={setActiveQuote}
              className="tstm-static-card w-[min(300px,calc(100vw-48px))] shrink-0 snap-center"
            />
          ))}
        </div>
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Tombol Show More: 64px jarak visual dari baris kartu (52px margin + 12px py-3 baris) */}
        <div className="mt-[52px] flex flex-col items-center justify-center gap-2">
          <Link
            href="/testimoni"
            target="_blank"
            rel="noopener noreferrer"
            className="night-btn-glow night-btn-cyan group inline-flex min-h-[44px] sm:min-h-0 items-center gap-2.5 rounded-full border border-slate-300 dark:border-[#38E1FF]/32 bg-white dark:bg-[rgba(16,28,51,0.65)] dark:backdrop-blur-md px-7 py-2.5 text-xs sm:text-sm font-bold text-[#0B1E36] dark:text-[#F2F6FF] shadow-xs hover:border-[#0099FF] dark:hover:border-[#38E1FF] hover:bg-slate-50 dark:hover:bg-[rgba(16,28,51,0.88)] hover:text-[#0099FF] dark:hover:text-[#38E1FF] hover:shadow-md hover:scale-105 active:scale-95 transition-all duration-200"
            aria-label="Buka semua testimoni pelanggan di tab baru"
          >
            <span>Lihat Semua Testimoni ({allTestimonials.length} Ulasan)</span>
            <svg
              className="size-4 text-[#0099FF] dark:text-[#00C9F2] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M5.22 14.78a.75.75 0 001.06 0l7.22-7.22v5.69a.75.75 0 001.5 0v-7.5a.75.75 0 00-.75-.75h-7.5a.75.75 0 000 1.5h5.69l-7.22 7.22a.75.75 0 000 1.06z"
                clipRule="evenodd"
              />
            </svg>
          </Link>
          <span className="text-[11px] text-[#94A3B8] dark:text-slate-400 font-medium flex items-center gap-1">
            <svg className="size-3" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M4.25 2A2.25 2.25 0 002 4.25v11.5A2.25 2.25 0 004.25 18h11.5A2.25 2.25 0 0018 15.75V4.25A2.25 2.25 0 0015.75 2H4.25zm4.03 6.28a.75.75 0 00-1.06-1.06L4.97 9.47a.75.75 0 000 1.06l2.25 2.25a.75.75 0 001.06-1.06L6.56 10l1.72-1.72zm3.44-1.06a.75.75 0 111.06-1.06l2.25 2.25a.75.75 0 010 1.06l-2.25 2.25a.75.75 0 11-1.06-1.06L13.44 10l-1.72-1.72z" clipRule="evenodd" />
            </svg>
            Membuka halaman lengkap di tab baru
          </span>
        </div>
      </div>

      {/* Modal Popup: Kutipan Testimoni Lengkap */}
      {activeQuote && activeQuoteAccent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
          onClick={() => setActiveQuote(null)}
        >
          <div
            style={{ borderTopColor: activeQuoteAccent.hex }}
            className="relative w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-3xl border border-t-4 border-slate-200 dark:border-[#38E1FF]/28 bg-white dark:bg-[#0A162B]/95 dark:backdrop-blur-xl p-6 sm:p-7 shadow-2xl dark:shadow-[0_24px_60px_-14px_rgba(0,0,0,0.85),0_0_32px_-12px_rgba(56,225,255,0.28)]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="tstm-popup-title"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setActiveQuote(null)}
              className="absolute top-3.5 right-3.5 flex size-10 md:size-8 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer"
              aria-label="Tutup popup testimoni"
            >
              <svg className="size-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </button>

            <div className="flex items-center gap-2.5 pr-8">
              <div className="flex items-center gap-0.5 text-amber-400" aria-label={`${activeQuote.rating || 5} dari 5 bintang`}>
                {[...Array(activeQuote.rating || 5)].map((_, i) => (
                  <svg key={i} className="size-4 fill-current" viewBox="0 0 20 20" aria-hidden="true">
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                ))}
              </div>
              <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${activeQuoteAccent.tagClass}`}>
                {activeQuote.isUserAdded ? "Ulasan Baru" : activeQuote.category}
              </span>
            </div>

            <p className="mt-4 text-[15px] sm:text-base not-italic text-[#334155] dark:text-slate-200 leading-relaxed">
              &ldquo;{activeQuote.content}&rdquo;
            </p>

            <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-700/60 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  style={{ backgroundColor: activeQuoteAccent.hex }}
                  className="flex size-10 shrink-0 items-center justify-center rounded-2xl font-bold text-sm text-white shadow-xs"
                >
                  {activeQuote.avatarText}
                </div>
                <div className="min-w-0">
                  <h3 id="tstm-popup-title" className="text-sm font-bold text-[#0B1E36] dark:text-white truncate">
                    {activeQuote.name}
                  </h3>
                  <p className="text-xs text-[#64748B] dark:text-slate-300 truncate">{activeQuote.role}</p>
                  <p className="text-[11px] font-semibold text-[#0070BA] dark:text-[#00C9F2] truncate">{activeQuote.org}</p>
                </div>
              </div>
              <span className="shrink-0 text-[11px] text-[#94A3B8] dark:text-slate-400">{activeQuote.date}</span>
            </div>
          </div>
        </div>
      )}

      {/* Modal Popup: Form Tulis Testimoni */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200"
          onClick={() => setIsModalOpen(false)}
        >
          <div
            className="relative w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-3xl bg-white dark:bg-[#0A162B]/95 dark:backdrop-blur-xl p-6 sm:p-8 shadow-2xl border border-slate-200 dark:border-[#38E1FF]/28 dark:shadow-[0_24px_60px_-14px_rgba(0,0,0,0.85),0_0_32px_-12px_rgba(56,225,255,0.28)]"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Tombol Tutup */}
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="absolute top-3.5 right-3.5 flex size-10 md:size-8 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer"
              aria-label="Tutup form"
            >
              <svg className="size-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </button>

            {submitted ? (
              <div className="py-8 text-center">
                <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 mb-4">
                  <svg className="size-7" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" clipRule="evenodd" />
                  </svg>
                </div>
                <h3 className="text-xl font-bold text-[#0B1E36] dark:text-white">Terima Kasih Banyak! 🎉</h3>
                <p className="mt-2 text-sm text-[#64748B] dark:text-slate-300">
                  Testimonimu telah berhasil ditambahkan dan langsung tampil di halaman ini.
                </p>
              </div>
            ) : (
              <div>
                <div className="mb-6">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-50 dark:bg-purple-950/60 border border-purple-200 dark:border-purple-800/60 px-3 py-1 text-[11px] font-bold text-purple-700 dark:text-purple-300 mb-2">
                    💬 Bagikan Ceritamu
                  </span>
                  <h3 className="text-xl sm:text-2xl font-bold text-[#0B1E36] dark:text-white">
                    Tulis Testimoni Kamu
                  </h3>
                  <p className="mt-1 text-xs text-[#64748B] dark:text-slate-300">
                    Ceritakan pengalamanmu saat membuat atau mengelola website dengan OrgSpace.
                  </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                  {/* Rating Selector */}
                  <div>
                    <label className="block text-xs font-bold text-[#0B1E36] dark:text-white mb-1.5">
                      Rating Kepuasan
                    </label>
                    <div className="flex items-center gap-1.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onMouseEnter={() => setHoverRating(star)}
                          onMouseLeave={() => setHoverRating(null)}
                          onClick={() => setRating(star)}
                          className="p-2 sm:p-1 focus:outline-none transition-transform hover:scale-125 cursor-pointer"
                        >
                          <svg
                            className={`size-6 ${
                              (hoverRating !== null ? star <= hoverRating : star <= rating)
                                ? "text-amber-400 fill-current"
                                : "text-slate-300 dark:text-slate-600"
                            }`}
                            viewBox="0 0 20 20"
                            fill="currentColor"
                          >
                            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                          </svg>
                        </button>
                      ))}
                      <span className="ml-2 text-xs font-bold text-[#64748B] dark:text-slate-300">
                        {rating} dari 5 Bintang
                      </span>
                    </div>
                  </div>

                  {/* Form Row: Nama & Organisasi */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label htmlFor="user-name" className="block text-xs font-bold text-[#0B1E36] dark:text-white mb-1">
                        Nama Lengkap <span className="text-rose-500">*</span>
                      </label>
                      <input
                        id="user-name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Contoh: Rian Pratama"
                        className="w-full min-h-[44px] md:min-h-0 rounded-xl border border-slate-200 dark:border-[#38E1FF]/25 bg-[#F8FAFC] dark:bg-[#050F1D] px-3.5 py-2 text-sm md:text-xs text-[#0B1E36] dark:text-[#F2F6FF] placeholder:text-slate-400 dark:placeholder:text-[#7E93B8] focus:bg-white dark:focus:bg-[#08162B] focus:border-[#0099FF] dark:focus:border-[#38E1FF] focus:outline-none focus:ring-2 focus:ring-blue-100 dark:focus:ring-[#38E1FF]/25 transition-all"
                      />
                    </div>
                    <div>
                      <label htmlFor="user-org" className="block text-xs font-bold text-[#0B1E36] dark:text-white mb-1">
                        Nama Organisasi <span className="text-rose-500">*</span>
                      </label>
                      <input
                        id="user-org"
                        type="text"
                        required
                        value={org}
                        onChange={(e) => setOrg(e.target.value)}
                        placeholder="Contoh: BEM FT / OSIS SMA 1"
                        className="w-full min-h-[44px] md:min-h-0 rounded-xl border border-slate-200 dark:border-[#38E1FF]/25 bg-[#F8FAFC] dark:bg-[#050F1D] px-3.5 py-2 text-sm md:text-xs text-[#0B1E36] dark:text-[#F2F6FF] placeholder:text-slate-400 dark:placeholder:text-[#7E93B8] focus:bg-white dark:focus:bg-[#08162B] focus:border-[#0099FF] dark:focus:border-[#38E1FF] focus:outline-none focus:ring-2 focus:ring-blue-100 dark:focus:ring-[#38E1FF]/25 transition-all"
                      />
                    </div>
                  </div>

                  {/* Peran/Jabatan */}
                  <div>
                    <label htmlFor="user-role" className="block text-xs font-bold text-[#0B1E36] dark:text-white mb-1">
                      Jabatan / Peran di Organisasi (Opsional)
                    </label>
                    <input
                      id="user-role"
                      type="text"
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      placeholder="Contoh: Ketua / Divisi Humas / Anggota"
                      className="w-full min-h-[44px] md:min-h-0 rounded-xl border border-slate-200 dark:border-[#38E1FF]/25 bg-[#F8FAFC] dark:bg-[#050F1D] px-3.5 py-2 text-sm md:text-xs text-[#0B1E36] dark:text-[#F2F6FF] placeholder:text-slate-400 dark:placeholder:text-[#7E93B8] focus:bg-white dark:focus:bg-[#08162B] focus:border-[#0099FF] dark:focus:border-[#38E1FF] focus:outline-none focus:ring-2 focus:ring-blue-100 dark:focus:ring-[#38E1FF]/25 transition-all"
                    />
                  </div>

                  {/* Isi Testimoni */}
                  <div>
                    <label htmlFor="user-content" className="block text-xs font-bold text-[#0B1E36] dark:text-white mb-1">
                      Testimoni / Ulasan Kamu <span className="text-rose-500">*</span>
                    </label>
                    <textarea
                      id="user-content"
                      required
                      rows={3}
                      value={content}
                      onChange={(e) => setContent(e.target.value)}
                      placeholder="Ceritakan bagaimana OrgSpace membantu pembuatan atau pengelolaan website organisasimu..."
                      className="w-full rounded-xl border border-slate-200 dark:border-[#38E1FF]/25 bg-[#F8FAFC] dark:bg-[#050F1D] p-3 text-sm md:text-xs text-[#0B1E36] dark:text-[#F2F6FF] placeholder:text-slate-400 dark:placeholder:text-[#7E93B8] focus:bg-white dark:focus:bg-[#08162B] focus:border-[#0099FF] dark:focus:border-[#38E1FF] focus:outline-none focus:ring-2 focus:ring-blue-100 dark:focus:ring-[#38E1FF]/25 transition-all resize-none"
                    />
                  </div>

                  {/* Action Buttons */}
                  <div className="mt-5 pt-3 flex items-center justify-end gap-2.5">
                    <button
                      type="button"
                      onClick={() => setIsModalOpen(false)}
                      className="min-h-[44px] md:min-h-0 rounded-xl px-4 py-2.5 text-xs font-semibold text-[#64748B] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      className="inline-flex min-h-[44px] md:min-h-0 items-center gap-1.5 rounded-xl bg-[#0099FF] px-5 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-[#0084FF] hover:shadow-md transition-all cursor-pointer"
                    >
                      <span>Kirim Testimoni</span>
                      <svg className="size-3.5" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z" clipRule="evenodd" />
                      </svg>
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
