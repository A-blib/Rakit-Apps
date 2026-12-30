"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

interface PainPointItem {
  title: string;
  desc: string;
  cardSurface: string;
  iconColor: string;
  accentHex: string;
  hoverShadow: string;
  icon: ReactNode;
}

/**
 * Daftar 6 kendala nyata pengurus organisasi (judul, deskripsi, dan ikon asli dipertahankan).
 * Setiap kartu memiliki gradien lembut, border berwarna, lingkaran ikon putih (dark: kaca neon gelap), dan bayangan hover berwarna.
 */
const PAIN_POINTS: PainPointItem[] = [
  {
    title: "Makan Waktu Berhari-hari",
    desc: "Habis waktu berharga hanya untuk setting server, database, dan layout dari nol.",
    cardSurface:
      "bg-gradient-to-br from-[#F0F7FF] to-[#E0EEFF] border-[#1677FF]/35 dark:from-[rgba(16,42,84,0.68)] dark:to-[rgba(12,24,48,0.68)] dark:border-[#38E1FF]/32 dark:backdrop-blur-md",
    iconColor: "text-[#1677FF] dark:text-[#38E1FF]",
    accentHex: "#38E1FF",
    hoverShadow: "hover:shadow-[0_14px_26px_-10px_rgba(22,119,255,0.42)] dark:hover:shadow-[0_14px_30px_-10px_rgba(56,225,255,0.38)]",
    icon: (
      <svg className="h-4.5 w-4.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="9" />
        <polyline points="12 7 12 12 15 14" />
      </svg>
    ),
  },
  {
    title: "Butuh Skill Koding Rumit",
    desc: "Harus paham HTML, CSS, JavaScript, hingga urusan konfigurasi hosting.",
    cardSurface:
      "bg-gradient-to-br from-[#F2F3FF] to-[#E4E7FF] border-[#6366F1]/35 dark:from-[rgba(34,30,82,0.68)] dark:to-[rgba(16,24,48,0.68)] dark:border-[#7C6CFF]/35 dark:backdrop-blur-md",
    iconColor: "text-[#4F46E5] dark:text-[#A5B4FC]",
    accentHex: "#7C6CFF",
    hoverShadow: "hover:shadow-[0_14px_26px_-10px_rgba(99,102,241,0.42)] dark:hover:shadow-[0_14px_30px_-10px_rgba(124,108,255,0.42)]",
    icon: (
      <svg className="h-4.5 w-4.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="4" width="18" height="16" rx="2" strokeWidth="2" />
        <polyline points="8 10 6 12 8 14" />
        <polyline points="16 10 18 12 16 14" />
        <line x1="13" y1="9" x2="11" y2="15" />
      </svg>
    ),
  },
  {
    title: "Biaya Server Mahal",
    desc: "Beban sewa hosting tahunan, domain, dan biaya jasa pembuatan yang menguras kas.",
    cardSurface:
      "bg-gradient-to-br from-[#FFFBEB] to-[#FEF0B8] border-[#EAB308]/40 dark:from-[rgba(54,44,14,0.68)] dark:to-[rgba(16,26,44,0.68)] dark:border-[#FACC15]/35 dark:backdrop-blur-md",
    iconColor: "text-[#CA8A04] dark:text-[#FDE047]",
    accentHex: "#FACC15",
    hoverShadow: "hover:shadow-[0_14px_26px_-10px_rgba(234,179,8,0.44)] dark:hover:shadow-[0_14px_30px_-10px_rgba(250,204,21,0.34)]",
    icon: (
      <svg className="h-4.5 w-4.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="6" width="20" height="12" rx="2" />
        <circle cx="12" cy="12" r="3" />
        <path d="M6 12h.01M18 12h.01" />
      </svg>
    ),
  },
  {
    title: "Sulit Dikustomisasi",
    desc: "Format template kaku yang susah disesuaikan dengan struktur dan proker organisasi.",
    cardSurface:
      "bg-gradient-to-br from-[#FFF5EC] to-[#FFE4CE] border-[#FF6A00]/38 dark:from-[rgba(58,30,14,0.68)] dark:to-[rgba(18,26,44,0.68)] dark:border-[#FF914D]/35 dark:backdrop-blur-md",
    iconColor: "text-[#EA580C] dark:text-[#FF9E54]",
    accentHex: "#FF914D",
    hoverShadow: "hover:shadow-[0_14px_26px_-10px_rgba(255,106,0,0.40)] dark:hover:shadow-[0_14px_30px_-10px_rgba(255,145,77,0.36)]",
    icon: (
      <svg className="h-4.5 w-4.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10c.83 0 1.5-.67 1.5-1.5 0-.39-.15-.74-.39-1.01-.23-.26-.38-.61-.38-.99 0-.83.67-1.5 1.5-1.5H16c3.31 0 6-2.69 6-6 0-4.97-4.48-9-10-9z" />
        <circle cx="7.5" cy="11.5" r="1.5" fill="currentColor" />
        <circle cx="10.5" cy="7.5" r="1.5" fill="currentColor" />
        <circle cx="14.5" cy="7.5" r="1.5" fill="currentColor" />
      </svg>
    ),
  },
  {
    title: "Risiko Keamanan & SSL",
    desc: "Website rawan terkena serangan spam, inject iklan, atau sertifikat SSL yang mati.",
    cardSurface:
      "bg-gradient-to-br from-[#FFF1F2] to-[#FFE0E2] border-[#E5232B]/32 dark:from-[rgba(58,18,28,0.68)] dark:to-[rgba(18,22,42,0.68)] dark:border-[#FB7185]/35 dark:backdrop-blur-md",
    iconColor: "text-[#E5232B] dark:text-[#FF858F]",
    accentHex: "#FF5C6C",
    hoverShadow: "hover:shadow-[0_14px_26px_-10px_rgba(229,35,43,0.38)] dark:hover:shadow-[0_14px_30px_-10px_rgba(255,92,108,0.38)]",
    icon: (
      <svg className="h-4.5 w-4.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        <line x1="12" y1="8" x2="12" y2="12" />
        <line x1="12" y1="16" x2="12.01" y2="16" />
      </svg>
    ),
  },
  {
    title: "Tampilan Berantakan di HP",
    desc: "Tidak responsif dan sulit dibaca saat dibuka oleh anggota lewat smartphone.",
    cardSurface:
      "bg-gradient-to-br from-[#F7F2FF] to-[#EADFFF] border-[#9333EA]/35 dark:from-[rgba(44,22,72,0.68)] dark:to-[rgba(16,24,48,0.68)] dark:border-[#C084FC]/35 dark:backdrop-blur-md",
    iconColor: "text-[#7E22CE] dark:text-[#D8B4FE]",
    accentHex: "#C084FC",
    hoverShadow: "hover:shadow-[0_14px_26px_-10px_rgba(147,51,234,0.40)] dark:hover:shadow-[0_14px_30px_-10px_rgba(192,132,252,0.38)]",
    icon: (
      <svg className="h-4.5 w-4.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="4" y="2" width="16" height="20" rx="3" />
        <line x1="9" y1="5" x2="15" y2="5" />
        <circle cx="12" cy="18" r="1" />
      </svg>
    ),
  },
];

interface PainPointsListProps {
  /** Jika disediakan oleh ProblemSection, kontrol waktu kemunculan kartu dilakukan dari luar */
  revealed?: boolean;
  /** Jika true (prefers-reduced-motion / skip), tampilkan langsung tanpa animasi bounce */
  instant?: boolean;
}

export function PainPointsList({ revealed, instant = false }: PainPointsListProps = {}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [observedVisible, setObservedVisible] = useState(false);
  const isVisible = revealed ?? observedVisible;

  useEffect(() => {
    if (revealed !== undefined) return;
    if (!("IntersectionObserver" in window)) {
      requestAnimationFrame(() => setObservedVisible(true));
      return;
    }

    const currentEl = containerRef.current;
    if (!currentEl) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setObservedVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );

    observer.observe(currentEl);
    return () => observer.disconnect();
  }, [revealed]);

  return (
    <div
      ref={containerRef}
      className="grid w-full grid-cols-1 min-[390px]:grid-cols-2 gap-2.5 sm:gap-3.5 text-left"
    >
      {PAIN_POINTS.map((point, index) => (
        <div
          key={point.title}
          style={
            isVisible && !instant
              ? { animationDelay: `${index * 150}ms` }
              : undefined
          }
          className={`group relative flex h-full flex-col sm:flex-row items-start gap-2.5 sm:gap-3 rounded-[18px] border p-3 sm:p-3.5 transition-[transform,box-shadow] duration-200 hover:-translate-y-1 ${point.cardSurface} ${point.hoverShadow} ${
            isVisible
              ? instant
                ? "opacity-100"
                : "problem-card-bounce"
              : "opacity-0 pointer-events-none"
          }`}
        >
          {/* Lingkaran ikon (light: putih; dark: kaca neon gelap) */}
          <div
            className={`flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-full bg-white dark:bg-[#08162B] dark:ring-1 dark:ring-white/15 shadow-xs ${point.iconColor} group-hover:scale-105 transition-transform duration-200`}
          >
            {point.icon}
          </div>

          <div className="min-w-0">
            <h3 className="text-[14px] font-extrabold text-[#0B1B3A] dark:text-[#F2F6FF] leading-snug">
              {point.title}
            </h3>
            <p className="mt-1 text-[14px] sm:text-[13px] text-[#52607A] dark:text-[#A9B8D4] leading-snug">
              {point.desc}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
