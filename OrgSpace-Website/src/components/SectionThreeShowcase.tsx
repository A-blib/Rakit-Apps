"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { GalleryTemplate } from "@/lib/api/types";
import { templateThumbnailSrc } from "@/lib/format";

/**
 * 3 Keunggulan Utama di Bagian Bawah (teks asli dipertahankan persis).
 */
const BOTTOM_FEATURES = [
  {
    title: "Mudah Digunakan",
    desc: "Cukup dengan klik dan atur, website langsung bisa kamu miliki.",
    tag: "Praktis",
    tagClass: "bg-orange-500/12 text-orange-700 dark:text-orange-300 border-orange-500/25",
    iconWrapClass: "bg-orange-500/12 border-orange-500/25 text-orange-600 dark:text-orange-300",
    icon: (
      <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M15 15l5 5m-5-5l-3.5-3.5a2 2 0 0 0-2.8 0l-5 5a2 2 0 0 0 0 2.8l3.5 3.5" />
        <path d="M9 3v4" />
        <path d="M3 9h4" />
        <path d="M14 6l-2 2" />
        <circle cx="12" cy="12" r="3" fill="currentColor" fillOpacity="0.2" />
      </svg>
    ),
  },
  {
    title: "Bisa di Semua Perangkat",
    desc: "Kelola website kapan saja dan di mana saja, lewat HP atau laptop.",
    tag: "Responsif",
    tagClass: "bg-hero-blue/12 text-hero-blue border-hero-blue/25",
    iconWrapClass: "bg-hero-blue/12 border-hero-blue/25 text-hero-blue",
    icon: (
      <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="4" y="2" width="16" height="20" rx="3" />
        <circle cx="12" cy="18" r="1.2" fill="currentColor" />
        <line x1="9" y1="5" x2="15" y2="5" />
      </svg>
    ),
  },
  {
    title: "Aman & Terpercaya",
    desc: "Dilengkapi dengan sistem keamanan untuk melindungi website kamu.",
    tag: "Proteksi SSL",
    tagClass: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25",
    iconWrapClass: "bg-emerald-500/12 border-emerald-500/25 text-emerald-600 dark:text-emerald-300",
    icon: (
      <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        <polyline points="9 12 11 14 15 10" strokeWidth="2.3" />
      </svg>
    ),
  },
];

/**
 * 4 Mode Interaktif — masing-masing punya tampilan laptop, sudut perangkat,
 * warna indikator aktif, animasi transisi, dan segmen video HP yang BERBEDA.
 */
const HIGHLIGHT_SEGMENTS = [
  {
    id: "dashboard",
    label: "Dashboard",
    start: 8,
    end: 20,
    animClass: "anim-mode-dashboard",
    activeBtnClass: "bg-hero-blue text-white shadow-sm shadow-hero-blue/35",
    laptopTransform: "perspective(1100px) rotateY(4deg) translate3d(0, 0, 0)",
    phoneTransform: "perspective(1000px) rotateY(-10deg) translate3d(0, 0, 0)",
    laptopNote: "Panel pengelolaan My Organisasi",
  },
  {
    id: "templates",
    label: "Template",
    start: 20,
    end: 26,
    animClass: "anim-mode-templates",
    activeBtnClass: "bg-hero-orange text-[#0B1B3A] shadow-sm shadow-hero-orange/40",
    laptopTransform: "perspective(1100px) rotateY(0deg) translate3d(0, -6px, 0) scale(1.02)",
    phoneTransform: "perspective(1000px) rotateY(8deg) translate3d(0, -4px, 0)",
    laptopNote: "Galeri template siap pakai",
  },
  {
    id: "preview",
    label: "Preview Desain",
    start: 90,
    end: 96,
    animClass: "anim-mode-preview",
    activeBtnClass: "bg-sky-600 text-white shadow-sm shadow-sky-600/35",
    laptopTransform: "perspective(1100px) rotateX(3deg) translate3d(0, -4px, 0)",
    phoneTransform: "perspective(1000px) rotateY(0deg) translate3d(0, -8px, 0) scale(1.02)",
    laptopNote: "Pratinjau responsif real-time",
  },
  {
    id: "live",
    label: "Website Live",
    start: 120,
    end: 140,
    animClass: "anim-mode-live",
    activeBtnClass: "bg-emerald-600 text-white shadow-sm shadow-emerald-600/35",
    laptopTransform: "perspective(1100px) rotateY(6deg) translate3d(0, -8px, 0) scale(1.02)",
    phoneTransform: "perspective(1000px) rotateY(-6deg) translate3d(0, 0, 0)",
    laptopNote: "Aktif di orgspace.app/sinergi",
  },
] as const;

/**
 * 4 template asli proyek untuk grid pada mode "Template" (tanpa mengarang nama baru).
 */
const TEMPLATE_TILES = [
  { name: "OSIS & MPK Smansa", tag: "OSIS & MPK", bar: "bg-hero-blue", pill: "bg-hero-blue/12 text-hero-blue", items: "Profil · Proker · Aspirasi" },
  { name: "BEM Universitas Sinergi", tag: "BEM & Kabinet", bar: "bg-hero-orange", pill: "bg-orange-500/12 text-orange-700", items: "Visi-Misi · Kabinet · Agenda" },
  { name: "Pramuka Tunas Rimba", tag: "Pramuka", bar: "bg-emerald-500", pill: "bg-emerald-500/12 text-emerald-700", items: "Struktur · Agenda · Galeri" },
  { name: "Sinergi Organisasi", tag: "Organisasi", bar: "bg-sky-500", pill: "bg-sky-500/12 text-sky-700", items: "Tentang · Program · Prestasi" },
];

interface SectionThreeShowcaseProps {
  templates?: GalleryTemplate[];
}

/**
 * Konten layar laptop yang BERBEDA untuk setiap tombol segmen.
 * Seluruh teks diambil dari komponen & template asli proyek.
 */
function LaptopScreenContent({
  mode,
  liveThumb,
}: {
  mode: (typeof HIGHLIGHT_SEGMENTS)[number]["id"];
  liveThumb: { template: GalleryTemplate; src: string } | null;
}) {
  if (mode === "dashboard") {
    return (
      <div className="flex h-full w-full bg-[#F4F7FC] text-[#0B1B3A] select-none">
        {/* Sidebar mini */}
        <aside className="flex w-[26%] flex-col justify-between border-r border-slate-200 bg-white p-2.5">
          <div className="space-y-2.5">
            <div className="flex items-center gap-1.5">
              <Image
                src="/images/orgspace-emblem.png"
                alt="OrgSpace"
                width={14}
                height={14}
                className="h-3.5 w-auto object-contain"
              />
              <span className="text-[8.5px] font-extrabold tracking-tight">OrgSpace</span>
            </div>
            <div className="space-y-1 text-[7px] font-semibold text-slate-500">
              {["Beranda", "Website", "Template", "Agenda", "Galeri", "Pengurus"].map((label, i) => (
                <div
                  key={label}
                  className={`rounded-md px-2 py-1 ${
                    i === 0 ? "bg-[#1677FF]/12 text-[#1677FF] font-bold" : ""
                  }`}
                >
                  {label}
                </div>
              ))}
            </div>
          </div>
          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-1.5 py-0.5 text-[6.5px] font-bold text-emerald-700">
            <span className="size-1.5 rounded-full bg-emerald-500" />
            Web Aktif
          </span>
        </aside>

        {/* Konten dashboard utama */}
        <div className="flex flex-1 flex-col gap-2.5 p-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[7px] text-slate-400 font-semibold">Ruang Kerja</p>
              <p className="text-[11px] font-extrabold leading-tight">My Organisasi</p>
            </div>
            <span className="rounded-lg bg-[#1677FF] px-2.5 py-1 text-[7px] font-bold text-white">
              + Kelola
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {[
              { label: "Status", value: "Aktif", color: "text-emerald-600" },
              { label: "Template", value: "Sinergi", color: "text-[#1677FF]" },
              { label: "Keamanan", value: "SSL", color: "text-slate-700" },
            ].map((stat, i) => (
              <div
                key={stat.label}
                className="anim-tile-in rounded-lg border border-slate-200/80 bg-white p-2"
                style={{ animationDelay: `${i * 70}ms` }}
              >
                <p className="text-[6.5px] text-slate-400 font-semibold">{stat.label}</p>
                <p className={`text-[10px] font-extrabold mt-0.5 ${stat.color}`}>{stat.value}</p>
              </div>
            ))}
          </div>

          <div className="flex-1 rounded-lg border border-slate-200/80 bg-white p-2.5 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[7.5px] font-extrabold">Struktur &amp; Konten</span>
              <span className="text-[6.5px] text-slate-400 font-mono">orgspace.app/sinergi</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 mt-1.5">
              {["Profil Organisasi", "Program Kerja", "Agenda Kegiatan", "Dokumentasi Galeri"].map((row, i) => (
                <div
                  key={row}
                  className="anim-tile-in flex items-center justify-between rounded-md bg-slate-50 px-2 py-1.5 text-[6.5px] font-semibold text-slate-600"
                  style={{ animationDelay: `${140 + i * 55}ms` }}
                >
                  <span className="truncate">{row}</span>
                  <span className="size-1.5 rounded-full bg-emerald-400 shrink-0 ml-1" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (mode === "templates") {
    return (
      <div className="flex h-full w-full flex-col bg-[#F7FAFF] text-[#0B1B3A] p-3 select-none">
        <div className="flex items-center justify-between mb-2">
          <div>
            <p className="text-[7px] font-bold uppercase tracking-wider text-[#FF6A00]">Koleksi Desain</p>
            <p className="text-[11px] font-extrabold leading-tight">Pilih Template Siap Pakai</p>
          </div>
          <span className="rounded-full bg-[#1677FF]/10 px-2 py-0.5 text-[7px] font-bold text-[#1677FF]">
            4 Desain
          </span>
        </div>

        <div className="grid flex-1 grid-cols-2 gap-2">
          {TEMPLATE_TILES.map((tpl, i) => (
            <div
              key={tpl.name}
              className="anim-tile-in flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-2 shadow-2xs"
              style={{ animationDelay: `${i * 75}ms` }}
            >
              <div className="flex items-center justify-between gap-1">
                <span className={`rounded px-1.5 py-0.5 text-[6.5px] font-bold ${tpl.pill}`}>
                  {tpl.tag}
                </span>
                <span className={`h-1.5 w-6 rounded-full ${tpl.bar}`} />
              </div>
              <div className="my-1">
                <p className="text-[8.5px] font-extrabold text-[#0B1B3A] truncate">{tpl.name}</p>
                <p className="text-[6.5px] text-slate-400 truncate mt-0.5">{tpl.items}</p>
              </div>
              <div className="flex items-center justify-between border-t border-slate-100 pt-1">
                <span className="text-[6px] font-semibold text-slate-400">Responsif</span>
                <span className="text-[6.5px] font-bold text-[#1677FF]">Gunakan →</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (mode === "preview") {
    return (
      <div className="flex h-full w-full flex-col bg-[#F1F5F9] text-[#0B1B3A] select-none">
        {/* Toolbar editor */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-white px-3 py-1.5">
          <div className="flex items-center gap-1.5">
            <span className="rounded bg-sky-100 px-1.5 py-0.5 text-[6.5px] font-bold text-sky-700">
              Preview Desain
            </span>
            <span className="text-[7px] font-semibold text-slate-500">Sinergi</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[6.5px] font-semibold text-slate-600">
              Desktop · Mobile
            </span>
            <span className="rounded bg-[#FF6A00] px-2 py-0.5 text-[6.5px] font-extrabold text-[#0B1B3A]">
              Terbitkan
            </span>
          </div>
        </div>

        {/* Split Editor + Live Canvas */}
        <div className="grid flex-1 grid-cols-[0.32fr_0.68fr] gap-2 p-2.5">
          <div className="anim-tile-in rounded-lg border border-slate-200 bg-white p-2 space-y-2">
            <div>
              <p className="text-[6.5px] font-bold text-slate-400 uppercase">Tema Warna</p>
              <div className="flex items-center gap-1.5 mt-1">
                <span className="size-3.5 rounded-full bg-[#1677FF] ring-2 ring-[#1677FF]/30" />
                <span className="size-3.5 rounded-full bg-[#0B1B3A]" />
                <span className="size-3.5 rounded-full bg-[#FF6A00]" />
              </div>
            </div>
            <div>
              <p className="text-[6.5px] font-bold text-slate-400 uppercase">Tipografi</p>
              <p className="mt-0.5 rounded bg-slate-50 border border-slate-200 px-1.5 py-1 text-[6.5px] font-semibold text-slate-700">
                Plus Jakarta Sans
              </p>
            </div>
            <div>
              <p className="text-[6.5px] font-bold text-slate-400 uppercase">Bagian</p>
              <div className="mt-1 space-y-1 text-[6.5px] font-semibold text-slate-600">
                <div className="rounded bg-sky-50 px-1.5 py-0.5 text-sky-700">✓ Beranda</div>
                <div className="rounded bg-slate-50 px-1.5 py-0.5">✓ Agenda</div>
                <div className="rounded bg-slate-50 px-1.5 py-0.5">✓ Galeri</div>
              </div>
            </div>
          </div>

          <div
            className="anim-tile-in rounded-lg border-2 border-dashed border-sky-400/70 bg-gradient-to-br from-[#F7FAFF] via-[#EFF5FF] to-[#E2EEFF] p-3 flex flex-col justify-center"
            style={{ animationDelay: "90ms" }}
          >
            <span className="inline-block w-fit rounded-full bg-[#1677FF]/12 px-2 py-0.5 text-[6px] font-bold text-[#1677FF]">
              Periode 2026/2027
            </span>
            <p className="mt-1.5 text-[11px] font-extrabold leading-tight text-[#0B1B3A]">
              Bergerak bersama, berkarya untuk sekitar.
            </p>
            <p className="mt-1 text-[6.5px] leading-relaxed text-[#52607A]">
              Ubah teks, warna, dan foto langsung dari HP tanpa coding.
            </p>
            <div className="mt-2 flex gap-1.5">
              <span className="rounded-full bg-[#1677FF] px-2 py-0.5 text-[6.5px] font-bold text-white">
                Gabung sekarang
              </span>
              <span className="rounded-full border border-slate-300 bg-white px-2 py-0.5 text-[6.5px] font-semibold text-[#0B1B3A]">
                Lihat agenda
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Mode: "live" — Browser window dengan SSL & website tayang asli
  return (
    <div className="flex h-full w-full flex-col bg-[#F8FAFC] text-[#0B1B3A] select-none">
      {/* Address bar browser terbit online */}
      <div className="flex items-center justify-between border-b border-slate-200 bg-white px-3 py-1.5">
        <div className="flex items-center gap-1" aria-hidden="true">
          <span className="size-1.5 rounded-full bg-rose-400" />
          <span className="size-1.5 rounded-full bg-amber-400" />
          <span className="size-1.5 rounded-full bg-emerald-400" />
        </div>
        <div className="flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50/70 px-2.5 py-0.5 text-[6.5px] font-mono font-semibold text-emerald-700">
          <svg className="size-2.5 shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path
              fillRule="evenodd"
              d="M10 1a4.5 4.5 0 00-4.5 4.5V9H5a2 2 0 00-2 2v6a2 2 0 002 2h10a2 2 0 002-2v-6a2 2 0 00-2-2h-.5V5.5A4.5 4.5 0 0010 1zm3 8V5.5a3 3 0 10-6 0V9h6z"
              clipRule="evenodd"
            />
          </svg>
          <span>orgspace.app/sinergi</span>
        </div>
        <span className="rounded-full bg-emerald-500 px-1.5 py-0.5 text-[6px] font-extrabold text-white">
          LIVE
        </span>
      </div>

      {liveThumb ? (
        <div className="relative flex-1 w-full overflow-hidden">
          <Image
            src={liveThumb.src}
            alt={`Pratinjau website live ${liveThumb.template.name}`}
            fill
            sizes="(min-width: 1280px) 420px, 395px"
            className="object-cover object-top"
            priority
          />
        </div>
      ) : (
        <>
          <div className="grid flex-1 grid-cols-[1.22fr_0.78fr] items-center gap-3 px-3.5 py-3 bg-gradient-to-br from-[#F7FAFF] via-[#EEF5FF] to-[#E2EEFF]">
            <div className="space-y-1.5 anim-tile-in">
              <span className="inline-block rounded-full bg-[#1677FF]/12 px-2 py-0.5 text-[6.5px] font-bold text-[#1677FF]">
                Periode 2026/2027 · Pendaftaran dibuka
              </span>
              <p className="text-[12.5px] lg:text-[13.5px] font-extrabold leading-[1.16] tracking-tight text-[#0B1B3A]">
                Bergerak bersama, berkarya untuk sekitar.
              </p>
              <p className="text-[7px] leading-[1.45] text-[#52607A]">
                Organisasi yang menghimpun anggota untuk belajar memimpin dan mengadakan kegiatan bermanfaat.
              </p>
              <div className="flex items-center gap-1.5 pt-1">
                <span className="rounded-full bg-[#1677FF] px-2.5 py-1 text-[7px] font-bold text-white shadow-xs">
                  Gabung sekarang
                </span>
                <span className="rounded-full border border-slate-300 bg-white px-2.5 py-1 text-[7px] font-semibold text-[#0B1B3A]">
                  Lihat agenda
                </span>
              </div>
            </div>

            <div
              className="anim-tile-in flex h-full max-h-[116px] flex-col justify-between overflow-hidden rounded-[12px] bg-gradient-to-br from-[#1677FF] via-[#2F86FF] to-[#8CC2FF] p-2.5 text-white shadow-md"
              style={{ animationDelay: "90ms" }}
            >
              <div className="flex items-center justify-between">
                <span className="rounded-md bg-white/20 px-1.5 py-0.5 text-[6px] font-bold">
                  Kegiatan
                </span>
                <span className="size-2 rounded-full bg-amber-300" />
              </div>
              <div className="rounded-[8px] bg-white/95 p-2 text-[#0B1B3A] shadow-sm">
                <p className="text-[7px] font-extrabold leading-tight">Program &amp; Agenda</p>
                <div className="mt-1 space-y-1">
                  <div className="h-1 w-full rounded-full bg-slate-200" />
                  <div className="h-1 w-3/4 rounded-full bg-[#1677FF]/45" />
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 border-t border-slate-200 bg-white px-3.5 py-1.5 text-center">
            <div>
              <p className="text-[7px] font-extrabold text-[#0B1B3A]">Pengurus</p>
              <p className="text-[6px] text-slate-400">Aktif</p>
            </div>
            <div>
              <p className="text-[7px] font-extrabold text-[#0B1B3A]">Prestasi</p>
              <p className="text-[6px] text-slate-400">Terdata</p>
            </div>
            <div>
              <p className="text-[7px] font-extrabold text-[#0B1B3A]">Program</p>
              <p className="text-[6px] text-slate-400">Terjadwal</p>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

/**
 * Hero OrgSpace versi bersih & rapi (tidak menumpuk):
 * - Laptop dan Smartphone berdampingan rapi dengan jarak lega.
 * - Setiap tombol (Dashboard, Template, Preview Desain, Website Live)
 *   menampilkan ISI LAYAR, SUDUT, WARNA AKSEN, dan ANIMASI yang BERBEDA.
 */
export function SectionThreeShowcase({ templates = [] }: SectionThreeShowcaseProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const stageTiltRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const [activeSegmentIndex, setActiveSegmentIndex] = useState(0);
  const [transitionKey, setTransitionKey] = useState(0);

  const activeSegment = HIGHLIGHT_SEGMENTS[activeSegmentIndex];

  // Parallax kursor 3D sangat halus (maks ±6°), nonaktif di layar kecil & prefers-reduced-motion
  useEffect(() => {
    const stageEl = stageTiltRef.current;
    const sectionEl = sectionRef.current;
    if (!stageEl || !sectionEl || typeof window === "undefined") return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finePointer = window.matchMedia("(pointer: fine)").matches;
    if (prefersReduced || !finePointer || window.innerWidth < 1024) return;

    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let rafId = 0;

    const tick = () => {
      currentX += (targetX - currentX) * 0.08;
      currentY += (targetY - currentY) * 0.08;
      stageEl.style.transform = `perspective(1200px) rotateX(${currentX.toFixed(2)}deg) rotateY(${currentY.toFixed(2)}deg)`;
      if (Math.abs(targetX - currentX) > 0.02 || Math.abs(targetY - currentY) > 0.02) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const schedule = () => {
      if (!rafId) rafId = requestAnimationFrame(tick);
    };

    const onMove = (e: PointerEvent) => {
      if (window.innerWidth < 1024) return;
      const rect = sectionEl.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      targetY = Math.max(-6, Math.min(6, nx * 12));
      targetX = Math.max(-5, Math.min(5, -ny * 10));
      schedule();
    };

    const onLeave = () => {
      targetX = 0;
      targetY = 0;
      schedule();
    };

    sectionEl.addEventListener("pointermove", onMove, { passive: true });
    sectionEl.addEventListener("pointerleave", onLeave, { passive: true });

    return () => {
      sectionEl.removeEventListener("pointermove", onMove);
      sectionEl.removeEventListener("pointerleave", onLeave);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  const handleLoadedMetadata = () => {
    if (!videoRef.current) return;
    videoRef.current.currentTime = HIGHLIGHT_SEGMENTS[0].start;
    videoRef.current.play().catch(() => {});
  };

  // Loop bersih di dalam segmen yang dipilih supaya pengguna bisa mengamati tiap mode dengan tenang
  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (!video) return;
    const seg = HIGHLIGHT_SEGMENTS[activeSegmentIndex];
    if (video.currentTime < seg.start || video.currentTime >= seg.end) {
      video.currentTime = seg.start;
    }
  };

  const jumpToSegment = (index: number) => {
    setActiveSegmentIndex(index);
    setTransitionKey((k) => k + 1);
    const video = videoRef.current;
    if (video) {
      video.currentTime = HIGHLIGHT_SEGMENTS[index].start;
      video.play().catch(() => {});
    }
  };

  const liveThumb =
    templates
      .map((t) => ({ template: t, src: templateThumbnailSrc(t) }))
      .find((entry): entry is { template: GalleryTemplate; src: string } => Boolean(entry.src)) ?? null;

  return (
    <section
      ref={sectionRef}
      id="fitur-showcase"
      className="relative w-full min-h-[100svh] overflow-x-clip hero-bg-gradient text-hero-navy pt-24 sm:pt-28 lg:pt-24 pb-14 sm:pb-16 lg:pb-14 flex items-center"
    >
      {/* Cahaya biru ambient halus di latar belakang */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div
          className="absolute -top-24 right-[8%] h-[420px] w-[420px] rounded-full blur-3xl opacity-60"
          style={{ background: "radial-gradient(circle, var(--hero-glow) 0%, transparent 72%)" }}
        />
        <div
          className="absolute bottom-[-120px] left-[-80px] h-[360px] w-[360px] rounded-full blur-3xl opacity-45"
          style={{ background: "radial-gradient(circle, var(--hero-glow-soft) 0%, transparent 72%)" }}
        />
      </div>

      <div className="relative z-10 mx-auto w-full max-w-[1200px] px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,0.46fr)_minmax(0,0.54fr)] gap-10 lg:gap-10 items-center">
          {/* =================================================================
              KOLOM KIRI (46%): TEKS & CTA ASLI
             ================================================================= */}
          <div className="text-left min-w-0">
            <div
              className="hero-rise inline-flex items-center gap-2 rounded-full border border-hero-border-strong bg-hero-surface px-4 py-1.5 text-xs font-bold tracking-wide text-hero-blue shadow-xs backdrop-blur-md"
              style={{ animationDelay: "40ms" }}
            >
              <svg className="h-3.5 w-3.5 text-hero-blue shrink-0" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 2L14.5 9.5L22 12L14.5 14.5L12 22L9.5 14.5L2 12L9.5 9.5L12 2Z" />
              </svg>
              <span>SAATNYA MULAI BERKREASI</span>
            </div>

            <h1
              className="hero-rise mt-5 text-[34px] sm:text-[40px] lg:text-[48px] xl:text-[54px] font-extrabold tracking-[-0.03em] leading-[1.08] text-hero-navy"
              style={{ animationDelay: "140ms" }}
            >
              Ide Website-mu Layak Jadi Nyata.{" "}
              <span className="block mt-1.5">
                Yuk, Wujudkan Bersama{" "}
                <span className="hero-brand-gradient">OrgSpace</span>!
              </span>
            </h1>

            <p
              className="hero-rise mt-5 text-base sm:text-[17px] leading-[1.6] text-hero-muted max-w-[50ch]"
              style={{ animationDelay: "240ms" }}
            >
              Dengan OrgSpace, kamu bisa membuat website profesional tanpa perlu coding. Pilih desain, atur konten, dan bangun kehadiran online-mu dengan lebih mudah dan cepat.
            </p>

            <div
              className="hero-rise mt-7 sm:mt-8 flex flex-wrap items-center gap-3.5"
              style={{ animationDelay: "340ms" }}
            >
              <a
                href="/downloads/orgspace.apk"
                download="orgspace.apk"
                className="hero-btn-primary h-12 sm:h-13 px-6 sm:px-7 text-sm sm:text-base whitespace-nowrap"
              >
                <span>Mulai Gratis</span>
                <span className="text-lg leading-none" aria-hidden="true">→</span>
              </a>

              <Link
                href="/docs"
                className="hero-btn-secondary h-12 sm:h-13 px-6 sm:px-7 text-sm sm:text-base whitespace-nowrap"
              >
                Lihat Demo
              </Link>
            </div>
          </div>

          {/* =================================================================
              KOLOM KANAN (54%): LAPTOP & SMARTPHONE BERDAMPINGAN RAPI (NO OVERLAP)
              Tiap tombol mengubah layar, sudut, dan animasi secara BERBEDA.
             ================================================================= */}
          <div className="hero-depth-in flex flex-col items-center min-w-0" style={{ animationDelay: "260ms" }}>
            <div className="relative w-full flex items-center justify-center py-4 sm:py-6">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex items-center justify-center"
              >
                <div className="h-[260px] w-[260px] sm:h-[340px] sm:w-[340px] lg:h-[390px] lg:w-[390px] rounded-full border border-hero-blue/15" />
                <div className="hero-grid-floor absolute -bottom-8 left-1/2 -translate-x-1/2 w-full h-[180px] opacity-70" />
              </div>

              <div
                ref={stageTiltRef}
                className="relative z-10 flex flex-col sm:flex-row items-center sm:items-end justify-center gap-6 sm:gap-5 lg:gap-6 w-full will-change-transform"
              >
                {/* Laptop: sudut & konten berubah berbeda di tiap tab */}
                <div className="hidden sm:block hero-float-a w-[340px] md:w-[375px] lg:w-[395px] xl:w-[420px] shrink-0">
                  <div
                    className="transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                    style={{ transform: activeSegment.laptopTransform }}
                  >
                    <div className="hero-device-shadow rounded-t-[16px] border-[7px] border-[#132039] bg-[#0B1528] p-0.5">
                      <div className="mx-auto mb-1 h-1.5 w-1.5 rounded-full bg-slate-600/80" aria-hidden="true" />
                      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[9px] bg-white">
                        <div
                          key={`${activeSegment.id}-${transitionKey}`}
                          className={`h-full w-full ${activeSegment.animClass}`}
                        >
                          <LaptopScreenContent mode={activeSegment.id} liveThumb={liveThumb} />
                        </div>
                      </div>
                    </div>
                    <div className="relative mx-auto h-3 w-[108%] -ml-[4%] rounded-b-[10px] bg-gradient-to-b from-slate-200 via-slate-300 to-slate-400 dark:from-slate-600 dark:via-slate-700 dark:to-slate-800 shadow-xl">
                      <div className="mx-auto h-1 w-14 rounded-b-md bg-slate-400/70 dark:bg-slate-500/70" />
                    </div>
                  </div>
                </div>

                {/* Smartphone: sudut & video ikut berubah berbeda di tiap tab (tetap terpisah rapi!) */}
                <div className="hero-float-b shrink-0">
                  <div
                    className="transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                    style={{ transform: activeSegment.phoneTransform }}
                  >
                    <div className="hero-device-shadow relative w-[200px] sm:w-[152px] lg:w-[164px] xl:w-[174px] aspect-[9/19.5] rounded-[28px] border-[6px] border-[#132039] bg-[#07111F] overflow-hidden ring-1 ring-white/25 select-none">
                      <div className="absolute top-1.5 left-1/2 -translate-x-1/2 z-30 w-9 h-1 rounded-full bg-slate-700/85 pointer-events-none" aria-hidden="true" />
                      <div className="pointer-events-none absolute inset-0 z-20 bg-gradient-to-tr from-transparent via-white/5 to-white/10" aria-hidden="true" />
                      <video
                        ref={videoRef}
                        src="/videos/rakit-app-demo.mp4"
                        autoPlay
                        loop
                        muted
                        playsInline
                        preload="metadata"
                        onLoadedMetadata={handleLoadedMetadata}
                        onTimeUpdate={handleTimeUpdate}
                        aria-label="Pratinjau aplikasi OrgSpace di smartphone"
                        className="h-full w-full object-cover object-center"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Kontrol 4 mode interaktif di bawah perangkat */}
            <div className="mt-4 flex flex-col items-center gap-2">
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {HIGHLIGHT_SEGMENTS.map((seg, idx) => {
                  const active = activeSegmentIndex === idx;
                  return (
                    <button
                      key={seg.id}
                      type="button"
                      onClick={() => jumpToSegment(idx)}
                      aria-pressed={active}
                      className={`rounded-full px-3.5 py-1.5 text-[11px] font-bold transition-all duration-200 cursor-pointer hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hero-blue ${
                        active
                          ? seg.activeBtnClass
                          : "bg-hero-surface text-hero-muted border border-hero-border hover:border-hero-border-strong hover:text-hero-navy backdrop-blur-md"
                      }`}
                    >
                      {seg.label}
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] font-medium text-hero-muted">
                {activeSegment.laptopNote}
              </p>
            </div>
          </div>
        </div>

        {/* ===================================================================
            3 POIN KEUNGGULAN UTAMA (teks asli dipertahankan persis)
           =================================================================== */}
        <div
          className="hero-rise mt-12 sm:mt-14 pt-8 border-t border-hero-border grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5"
          style={{ animationDelay: "420ms" }}
        >
          {BOTTOM_FEATURES.map((item) => (
            <div
              key={item.title}
              className="hero-glass-card hero-feature-card p-5 flex flex-col gap-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border ${item.iconWrapClass}`}>
                  {item.icon}
                </div>
                <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${item.tagClass}`}>
                  {item.tag}
                </span>
              </div>
              <div>
                <h2 className="text-sm sm:text-[15px] font-extrabold text-hero-navy">
                  {item.title}
                </h2>
                <p className="mt-1 text-xs sm:text-[13px] leading-[1.6] text-hero-muted">
                  {item.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
