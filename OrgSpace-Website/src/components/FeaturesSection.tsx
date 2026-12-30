"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

interface FeatureItem {
  id: string;
  badge: string;
  title: string;
  desc: string;
  side: "left" | "right";
  flyFrom: string;
  cardClass: string;
  iconBoxClass: string;
  badgeClass: string;
  titleClass: string;
  descClass: string;
  lineColor: string;
  icon: ReactNode;
}

const FEATURES: FeatureItem[] = [
  // KIRI (3 kartu) — Card 1 dark navy dengan teks putih
  {
    id: "modules",
    badge: "Modul Lengkap",
    title: "Modul Spesifik Dunia Organisasi",
    desc: "Struktur, proker, karya, dan rekrutmen siap pakai.",
    side: "left",
    flyFrom: "translate3d(180px, 75px, 0) scale(0.76)",
    cardClass:
      "bg-gradient-to-br from-[#0B1B3A] via-[#0E244D] to-[#132E62] border-[#3B8EFF]/40 text-white hover:border-[#8CC2FF]/70 hover:shadow-[0_14px_30px_-12px_rgba(22,119,255,0.48)]",
    iconBoxClass: "bg-white/12 border-white/20 text-[#8CC2FF]",
    badgeClass: "bg-white/12 border-white/20 text-[#DCEBFF]",
    titleClass: "text-white",
    descClass: "text-[#CBD9EE]",
    lineColor: "#1677FF",
    icon: (
      <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="12 2 2 7 12 12 22 7 12 2" />
        <polyline points="2 17 12 22 22 17" />
        <polyline points="2 12 12 17 22 12" />
      </svg>
    ),
  },
  {
    id: "mobile-first",
    badge: "Mobile-First",
    title: "Kelola Praktis dari Smartphone",
    desc: "Update kegiatan langsung dari HP.",
    side: "left",
    flyFrom: "translate3d(195px, 12px, 0) scale(0.76)",
    cardClass:
      "bg-gradient-to-br from-[#F3F8FF]/95 to-[#E8F2FF]/90 dark:from-[#0C2548]/95 dark:to-[#0A1E3A]/90 border-[#1677FF]/28 dark:border-[#3B8EFF]/35 backdrop-blur-sm hover:border-[#1677FF]/60 hover:shadow-[0_14px_26px_-12px_rgba(22,119,255,0.34)]",
    iconBoxClass: "bg-white dark:bg-[#102E57] border-[#1677FF]/25 text-[#1677FF] dark:text-[#66AEFF]",
    badgeClass: "bg-white/85 dark:bg-[#102E57] border-[#1677FF]/20 text-[#0B5ED7] dark:text-[#8CC2FF]",
    titleClass: "text-[#0B1B3A] dark:text-[#F2F6FF]",
    descClass: "text-[#52607A] dark:text-[#A9B9D4]",
    lineColor: "#3B8EFF",
    icon: (
      <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="5" y="2" width="14" height="20" rx="3" />
        <line x1="12" y1="18" x2="12.01" y2="18" strokeWidth="3" />
        <line x1="9" y1="5" x2="15" y2="5" />
      </svg>
    ),
  },
  {
    id: "regeneration",
    badge: "Regenerasi Pengurus",
    title: "Estafet Kepengurusan Anti-Ribet",
    desc: "Undang admin baru, arsip tetap aman.",
    side: "left",
    flyFrom: "translate3d(180px, -65px, 0) scale(0.76)",
    cardClass:
      "bg-gradient-to-br from-[#F4F5FF]/95 to-[#E9ECFF]/90 dark:from-[#1B1D45]/95 dark:to-[#131533]/90 border-[#6366F1]/28 dark:border-[#818CF8]/35 backdrop-blur-sm hover:border-[#6366F1]/60 hover:shadow-[0_14px_26px_-12px_rgba(99,102,241,0.34)]",
    iconBoxClass: "bg-white dark:bg-[#23265A] border-[#6366F1]/25 text-[#4F46E5] dark:text-[#A5B4FC]",
    badgeClass: "bg-white/85 dark:bg-[#23265A] border-[#6366F1]/20 text-[#4338CA] dark:text-[#C7D2FE]",
    titleClass: "text-[#0B1B3A] dark:text-[#F2F6FF]",
    descClass: "text-[#52607A] dark:text-[#A9B9D4]",
    lineColor: "#6366F1",
    icon: (
      <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    ),
  },
  // KANAN (3 kartu)
  {
    id: "domain",
    badge: "Domain Fleksibel",
    title: "Subdomain Instan & Custom Domain",
    desc: "Alamat gratis atau pakai domain sendiri.",
    side: "right",
    flyFrom: "translate3d(-180px, 75px, 0) scale(0.76)",
    cardClass:
      "bg-gradient-to-br from-[#F0FBF6]/95 to-[#E1F7EC]/90 dark:from-[#0C3028]/95 dark:to-[#08221D]/90 border-[#10B981]/30 dark:border-[#34D399]/35 backdrop-blur-sm hover:border-[#10B981]/65 hover:shadow-[0_14px_26px_-12px_rgba(16,185,129,0.34)]",
    iconBoxClass: "bg-white dark:bg-[#113D32] border-[#10B981]/25 text-[#059669] dark:text-[#6EE7B7]",
    badgeClass: "bg-white/85 dark:bg-[#113D32] border-[#10B981]/20 text-[#047857] dark:text-[#A7F3D0]",
    titleClass: "text-[#0B1B3A] dark:text-[#F2F6FF]",
    descClass: "text-[#52607A] dark:text-[#A9B9D4]",
    lineColor: "#10B981",
    icon: (
      <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <line x1="2" y1="12" x2="22" y2="12" />
        <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
      </svg>
    ),
  },
  {
    id: "security",
    badge: "Aman & Cepat",
    title: "Keamanan Tingkat Tinggi & SSL Otomatis",
    desc: "HTTPS aktif otomatis.",
    side: "right",
    flyFrom: "translate3d(-195px, 12px, 0) scale(0.76)",
    cardClass:
      "bg-gradient-to-br from-[#FFF4F5]/95 to-[#FFE7E9]/90 dark:from-[#381219]/95 dark:to-[#260D12]/90 border-[#F43F5E]/28 dark:border-[#FB7185]/35 backdrop-blur-sm hover:border-[#F43F5E]/60 hover:shadow-[0_14px_26px_-12px_rgba(244,63,94,0.32)]",
    iconBoxClass: "bg-white dark:bg-[#491922] border-[#F43F5E]/25 text-[#E11D48] dark:text-[#FDA4AF]",
    badgeClass: "bg-white/85 dark:bg-[#491922] border-[#F43F5E]/20 text-[#BE123C] dark:text-[#FECDD3]",
    titleClass: "text-[#0B1B3A] dark:text-[#F2F6FF]",
    descClass: "text-[#52607A] dark:text-[#A9B9D4]",
    lineColor: "#F43F5E",
    icon: (
      <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        <polyline points="9 12 11 14 15 10" />
      </svg>
    ),
  },
  {
    id: "analytics",
    badge: "Data Transparan",
    title: "Statistik Pengunjung Real-Time",
    desc: "Pantau siapa saja yang berkunjung.",
    side: "right",
    flyFrom: "translate3d(-180px, -65px, 0) scale(0.76)",
    cardClass:
      "bg-gradient-to-br from-[#F8F3FF]/95 to-[#EDE3FF]/90 dark:from-[#291540]/95 dark:to-[#1C0E2E]/90 border-[#9333EA]/28 dark:border-[#C084FC]/35 backdrop-blur-sm hover:border-[#9333EA]/60 hover:shadow-[0_14px_26px_-12px_rgba(147,51,234,0.34)]",
    iconBoxClass: "bg-white dark:bg-[#361B54] border-[#9333EA]/25 text-[#7E22CE] dark:text-[#D8B4FE]",
    badgeClass: "bg-white/85 dark:bg-[#361B54] border-[#9333EA]/20 text-[#6B21A8] dark:text-[#E9D5FF]",
    titleClass: "text-[#0B1B3A] dark:text-[#F2F6FF]",
    descClass: "text-[#52607A] dark:text-[#A9B9D4]",
    lineColor: "#9333EA",
    icon: (
      <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="18" y1="20" x2="18" y2="10" />
        <line x1="12" y1="20" x2="12" y2="4" />
        <line x1="6" y1="20" x2="6" y2="14" />
      </svg>
    ),
  },
];

/** Visual mini interaktif di bagian bawah tiap kartu (main sekali saat muncul, replay saat hover) */
function MiniVisual({ id, active, playKey }: { id: string; active: boolean; playKey: number }) {
  if (!active) return <div className="h-7" aria-hidden="true" />;

  switch (id) {
    case "modules":
      // Org chart kecil tersusun dari atas ke bawah
      return (
        <div key={playKey} className="flex h-7 items-center gap-1.5" aria-hidden="true">
          <div className="flex flex-col items-center">
            <span className="sol-mini-pop h-2.5 w-6 rounded-full bg-[#8CC2FF]" style={{ animationDelay: "0ms" }} />
            <span className="h-1.5 w-[1.5px] bg-white/45" />
            <div className="flex items-center gap-1">
              <span className="sol-mini-pop h-2 w-4 rounded-full bg-white/85" style={{ animationDelay: "140ms" }} />
              <span className="sol-mini-pop h-2 w-4 rounded-full bg-white/85" style={{ animationDelay: "260ms" }} />
              <span className="sol-mini-pop h-2 w-4 rounded-full bg-[#FF914D]" style={{ animationDelay: "380ms" }} />
            </div>
          </div>
          <span className="ml-1 text-[9.5px] font-semibold text-[#8CC2FF]">Siap pakai</span>
        </div>
      );

    case "mobile-first":
      // HP mini dengan tanda centang unggah
      return (
        <div key={playKey} className="flex h-7 items-center gap-2" aria-hidden="true">
          <span className="relative flex h-6.5 w-4.5 items-center justify-center rounded-[5px] border-[1.5px] border-[#1677FF] bg-white dark:bg-[#0B1B3A]">
            <svg className="h-3 w-3 text-[#10B981]" viewBox="0 0 16 16" fill="none">
              <path
                className="sol-mini-draw"
                d="M3.5 8.5l2.8 2.8 6.2-6.6"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <span className="text-[10px] font-bold text-[#0B5ED7] dark:text-[#8CC2FF]">Terunggah</span>
        </div>
      );

    case "regeneration":
      // Avatar lama menyerahkan ke avatar baru
      return (
        <div key={playKey} className="flex h-7 items-center gap-1" aria-hidden="true">
          <span className="sol-mini-pass-a flex h-5.5 w-5.5 items-center justify-center rounded-full bg-[#6366F1]/20 text-[9px] font-extrabold text-[#4338CA] dark:text-[#C7D2FE]">
            A
          </span>
          <svg className="h-3 w-3 text-[#6366F1]" viewBox="0 0 16 16" fill="none">
            <path d="M3 8h10m0 0-3-3m3 3-3 3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="sol-mini-pass-b flex h-5.5 w-5.5 items-center justify-center rounded-full bg-[#4F46E5] text-[9px] font-extrabold text-white">
            B
          </span>
          <span className="ml-1 text-[10px] font-bold text-[#4338CA] dark:text-[#C7D2FE]">Arsip utuh</span>
        </div>
      );

    case "domain":
      // Address bar mengetik orgspace.app/organisasimu
      return (
        <div
          key={playKey}
          className="flex h-7 max-w-full items-center gap-1.5 rounded-full border border-[#10B981]/30 bg-white dark:bg-[#0B1B3A] px-2.5 overflow-hidden"
          aria-hidden="true"
        >
          <span className="h-2 w-2 shrink-0 rounded-full bg-[#10B981]" />
          <span className="sol-mini-type text-[9.5px] font-bold text-[#065F46] dark:text-[#6EE7B7] whitespace-nowrap">
            orgspace.app/organisasimu
          </span>
        </div>
      );

    case "security":
      // Perisai menggambar centang
      return (
        <div key={playKey} className="flex h-7 items-center gap-2" aria-hidden="true">
          <svg className="h-6 w-6 text-[#E11D48] dark:text-[#FDA4AF]" viewBox="0 0 24 24" fill="none">
            <path
              d="M12 3l7 3v5c0 4.8-3 8.6-7 10-4-1.4-7-5.2-7-10V6l7-3z"
              fill="currentColor"
              fillOpacity="0.14"
              stroke="currentColor"
              strokeWidth="1.8"
            />
            <path
              className="sol-mini-draw"
              d="M8.5 12.2l2.3 2.3 4.8-5"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span className="text-[10px] font-bold text-[#BE123C] dark:text-[#FDA4AF]">HTTPS</span>
        </div>
      );

    case "analytics":
      // Batang grafik naik tanpa angka
      return (
        <div key={playKey} className="flex h-7 items-end gap-1.5 pb-0.5" aria-hidden="true">
          {[38, 62, 50, 82, 98].map((h, i) => (
            <span
              key={i}
              style={{ height: `${Math.round((h / 100) * 22)}px`, animationDelay: `${i * 70}ms` }}
              className="sol-mini-bar w-2 rounded-t-[3px] bg-gradient-to-t from-[#7E22CE] to-[#C084FC]"
            />
          ))}
        </div>
      );

    default:
      return null;
  }
}

export function FeaturesSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const [revealed, setRevealed] = useState(false);
  const [settled, setSettled] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [replayKeys, setReplayKeys] = useState<Record<string, number>>({});

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      setReducedMotion(mq.matches);
      if (mq.matches) {
        setRevealed(true);
        setSettled(true);
      }
    };
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || reducedMotion || revealed) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && entry.intersectionRatio >= 0.35) {
          setRevealed(true);
          observer.disconnect();
        }
      },
      { threshold: [0.35] }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [reducedMotion, revealed]);

  useEffect(() => {
    if (!revealed || reducedMotion || settled) return;
    const timer = window.setTimeout(() => setSettled(true), 1600);
    return () => window.clearTimeout(timer);
  }, [revealed, reducedMotion, settled]);

  const handleCardHover = (id: string) => {
    if (reducedMotion || !revealed) return;
    setReplayKeys((prev) => ({ ...prev, [id]: (prev[id] ?? 0) + 1 }));
  };

  const gridPosClasses = [
    "lg:col-start-1 lg:row-start-1",
    "lg:col-start-1 lg:row-start-2",
    "lg:col-start-1 lg:row-start-3",
    "lg:col-start-3 lg:row-start-1",
    "lg:col-start-3 lg:row-start-2",
    "lg:col-start-3 lg:row-start-3",
  ];

  const renderCard = (feature: FeatureItem, idx: number) => (
    <div
      key={feature.id}
      onMouseEnter={() => handleCardHover(feature.id)}
      style={{
        transform: revealed ? "translate3d(0, 0, 0) scale(1)" : feature.flyFrom,
        opacity: revealed ? 1 : 0,
        transitionDelay: revealed && !reducedMotion && !settled ? `${idx * 150}ms` : "0ms",
      }}
      className={`group relative z-10 flex h-auto lg:h-[150px] flex-col justify-between rounded-[18px] border p-4 shadow-xs transition-[transform,opacity,border-color,box-shadow] duration-[580ms] ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 ${gridPosClasses[idx]} ${feature.cardClass}`}
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${feature.iconBoxClass}`}
            >
              {feature.icon}
            </div>
            <h3 className={`text-[13.5px] sm:text-[14.5px] font-extrabold leading-tight ${feature.titleClass}`}>
              {feature.title}
            </h3>
          </div>
          <span
            className={`shrink-0 rounded-full border px-2 py-0.5 text-[9.5px] font-bold whitespace-nowrap ${feature.badgeClass}`}
          >
            {feature.badge}
          </span>
        </div>

        <p className={`mt-2 text-[12px] sm:text-[12.5px] leading-snug ${feature.descClass}`}>
          {feature.desc}
        </p>
      </div>

      <div className="mt-2">
        <MiniVisual
          id={feature.id}
          active={revealed}
          playKey={replayKeys[feature.id] ?? 0}
        />
      </div>
    </div>
  );

  // Koordinat garis putus-putus SVG (1280×490) dari laptop karakter (640, 295) ke tiap tepi kartu
  const connectorPaths = [
    { id: "modules", d: "M640 295 C525 275 470 110 398 78", color: "#1677FF", delay: 0 },
    { id: "mobile-first", d: "M640 295 C515 285 465 245 398 245", color: "#3B8EFF", delay: 150 },
    { id: "regeneration", d: "M640 295 C525 320 470 400 398 412", color: "#6366F1", delay: 300 },
    { id: "domain", d: "M640 295 C755 275 810 110 882 78", color: "#10B981", delay: 450 },
    { id: "security", d: "M640 295 C765 285 815 245 882 245", color: "#F43F5E", delay: 600 },
    { id: "analytics", d: "M640 295 C755 320 810 400 882 412", color: "#9333EA", delay: 750 },
  ];

  return (
    <section
      ref={sectionRef}
      id="fitur"
      className="relative w-full overflow-x-clip bg-white dark:bg-[#07152B] text-[#0B1B3A] dark:text-white py-12 lg:py-8 lg:min-h-[calc(100svh-80px)] lg:flex lg:flex-col lg:justify-center scroll-mt-20 transition-colors duration-300"
    >
      {/* Cahaya biru lembut halus di belakang area tengah */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-[56%] -translate-x-1/2 -translate-y-1/2 h-[420px] w-[520px] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(22,119,255,0.14)_0%,rgba(140,194,255,0.10)_42%,transparent_72%)] dark:bg-[radial-gradient(ellipse_at_center,rgba(22,119,255,0.22)_0%,transparent_70%)] blur-2xl"
      />

      <div className="relative z-10 mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
        {/* Header terpusat */}
        <header
          className={`text-center max-w-[760px] mx-auto transition-[transform,opacity] duration-[600ms] ease-out ${
            revealed ? "opacity-100 translate-y-0" : "opacity-0 translate-y-5"
          }`}
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-[#1677FF]/22 bg-[#EEF5FF] dark:bg-[#0E2447] dark:border-[#8CC2FF]/25 px-3.5 py-1 text-[11px] font-bold text-[#1677FF] dark:text-[#8CC2FF]">
            <span className="size-1.5 rounded-full bg-[#1677FF] dark:bg-[#8CC2FF]" />
            Fitur &amp; Keunggulan OrgSpace
          </div>

          <h2 className="mt-3 font-sans text-[28px] sm:text-[36px] lg:text-[42px] font-black tracking-tight text-[#0B1B3A] dark:text-white leading-[1.12]">
            Tenang,{" "}
            <span className="text-[#1677FF] dark:text-[#66AEFF]">OrgSpace</span>{" "}
            yang Bereskan.
          </h2>

          <p className="mt-2.5 text-sm sm:text-base lg:text-[17px] text-[#52607A] dark:text-[#A9B9D4] leading-relaxed">
            Semua yang tadi bikin pusing, sekarang tinggal pakai.
          </p>
        </header>

        {/* Layout 3 kolom desktop (cards - character - cards) | Mobile: character atas, 2 kolom (1 < 480px) */}
        <div className="relative mt-7 lg:mt-8">
          {/* Garis putus-putus tipis dari laptop karakter ke setiap kartu (desktop saja) */}
          <svg
            viewBox="0 0 1280 490"
            fill="none"
            aria-hidden="true"
            className="pointer-events-none hidden lg:block absolute inset-0 h-full w-full z-0"
            preserveAspectRatio="none"
          >
            {connectorPaths.map((line) => (
              <path
                key={`ln-${line.id}`}
                d={line.d}
                stroke={line.color}
                strokeOpacity="0.42"
                strokeWidth="1.6"
                strokeDasharray="6 6"
                style={
                  revealed && !reducedMotion
                    ? { animationDelay: `${line.delay}ms` }
                    : undefined
                }
                className={
                  revealed
                    ? reducedMotion
                      ? "opacity-100"
                      : "sol-line-draw"
                    : "opacity-0"
                }
              />
            ))}
          </svg>

          <div className="relative z-10 grid grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_420px_minmax(0,1fr)] lg:grid-rows-3 gap-3.5 lg:gap-x-6 lg:gap-y-4 items-center">
            {/* Karakter lega (tengah 3 baris di desktop, atas penuh di mobile/tablet) */}
            <div className="col-span-full lg:col-span-1 lg:col-start-2 lg:row-start-1 lg:row-span-3 lg:self-center flex justify-center mb-2 lg:mb-0">
              <div
                style={{
                  transform: revealed ? "scale(1)" : "scale(0.95)",
                  opacity: revealed ? 1 : 0,
                }}
                className={`relative w-full max-w-[300px] sm:max-w-[360px] lg:max-w-[420px] transition-[transform,opacity] duration-[680ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  settled && !reducedMotion ? "sol-char-float" : ""
                }`}
              >
                <div className="relative rounded-[28px] dark:bg-white dark:p-3 dark:shadow-[0_20px_50px_-16px_rgba(0,0,0,0.55)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/problem/happy.webp"
                    alt="Pengurus organisasi tersenyum lega bersama laptop dan kopi"
                    width={797}
                    height={628}
                    className="h-auto w-full object-contain mix-blend-multiply select-none"
                  />
                </div>
              </div>
            </div>

            {FEATURES.map((feature, idx) => renderCard(feature, idx))}
          </div>
        </div>
      </div>
    </section>
  );
}
