"use client";

import type { ReactNode } from "react";

export interface ScatteredObjectConfig {
  id: string;
  /** Posisi awal (% relatif dari pusat viewport panggung) untuk desktop >= 1024px */
  desktopX: number;
  desktopY: number;
  /** Posisi awal opsional untuk tablet (768px - 1023px) */
  tabletX?: number;
  tabletY?: number;
  /** Posisi awal (% relatif dari pusat viewport) untuk mobile (< 768px) */
  mobileX?: number;
  mobileY?: number;
  /** Kedalaman 3D awal (px) */
  depthZ: number;
  /** Rotasi awal 3D (deg) */
  rotX: number;
  rotY: number;
  rotZ: number;
  /** Jumlah putaran orbit saat tertarik ke logo (deg) */
  orbitSweepDeg: number;
  /** Skala awal objek (memberi variasi kedalaman tanpa terasa sempit) */
  baseScale?: number;
  /** Opacity dasar di Scene 1 (objek latar sedikit lebih lembut) */
  baseOpacity?: number;
  /** Waktu tunda animasi drop-in (ms) */
  dropDelayMs: number;
  /** Kelas animasi melayang halus */
  floatClass: string;
  /** Tampil di breakpoint mana */
  visibility: "all" | "tablet+" | "desktop+";
  /** Konten visual soft glossy clay HTML/CSS */
  render: () => ReactNode;
}

/**
 * 14 objek soft glossy clay (biru & oranye, pencahayaan seragam dari kiri-atas):
 * - 8 objek inti: 3 chat bubble (teks persis dipertahankan), 2 poster kegiatan,
 *   1 kalender, 1 folder proposal, 1 kartu daftar pengurus.
 * - 6 objek pendukung: memberi feel "berantakan/pusing" tanpa menyempitkan
 *   ruang headline di tengah.
 * - Mobile (< 768px): tetap hanya 4 objek (3 chat bubble + 1 kalender).
 * - Tablet (768–1023px): 10 objek.
 * - Desktop (>= 1024px): 14 objek.
 */
export const SCATTERED_OBJECTS: ScatteredObjectConfig[] = [
  // ===================== 4 OBJEK UTAMA (TAMPIL DI MOBILE) =====================
  {
    id: "chat-jadwal",
    desktopX: -34,
    desktopY: -24,
    tabletX: -31,
    tabletY: -24,
    mobileX: -18,
    mobileY: -28,
    depthZ: 50,
    rotX: 8,
    rotY: 14,
    rotZ: -4,
    orbitSweepDeg: 215,
    dropDelayMs: 40,
    floatClass: "hero-clay-float-1",
    visibility: "all",
    render: () => (
      <div className="clay-base clay-blue relative max-w-[192px] sm:max-w-[230px] lg:max-w-[248px] rounded-[22px] rounded-bl-[6px] px-4 py-3 text-white">
        <div className="relative z-10 flex items-center gap-2 mb-1">
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/25 text-[10px] font-extrabold text-white">
            R
          </span>
          <span className="text-[10px] font-bold tracking-wide text-white/80">Grup Pengurus</span>
        </div>
        <p className="relative z-10 text-[12px] sm:text-[13px] lg:text-[14px] font-bold leading-snug text-white drop-shadow-[0_1px_1px_rgba(7,16,31,0.22)]">
          Jadwal rapatnya kapan?
        </p>
      </div>
    ),
  },
  {
    id: "calendar",
    desktopX: 35,
    desktopY: -23,
    tabletX: 33,
    tabletY: -23,
    mobileX: 28,
    mobileY: -20,
    depthZ: 24,
    rotX: 10,
    rotY: -16,
    rotZ: 5,
    orbitSweepDeg: 245,
    dropDelayMs: 110,
    floatClass: "hero-clay-float-2",
    visibility: "all",
    render: () => (
      <div className="clay-base clay-ivory w-[108px] sm:w-[128px] lg:w-[140px] rounded-[20px]">
        <div className="relative z-10 flex items-center justify-between bg-gradient-to-r from-[#FF6A00] to-[#FF8A33] px-3 py-1.5 text-white">
          <span className="h-2 w-2 rounded-full bg-white/80 shadow-inner" />
          <span className="text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider">Agenda</span>
          <span className="h-2 w-2 rounded-full bg-white/80 shadow-inner" />
        </div>
        <div className="relative z-10 p-2.5 sm:p-3 text-center">
          <p className="text-[22px] sm:text-[26px] lg:text-[30px] font-extrabold leading-none text-[#0B1B3A]">
            18
          </p>
          <p className="mt-1 text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-[#1677FF]">
            Oktober
          </p>
          <div className="mt-2 grid grid-cols-5 gap-1">
            {[0, 1, 2, 3, 4].map((d) => (
              <span
                key={d}
                className={`h-1.5 rounded-full ${d === 2 ? "bg-[#FF6A00]" : "bg-[#1677FF]/22"}`}
              />
            ))}
          </div>
        </div>
      </div>
    ),
  },
  {
    id: "chat-proposal",
    desktopX: -33,
    desktopY: 25,
    tabletX: -30,
    tabletY: 25,
    mobileX: -17,
    mobileY: 21,
    depthZ: 55,
    rotX: -6,
    rotY: 16,
    rotZ: 3,
    orbitSweepDeg: 265,
    dropDelayMs: 180,
    floatClass: "hero-clay-float-3",
    visibility: "all",
    render: () => (
      <div className="clay-base clay-orange relative max-w-[202px] sm:max-w-[240px] lg:max-w-[260px] rounded-[22px] rounded-tl-[6px] px-4 py-3 text-[#0B1B3A]">
        <div className="relative z-10 flex items-center gap-2 mb-1">
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0B1B3A]/15 text-[10px] font-extrabold text-[#0B1B3A]">
            S
          </span>
          <span className="text-[10px] font-bold tracking-wide text-[#0B1B3A]/75">Sekretaris</span>
        </div>
        <p className="relative z-10 text-[12px] sm:text-[13px] lg:text-[14px] font-extrabold leading-snug text-[#0B1B3A]">
          File proposal yang terbaru mana?
        </p>
      </div>
    ),
  },
  {
    id: "chat-pengurus",
    desktopX: 33,
    desktopY: 24,
    tabletX: 31,
    tabletY: 24,
    mobileX: 16,
    mobileY: 31,
    depthZ: 38,
    rotX: -8,
    rotY: -12,
    rotZ: -3,
    orbitSweepDeg: 230,
    dropDelayMs: 240,
    floatClass: "hero-clay-float-1",
    visibility: "all",
    render: () => (
      <div className="clay-base clay-blue-soft relative max-w-[202px] sm:max-w-[236px] lg:max-w-[254px] rounded-[22px] rounded-br-[6px] px-4 py-3 text-[#0B1B3A]">
        <div className="relative z-10 flex items-center gap-2 mb-1">
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#1677FF]/22 text-[10px] font-extrabold text-[#0B1B3A]">
            K
          </span>
          <span className="text-[10px] font-bold tracking-wide text-[#0B1B3A]/75">Ketua Divisi</span>
        </div>
        <p className="relative z-10 text-[12px] sm:text-[13px] lg:text-[14px] font-extrabold leading-snug text-[#0B1B3A]">
          Daftar pengurusnya ada di siapa?
        </p>
      </div>
    ),
  },

  // ===================== 6 OBJEK TABLET+ =====================
  {
    id: "proposal-folder",
    desktopX: -41,
    desktopY: 1,
    tabletX: -40,
    tabletY: 1,
    depthZ: 16,
    rotX: 12,
    rotY: 20,
    rotZ: -8,
    orbitSweepDeg: 295,
    dropDelayMs: 150,
    floatClass: "hero-clay-float-2",
    visibility: "tablet+",
    render: () => (
      <div className="relative w-[124px] lg:w-[140px] pt-3">
        <div className="clay-base clay-orange absolute top-0 left-2 h-6 w-14 rounded-t-[10px] border-b-0" />
        <div className="absolute top-1.5 left-4 right-4 h-7 rounded-t-[8px] bg-gradient-to-b from-white to-[#DCEBFF] shadow-sm -rotate-2" />
        <div className="clay-base clay-orange relative rounded-[18px] p-3 text-[#0B1B3A]">
          <div className="relative z-10 flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#0B1B3A]/75" />
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#0B1B3A]">
              Proposal
            </span>
          </div>
          <div className="relative z-10 mt-2 space-y-1.5">
            <div className="h-1.5 w-full rounded-full bg-white/55" />
            <div className="h-1.5 w-3/4 rounded-full bg-white/40" />
          </div>
          <span className="relative z-10 mt-2 inline-block rounded-full bg-[#0B1B3A]/12 px-2 py-0.5 text-[9px] font-bold text-[#0B1B3A]">
            v3_revisi_final
          </span>
        </div>
      </div>
    ),
  },
  {
    id: "poster-event-1",
    desktopX: 41,
    desktopY: 1,
    tabletX: 40,
    tabletY: 1,
    depthZ: 52,
    rotX: 6,
    rotY: -22,
    rotZ: 7,
    orbitSweepDeg: 270,
    dropDelayMs: 210,
    floatClass: "hero-clay-float-3",
    visibility: "tablet+",
    render: () => (
      <div className="clay-base clay-blue w-[118px] lg:w-[132px] rounded-[20px] p-2.5 text-white">
        <div className="relative z-10 flex h-12 lg:h-14 items-center justify-center rounded-[12px] bg-gradient-to-br from-[#FF9E54] via-[#FF6A00] to-[#E55800] shadow-inner">
          <div className="h-5 w-5 lg:h-6 lg:w-6 rounded-full bg-white/90 shadow-md" />
          <div className="-ml-2 mt-3 h-3.5 w-3.5 rounded-md bg-[#8CC2FF] shadow-sm rotate-12" />
        </div>
        <div className="relative z-10 mt-2">
          <span className="inline-block rounded-full bg-white/20 px-2 py-0.5 text-[8px] font-bold uppercase tracking-wider">
            Poster
          </span>
          <p className="mt-1 text-[11px] font-extrabold leading-tight">Pentas Seni</p>
          <div className="mt-1.5 h-1.5 w-2/3 rounded-full bg-white/35" />
        </div>
      </div>
    ),
  },
  {
    id: "poster-event-2",
    desktopX: -14,
    desktopY: -27,
    tabletX: -12,
    tabletY: -31,
    depthZ: -18,
    rotX: 14,
    rotY: 10,
    rotZ: -9,
    orbitSweepDeg: 200,
    baseScale: 0.9,
    baseOpacity: 0.92,
    dropDelayMs: 280,
    floatClass: "hero-clay-float-2",
    visibility: "tablet+",
    render: () => (
      <div className="clay-base clay-ivory w-[108px] lg:w-[120px] rounded-[18px] p-2.5 text-[#0B1B3A]">
        <div className="relative z-10 h-9 lg:h-10 rounded-[10px] bg-gradient-to-br from-[#1677FF] to-[#8CC2FF] p-2 flex items-end">
          <span className="rounded bg-white/90 px-1.5 py-0.5 text-[8px] font-extrabold text-[#1677FF]">
            Event
          </span>
        </div>
        <div className="relative z-10 mt-2 space-y-1">
          <p className="text-[10px] font-extrabold leading-tight">Open Rec</p>
          <div className="h-1.5 w-full rounded-full bg-[#1677FF]/18" />
          <div className="h-1.5 w-1/2 rounded-full bg-[#FF6A00]/55" />
        </div>
      </div>
    ),
  },
  {
    id: "member-card",
    desktopX: 13,
    desktopY: 30,
    tabletX: 12,
    tabletY: 33,
    depthZ: 12,
    rotX: -10,
    rotY: -10,
    rotZ: 5,
    orbitSweepDeg: 310,
    baseScale: 0.92,
    dropDelayMs: 320,
    floatClass: "hero-clay-float-1",
    visibility: "tablet+",
    render: () => (
      <div className="clay-base clay-ivory w-[144px] lg:w-[162px] rounded-[20px] p-2.5 lg:p-3 text-[#0B1B3A]">
        <div className="relative z-10 flex items-center justify-between mb-1.5">
          <span className="text-[9px] font-extrabold uppercase tracking-wider text-[#1677FF]">
            Pengurus
          </span>
          <span className="h-2 w-2 rounded-full bg-[#FF6A00]" />
        </div>
        <div className="relative z-10 space-y-1.5">
          {[
            { bg: "bg-[#1677FF]", w: "w-14" },
            { bg: "bg-[#FF6A00]", w: "w-18" },
            { bg: "bg-[#8CC2FF]", w: "w-12" },
          ].map((row, idx) => (
            <div key={idx} className="flex items-center gap-2 rounded-[9px] bg-[#1677FF]/8 px-2 py-1">
              <span className={`h-3.5 w-3.5 shrink-0 rounded-full ${row.bg} shadow-xs`} />
              <span className={`h-1.5 ${row.w} rounded-full bg-[#0B1B3A]/22`} />
            </div>
          ))}
        </div>
      </div>
    ),
  },
  {
    id: "notif-99",
    desktopX: 14,
    desktopY: -27,
    tabletX: 14,
    tabletY: -31,
    depthZ: 42,
    rotX: -8,
    rotY: -14,
    rotZ: 10,
    orbitSweepDeg: 255,
    baseScale: 0.94,
    dropDelayMs: 260,
    floatClass: "hero-clay-float-3",
    visibility: "tablet+",
    render: () => (
      <div className="clay-base clay-orange rounded-full px-3.5 py-2 flex items-center gap-2 text-[#0B1B3A]">
        <span className="relative z-10 flex h-5 w-5 items-center justify-center rounded-full bg-[#0B1B3A] text-[9px] font-extrabold text-white">
          !
        </span>
        <span className="relative z-10 text-[11px] font-extrabold whitespace-nowrap">
          99+ pesan belum dibaca
        </span>
      </div>
    ),
  },
  {
    id: "sticky-revisi",
    desktopX: -14,
    desktopY: 29,
    tabletX: -14,
    tabletY: 32,
    depthZ: -12,
    rotX: 9,
    rotY: 12,
    rotZ: -11,
    orbitSweepDeg: 280,
    baseScale: 0.9,
    baseOpacity: 0.94,
    dropDelayMs: 360,
    floatClass: "hero-clay-float-2",
    visibility: "tablet+",
    render: () => (
      <div className="clay-base clay-blue-soft w-[124px] lg:w-[136px] rounded-[16px] p-2.5 text-[#0B1B3A]">
        <div className="relative z-10 flex items-center justify-between mb-1">
          <span className="h-1.5 w-8 rounded-full bg-[#FF6A00]" />
          <span className="text-[8px] font-extrabold uppercase text-[#0B1B3A]/60">Catatan</span>
        </div>
        <p className="relative z-10 text-[11px] font-extrabold leading-tight">
          Revisi lagi?
        </p>
        <p className="relative z-10 mt-0.5 text-[9px] font-semibold text-[#0B1B3A]/70">
          Deadline malam ini
        </p>
      </div>
    ),
  },

  // ===================== 4 OBJEK EKSTRA (DESKTOP >= 1024px) =====================
  {
    id: "sheet-lpj",
    desktopX: -43,
    desktopY: -13,
    depthZ: -32,
    rotX: 16,
    rotY: 24,
    rotZ: -13,
    orbitSweepDeg: 225,
    baseScale: 0.82,
    baseOpacity: 0.86,
    dropDelayMs: 410,
    floatClass: "hero-clay-float-3",
    visibility: "desktop+",
    render: () => (
      <div className="clay-base clay-ivory w-[128px] rounded-[16px] p-2.5 text-[#0B1B3A]">
        <div className="relative z-10 flex items-center justify-between mb-1.5">
          <span className="rounded bg-[#1677FF]/15 px-1.5 py-0.5 text-[8px] font-extrabold text-[#1677FF]">
            LPJ
          </span>
          <span className="text-[8px] font-bold text-[#52607A]">v2_fix.xlsx</span>
        </div>
        <div className="relative z-10 grid grid-cols-3 gap-1">
          {Array.from({ length: 6 }).map((_, i) => (
            <span
              key={i}
              className={`h-2.5 rounded-[4px] ${i === 2 || i === 4 ? "bg-[#FF6A00]/35" : "bg-[#1677FF]/15"}`}
            />
          ))}
        </div>
      </div>
    ),
  },
  {
    id: "doc-notulen",
    desktopX: 43,
    desktopY: -12,
    depthZ: -30,
    rotX: -12,
    rotY: -22,
    rotZ: 12,
    orbitSweepDeg: 285,
    baseScale: 0.82,
    baseOpacity: 0.86,
    dropDelayMs: 450,
    floatClass: "hero-clay-float-1",
    visibility: "desktop+",
    render: () => (
      <div className="clay-base clay-blue w-[120px] rounded-[16px] p-2.5 text-white">
        <div className="relative z-10 flex items-center justify-between mb-1.5">
          <span className="text-[8px] font-extrabold uppercase tracking-wider text-white/85">
            Notulen
          </span>
          <span className="h-2 w-2 rounded-full bg-[#FF9E54]" />
        </div>
        <div className="relative z-10 space-y-1.5">
          <div className="h-1.5 w-full rounded-full bg-white/55" />
          <div className="h-1.5 w-5/6 rounded-full bg-white/35" />
          <div className="h-1.5 w-2/3 rounded-full bg-white/25" />
        </div>
      </div>
    ),
  },
  {
    id: "drive-link",
    desktopX: -42,
    desktopY: 14,
    depthZ: -26,
    rotX: -14,
    rotY: 18,
    rotZ: 8,
    orbitSweepDeg: 240,
    baseScale: 0.84,
    baseOpacity: 0.88,
    dropDelayMs: 490,
    floatClass: "hero-clay-float-2",
    visibility: "desktop+",
    render: () => (
      <div className="clay-base clay-blue-soft w-[126px] rounded-full px-3 py-2 flex items-center gap-2 text-[#0B1B3A]">
        <span className="relative z-10 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/75 text-[10px] font-extrabold text-[#1677FF]">
          #
        </span>
        <span className="relative z-10 text-[10px] font-extrabold truncate">
          Link drive hilang?
        </span>
      </div>
    ),
  },
  {
    id: "foto-kegiatan",
    desktopX: 43,
    desktopY: 13,
    depthZ: -28,
    rotX: 12,
    rotY: -18,
    rotZ: -10,
    orbitSweepDeg: 320,
    baseScale: 0.82,
    baseOpacity: 0.86,
    dropDelayMs: 520,
    floatClass: "hero-clay-float-3",
    visibility: "desktop+",
    render: () => (
      <div className="clay-base clay-ivory w-[116px] rounded-[16px] p-2 text-[#0B1B3A]">
        <div className="relative z-10 h-11 rounded-[10px] bg-gradient-to-tr from-[#0B4FC2] via-[#1677FF] to-[#8CC2FF] overflow-hidden">
          <div className="absolute -bottom-3 -left-2 h-8 w-14 rounded-full bg-[#FF6A00]/80" />
          <div className="absolute top-2 right-2 h-3 w-3 rounded-full bg-white/90" />
        </div>
        <p className="relative z-10 mt-1.5 text-[9px] font-extrabold text-center text-[#52607A]">
          Foto di HP siapa?
        </p>
      </div>
    ),
  },
];
