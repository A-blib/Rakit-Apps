"use client";

import { useMemo } from "react";

interface Point {
  x: number;
  y: number;
}

type Quad = [Point, Point, Point, Point]; // TL, TR, BR, BL

const pt = (x: number, y: number): Point => ({ x, y });

/** Koordinat persis pada kanvas desain 1344×756 */
const LAPTOP_LID: Quad = [pt(713, 250), pt(1162, 193), pt(1135, 540), pt(691, 543)];
const DECK_BL = pt(691, 543);
const DECK_BR = pt(1135, 540);
const DECK_FR = pt(850, 622);
const DECK_FL = pt(511, 603);
const DECK_RIGHT = pt(1060, 567);

/** Dek utama (quad kiri-kanan) untuk pemetaan keyboard & trackpad secara perspektif */
const DECK_MAIN: Quad = [DECK_BL, DECK_BR, DECK_FR, DECK_FL];

const PHONE_OUTER: Quad = [pt(1107, 257), pt(1290, 285), pt(1235, 673), pt(1045, 648)];

const LAPTOP_SRC_W = 568;
const LAPTOP_SRC_H = 400;
const PHONE_SRC_W = 216;
const PHONE_SRC_H = 478;

function vecLen(a: Point, b: Point): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

function moveAlong(from: Point, to: Point, dist: number): Point {
  const len = vecLen(from, to) || 1;
  return { x: from.x + ((to.x - from.x) / len) * dist, y: from.y + ((to.y - from.y) / len) * dist };
}

/**
 * Menggeser tiap sudut quad ke dalam sepanjang garis sisi sejauh insetX / insetY
 * sehingga ketebalan bezel merata di keempat sisi meski perspektif miring.
 */
function insetQuad(q: Quad, left: number, top: number, right: number, bottom: number): Quad {
  const [tl, tr, br, bl] = q;
  const topW = vecLen(tl, tr) || 1;
  const botW = vecLen(bl, br) || 1;
  const leftH = vecLen(tl, bl) || 1;
  const rightH = vecLen(tr, br) || 1;

  const u0 = left / ((topW + botW) / 2);
  const u1 = 1 - right / ((topW + botW) / 2);
  const v0 = top / ((leftH + rightH) / 2);
  const v1 = 1 - bottom / ((leftH + rightH) / 2);

  return [
    bilerpQuad(q, u0, v0),
    bilerpQuad(q, u1, v0),
    bilerpQuad(q, u1, v1),
    bilerpQuad(q, u0, v1),
  ];
}

function bilerpQuad(q: Quad, u: number, v: number): Point {
  const [tl, tr, br, bl] = q;
  const topX = tl.x + (tr.x - tl.x) * u;
  const topY = tl.y + (tr.y - tl.y) * u;
  const botX = bl.x + (br.x - bl.x) * u;
  const botY = bl.y + (br.y - bl.y) * u;
  return { x: topX + (botX - topX) * v, y: topY + (botY - topY) * v };
}

function polyStr(pts: Point[]): string {
  return pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
}

/** Membuat path SVG quad bersudut membulat halus dengan radius piksel tertentu */
function roundedQuadPath(q: Quad, r: number): string {
  const n = q.length;
  const parts: string[] = [];
  for (let i = 0; i < n; i++) {
    const prev = q[(i + n - 1) % n];
    const curr = q[i];
    const next = q[(i + 1) % n];
    const pStart = moveAlong(curr, prev, r);
    const pEnd = moveAlong(curr, next, r);
    if (i === 0) {
      parts.push(`M ${pStart.x.toFixed(2)} ${pStart.y.toFixed(2)}`);
    } else {
      parts.push(`L ${pStart.x.toFixed(2)} ${pStart.y.toFixed(2)}`);
    }
    parts.push(`Q ${curr.x.toFixed(2)} ${curr.y.toFixed(2)} ${pEnd.x.toFixed(2)} ${pEnd.y.toFixed(2)}`);
  }
  parts.push("Z");
  return parts.join(" ");
}

/**
 * Menghitung CSS matrix3d homography 2D yang memetakan persegi panjang
 * (0,0)-(w,0)-(w,h)-(0,h) tepat ke 4 sudut tujuan (TL, TR, BR, BL).
 */
function computeMatrix3d(srcW: number, srcH: number, dst: Quad): string {
  const src: Quad = [pt(0, 0), pt(srcW, 0), pt(srcW, srcH), pt(0, srcH)];
  // Sistem linear 8×8 A * h = b dengan Gaussian elimination + partial pivoting
  const a: number[][] = [];
  const b: number[] = [];

  for (let i = 0; i < 4; i++) {
    const { x, y } = src[i];
    const { x: u, y: v } = dst[i];
    a.push([x, y, 1, 0, 0, 0, -u * x, -u * y]);
    b.push(u);
    a.push([0, 0, 0, x, y, 1, -v * x, -v * y]);
    b.push(v);
  }

  const n = 8;
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let row = col + 1; row < n; row++) {
      if (Math.abs(a[row][col]) > Math.abs(a[pivot][col])) pivot = row;
    }
    [a[col], a[pivot]] = [a[pivot], a[col]];
    [b[col], b[pivot]] = [b[pivot], b[col]];

    const div = a[col][col] || 1e-12;
    for (let j = col; j < n; j++) a[col][j] /= div;
    b[col] /= div;

    for (let row = 0; row < n; row++) {
      if (row === col) continue;
      const factor = a[row][col];
      for (let j = col; j < n; j++) a[row][j] -= factor * a[col][j];
      b[row] -= factor * b[col];
    }
  }

  const [h0, h1, h2, h3, h4, h5, h6, h7] = b;
  const vals = [h0, h3, 0, h6, h1, h4, 0, h7, 0, 0, 1, 0, h2, h5, 0, 1];
  return `matrix3d(${vals.map((v) => v.toFixed(8)).join(",")})`;
}

/** Ilustrasi vektor gedung kaca biru modern untuk banner LDK */
function CampusBannerArt({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 260 150"
      fill="none"
      aria-hidden="true"
      className={className}
      preserveAspectRatio="xMidYMax slice"
    >
      <defs>
        <linearGradient id="s4d-glass-l" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#DCEBFF" stopOpacity="0.96" />
          <stop offset="100%" stopColor="#6AA7FF" stopOpacity="0.88" />
        </linearGradient>
        <linearGradient id="s4d-glass-r" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0E4DB5" />
          <stop offset="100%" stopColor="#0B2E70" />
        </linearGradient>
      </defs>
      <circle cx="204" cy="40" r="46" fill="#FFFFFF" fillOpacity="0.16" />
      <ellipse cx="144" cy="28" rx="34" ry="11" fill="#FFFFFF" fillOpacity="0.18" />
      <rect x="111" y="114" width="4" height="22" rx="2" fill="#0B3B8C" fillOpacity="0.55" />
      <circle cx="113" cy="108" r="14" fill="#3B82F6" fillOpacity="0.62" />
      <circle cx="103" cy="116" r="10" fill="#60A5FA" fillOpacity="0.68" />
      <path d="M188 54L244 74V148H188V54Z" fill="url(#s4d-glass-r)" />
      <path d="M188 54L244 74V80L188 61V54Z" fill="#8CC2FF" fillOpacity="0.5" />
      {[86, 100, 114, 128].map((y) => (
        <path key={`wr-${y}`} d={`M194 ${y - 8}L238 ${y + 6}`} stroke="#8CC2FF" strokeOpacity="0.38" strokeWidth="1.5" />
      ))}
      {[204, 218, 232].map((x) => (
        <path key={`wv-${x}`} d={`M${x} 64V146`} stroke="#8CC2FF" strokeOpacity="0.22" strokeWidth="1.2" />
      ))}
      <path d="M126 60L188 42V148H126V60Z" fill="url(#s4d-glass-l)" />
      <path d="M126 60L188 42V50L126 67V60Z" fill="#FFFFFF" fillOpacity="0.88" />
      {[140, 155, 170].map((x, i) => (
        <path key={`mv-${x}`} d={`M${x} ${56 - i * 4.2}V148`} stroke="#0B4DB8" strokeOpacity="0.26" strokeWidth="1.4" />
      ))}
      {[78, 95, 112, 129].map((y) => (
        <path key={`mh-${y}`} d={`M126 ${y}L188 ${y - 16}`} stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1.5" />
      ))}
      <path d="M138 62L168 53L146 138L128 142L138 62Z" fill="#FFFFFF" fillOpacity="0.2" />
      <path d="M148 128L188 119V148H148V128Z" fill="#0B3B8C" fillOpacity="0.42" />
      <path d="M142 126L189 115L193 119L145 130L142 126Z" fill="#FFFFFF" fillOpacity="0.88" />
      <rect x="234" y="122" width="4" height="22" rx="2" fill="#092A66" fillOpacity="0.65" />
      <circle cx="236" cy="116" r="13" fill="#2DD4BF" fillOpacity="0.58" />
      <circle cx="246" cy="122" r="9" fill="#0EA5E9" fillOpacity="0.62" />
      <rect x="92" y="140" width="168" height="12" fill="#0B2E70" fillOpacity="0.24" />
    </svg>
  );
}

/** Isi layar website laptop (568×400) yang dipetakan presisi via CSS matrix3d */
function LaptopScreenHTML() {
  return (
    <div
      style={{ width: LAPTOP_SRC_W, height: LAPTOP_SRC_H }}
      className="flex flex-col bg-gradient-to-br from-[#FFFFFF] via-[#F4F8FF] to-[#E8F1FF] dark:from-[#061120] dark:via-[#08172B] dark:to-[#0A1E38] text-[#0B1B3A] dark:text-[#F2F6FF] overflow-hidden select-none transition-colors duration-[400ms]"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-3.5 bg-white/95 dark:bg-[#0A192F]/95 border-b border-[#1677FF]/12 dark:border-[#38E1FF]/20">
        <div className="flex items-center gap-3 min-w-0">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-gradient-to-br from-[#0B5ED7] to-[#1677FF] text-[15px] font-extrabold text-white shadow-xs">
            O
          </span>
          <div className="min-w-0">
            <p className="text-[14px] font-extrabold leading-tight text-[#0B1B3A] dark:text-[#F2F6FF]">OSIS Nusantara</p>
            <p className="text-[10px] font-semibold text-[#52607A] dark:text-[#A9B8D4]">Periode 2026/2027</p>
          </div>
        </div>
        <div className="flex items-center gap-5 text-[11.5px] font-bold text-[#52607A] dark:text-[#A9B8D4] shrink-0">
          <span className="text-[#1677FF] dark:text-[#38E1FF] border-b-2 border-[#1677FF] dark:border-[#38E1FF] pb-0.5">Beranda</span>
          <span>Agenda</span>
          <span>Pengumuman</span>
        </div>
      </div>

      {/* Konten utama */}
      <div className="grid flex-1 grid-cols-[1.35fr_0.85fr] gap-3.5 p-4 min-h-0">
        {/* Kiri: Banner + Daftar Pengurus */}
        <div className="flex flex-col gap-3 min-h-0">
          <div className="relative flex-1 overflow-hidden rounded-[16px] bg-gradient-to-br from-[#0B5ED7] via-[#1677FF] to-[#5AA8FF] dark:from-[#0C2F70] dark:via-[#1658C0] dark:to-[#22A8D8] p-5 text-white flex flex-col justify-center shadow-[0_14px_26px_-14px_rgba(22,119,255,0.58)]">
            <CampusBannerArt className="pointer-events-none absolute right-0 bottom-0 h-full w-[66%]" />
            <div className="relative z-10 max-w-[215px]">
              <span className="inline-block rounded-full bg-white/22 px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-wider">
                Dokumentasi
              </span>
              <p className="mt-2.5 text-[21px] font-extrabold leading-[1.12] drop-shadow-xs">
                Latihan Dasar Kepemimpinan
              </p>
              <p className="mt-2 text-[10.5px] font-medium text-white/92">
                Aula Utama · Sabtu, 18 Oktober
              </p>
            </div>
            <span
              aria-hidden="true"
              className="absolute right-4 bottom-4 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-[#FF6A00] text-[#0B1B3A] shadow-md"
            >
              <svg className="h-4 w-4" viewBox="0 0 16 16" fill="none">
                <path d="M3.5 8h9m0 0L9 4.5M12.5 8 9 11.5" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          </div>

          <div className="grid grid-cols-4 gap-2">
            <div className="flex flex-col items-center justify-center gap-1.5 rounded-[12px] bg-white dark:bg-[#0D1E36] px-2 py-2.5 border border-[#1677FF]/12 dark:border-[#38E1FF]/22 shadow-[0_4px_10px_-8px_rgba(11,27,58,0.18)]">
              <span className="flex h-7.5 w-7.5 items-center justify-center rounded-full bg-[#E6F1FF] dark:bg-[#1677FF]/25 text-[#0B5ED7] dark:text-[#38E1FF]">
                <svg className="h-4 w-4" viewBox="0 0 16 16" fill="none">
                  <circle cx="8" cy="5.5" r="2.2" stroke="currentColor" strokeWidth="1.5" />
                  <path d="M3.5 13c.6-2.3 2.3-3.5 4.5-3.5s3.9 1.2 4.5 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </span>
              <span className="text-[8.5px] font-extrabold text-[#0B1B3A] dark:text-[#F2F6FF] text-center leading-tight">
                Daftar Pengurus
              </span>
            </div>
            {[
              { role: "Ketua", initials: "RA", pill: "bg-[#FFF0E5] dark:bg-[#FF6A00]/25 text-[#C24F00] dark:text-[#FF9E54]" },
              { role: "Sekretaris", initials: "DN", pill: "bg-[#E6F1FF] dark:bg-[#1677FF]/25 text-[#0B5ED7] dark:text-[#66B2FF]" },
              { role: "Bendahara", initials: "MF", pill: "bg-[#E8F4FF] dark:bg-[#38E1FF]/20 text-[#1677FF] dark:text-[#38E1FF]" },
            ].map((m) => (
              <div
                key={m.role}
                className="flex flex-col items-center justify-center gap-1.5 rounded-[12px] bg-white dark:bg-[#0D1E36] px-2 py-2.5 border border-[#1677FF]/12 dark:border-[#38E1FF]/22 shadow-[0_4px_10px_-8px_rgba(11,27,58,0.18)]"
              >
                <span className={`flex h-7.5 w-7.5 items-center justify-center rounded-full text-[9.5px] font-extrabold ${m.pill}`}>
                  {m.initials}
                </span>
                <span className="text-[9px] font-extrabold text-[#0B1B3A] dark:text-[#F2F6FF] text-center leading-tight">
                  {m.role}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Kanan: Agenda Terdekat */}
        <div className="flex flex-col gap-2.5 rounded-[16px] bg-white dark:bg-[#0D1E36] p-3.5 border border-[#1677FF]/12 dark:border-[#38E1FF]/22 shadow-[0_6px_16px_-10px_rgba(11,27,58,0.14)] min-h-0">
          <p className="text-[12.5px] font-extrabold text-[#0B1B3A] dark:text-[#F2F6FF]">Agenda Terdekat</p>
          <div className="space-y-2.5">
            <div className="flex items-start gap-2.5 rounded-[12px] bg-[#F2F7FF] dark:bg-[#1677FF]/15 p-2.5">
              <span className="flex h-9 w-9 shrink-0 flex-col items-center justify-center rounded-[9px] bg-[#1677FF] text-white">
                <span className="text-[11px] font-extrabold leading-none">18</span>
                <span className="text-[7.5px] font-semibold leading-none mt-0.5">Okt</span>
              </span>
              <div className="min-w-0">
                <p className="text-[10.5px] font-extrabold leading-tight text-[#0B1B3A] dark:text-[#F2F6FF]">Rapat Koordinasi</p>
                <p className="mt-1 text-[8.8px] font-medium text-[#52607A] dark:text-[#A9B8D4]">15.30-17.00</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5 rounded-[12px] bg-[#FFF4EC] dark:bg-[#FF6A00]/15 p-2.5">
              <span className="flex h-9 w-9 shrink-0 flex-col items-center justify-center rounded-[9px] bg-[#FF6A00] text-[#0B1B3A]">
                <span className="text-[11px] font-extrabold leading-none">25</span>
                <span className="text-[7.5px] font-bold leading-none mt-0.5">Okt</span>
              </span>
              <div className="min-w-0">
                <p className="text-[10.5px] font-extrabold leading-tight text-[#0B1B3A] dark:text-[#F2F6FF]">Pentas Seni Sekolah</p>
                <p className="mt-1 text-[8.8px] font-medium text-[#52607A] dark:text-[#A9B8D4]">08.00-12.00</p>
              </div>
            </div>
          </div>
          <div className="mt-auto rounded-[12px] bg-gradient-to-br from-[#EDF4FF] to-[#F7FAFF] dark:from-[#0A1E3A] dark:to-[#0E2648] border border-[#1677FF]/12 dark:border-[#38E1FF]/22 p-3">
            <p className="text-[9.5px] font-extrabold text-[#0B5ED7] dark:text-[#38E1FF]">Pengumuman</p>
            <p className="mt-1 text-[8.2px] text-[#52607A] dark:text-[#A9B8D4] leading-snug">
              Info rapat &amp; jadwal kegiatan terbaru selalu rapi.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Isi layar HP (216×478) yang dipetakan presisi via CSS matrix3d */
function PhoneScreenHTML() {
  return (
    <div
      style={{ width: PHONE_SRC_W, height: PHONE_SRC_H }}
      className="relative flex flex-col gap-2.5 bg-gradient-to-b from-[#FFFFFF] via-[#F5F9FF] to-[#EBF3FF] dark:from-[#061120] dark:via-[#08172B] dark:to-[#0A1E38] px-3 pt-8 pb-3 text-[#0B1B3A] dark:text-[#F2F6FF] overflow-hidden select-none transition-colors duration-[400ms]"
    >
      {/* Dynamic Island */}
      <div
        aria-hidden="true"
        className="absolute top-[10px] left-1/2 -translate-x-1/2 h-[14px] w-[62px] rounded-full bg-[#060C18] z-20"
      />

      {/* Header */}
      <div className="flex items-center justify-between gap-2 rounded-[14px] bg-white dark:bg-[#0D1E36] px-2.5 py-2 shadow-[0_6px_14px_-10px_rgba(11,27,58,0.2)] border border-[#1677FF]/12 dark:border-[#38E1FF]/22">
        <div className="flex items-center gap-2 min-w-0">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[9px] bg-gradient-to-br from-[#0B5ED7] to-[#1677FF] text-[12px] font-extrabold text-white">
            O
          </span>
          <div className="min-w-0">
            <p className="text-[10.5px] font-extrabold leading-tight truncate text-[#0B1B3A] dark:text-[#F2F6FF]">OSIS Nusantara</p>
            <p className="text-[7.8px] font-semibold text-[#52607A] dark:text-[#A9B8D4] truncate">Periode 2026/2027</p>
          </div>
        </div>
        <span className="rounded-full bg-[#FF6A00] px-2 py-0.5 text-[7.5px] font-extrabold text-[#0B1B3A] shrink-0">
          Aktif
        </span>
      </div>

      {/* Banner */}
      <div className="relative overflow-hidden rounded-[16px] bg-gradient-to-br from-[#0B5ED7] via-[#1677FF] to-[#63A9FF] dark:from-[#0C2F70] dark:via-[#1658C0] dark:to-[#22A8D8] px-3.5 pt-3.5 pb-4 text-white shadow-[0_12px_24px_-12px_rgba(22,119,255,0.55)]">
        <CampusBannerArt className="pointer-events-none absolute right-0 bottom-0 h-[92%] w-[68%] opacity-90" />
        <div className="relative z-10 max-w-[138px]">
          <span className="inline-block rounded-full bg-white/22 px-2 py-0.5 text-[7px] font-bold uppercase tracking-wider">
            Dokumentasi
          </span>
          <p className="mt-2 text-[14.5px] font-extrabold leading-[1.12] drop-shadow-xs">
            Latihan Dasar Kepemimpinan
          </p>
          <p className="mt-1.5 text-[7.5px] font-medium text-white/92 leading-tight">
            Aula Utama · Sabtu, 18 Oktober
          </p>
        </div>
        <span
          aria-hidden="true"
          className="absolute right-2.5 bottom-2.5 z-10 flex h-6.5 w-6.5 items-center justify-center rounded-full bg-[#FF6A00] text-[#0B1B3A] shadow-sm"
        >
          <svg className="h-3 w-3" viewBox="0 0 16 16" fill="none">
            <path d="M3.5 8h9m0 0L9 4.5M12.5 8 9 11.5" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </div>

      {/* Agenda Terdekat */}
      <div className="rounded-[14px] bg-white dark:bg-[#0D1E36] p-2.5 shadow-[0_6px_14px_-10px_rgba(11,27,58,0.18)] border border-[#1677FF]/10 dark:border-[#38E1FF]/22">
        <div className="flex items-center justify-between mb-2">
          <p className="text-[9.5px] font-extrabold text-[#0B1B3A] dark:text-[#F2F6FF]">Agenda Terdekat</p>
          <span className="text-[7.5px] font-bold text-[#1677FF] dark:text-[#38E1FF]">Lihat Semua →</span>
        </div>
        <div className="space-y-2">
          <div className="flex items-center gap-2 rounded-[10px] bg-[#F2F7FF] dark:bg-[#1677FF]/15 px-2 py-2">
            <span className="flex h-7.5 w-7.5 shrink-0 flex-col items-center justify-center rounded-[8px] bg-[#1677FF] text-white">
              <span className="text-[9.5px] font-extrabold leading-none">18</span>
              <span className="text-[6.2px] font-semibold leading-none mt-0.5">Okt</span>
            </span>
            <div className="min-w-0">
              <p className="text-[9px] font-extrabold text-[#0B1B3A] dark:text-[#F2F6FF] truncate">Rapat Koordinasi</p>
              <p className="text-[7.2px] font-medium text-[#52607A] dark:text-[#A9B8D4] truncate">15.30-17.00</p>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-[10px] bg-[#FFF4EC] dark:bg-[#FF6A00]/15 px-2 py-2">
            <span className="flex h-7.5 w-7.5 shrink-0 flex-col items-center justify-center rounded-[8px] bg-[#FF6A00] text-[#0B1B3A]">
              <span className="text-[9.5px] font-extrabold leading-none">25</span>
              <span className="text-[6.2px] font-bold leading-none mt-0.5">Okt</span>
            </span>
            <div className="min-w-0">
              <p className="text-[9px] font-extrabold text-[#0B1B3A] dark:text-[#F2F6FF] truncate">Pentas Seni Sekolah</p>
              <p className="text-[7.2px] font-medium text-[#52607A] dark:text-[#A9B8D4] truncate">08.00-12.00</p>
            </div>
          </div>
        </div>
      </div>

      {/* Daftar Pengurus */}
      <div className="mt-auto rounded-[14px] bg-white dark:bg-[#0D1E36] p-2.5 shadow-[0_6px_14px_-10px_rgba(11,27,58,0.18)] border border-[#1677FF]/10 dark:border-[#38E1FF]/22">
        <p className="text-[9.5px] font-extrabold text-[#0B1B3A] dark:text-[#F2F6FF] mb-2">Daftar Pengurus</p>
        <div className="grid grid-cols-3 gap-1.5 text-center">
          {[
            { initials: "RA", role: "Ketua", bg: "bg-[#E6F1FF] dark:bg-[#1677FF]/25 text-[#0B5ED7] dark:text-[#66B2FF]" },
            { initials: "DN", role: "Sekretaris", bg: "bg-[#FFF0E5] dark:bg-[#FF6A00]/25 text-[#C24F00] dark:text-[#FF9E54]" },
            { initials: "MF", role: "Bendahara", bg: "bg-[#E9F3FF] dark:bg-[#38E1FF]/20 text-[#1677FF] dark:text-[#38E1FF]" },
          ].map((m) => (
            <div key={m.role} className="rounded-[10px] bg-[#F7FAFF] dark:bg-[#09182D] py-2 px-1 border border-[#1677FF]/8 dark:border-[#38E1FF]/18">
              <span className={`mx-auto flex h-7 w-7 items-center justify-center rounded-full text-[8px] font-extrabold ${m.bg}`}>
                {m.initials}
              </span>
              <p className="mt-1 text-[7.5px] font-bold text-[#0B1B3A] dark:text-[#F2F6FF] truncate">{m.role}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * Laptop SVG 1344×756 presisi berdasarkan 4 sudut target + isi layar HTML dipetakan dengan CSS matrix3d.
 */
export function Scene4LaptopSVG() {
  const geo = useMemo(() => {
    const lidPath = roundedQuadPath(LAPTOP_LID, 14);
    const screenQuad = insetQuad(LAPTOP_LID, 10, 12, 10, 10);
    const screenPath = roundedQuadPath(screenQuad, 6);
    const screenMatrix = computeMatrix3d(LAPTOP_SRC_W, LAPTOP_SRC_H, screenQuad);
    const camPos = bilerpQuad(LAPTOP_LID, 0.5, 0.02);

    // Dek aluminium silver: belakang kiri → belakang kanan → sudut kanan → depan kanan → depan kiri
    const deckTopPath = `M ${DECK_BL.x} ${DECK_BL.y} L ${DECK_BR.x} ${DECK_BR.y} L ${DECK_RIGHT.x} ${DECK_RIGHT.y} L ${DECK_FR.x} ${DECK_FR.y} L ${DECK_FL.x} ${DECK_FL.y} Z`;
    const frontThick = 7.5;
    const frontEdgePath = `M ${DECK_FL.x} ${DECK_FL.y} L ${DECK_FR.x} ${DECK_FR.y} L ${DECK_FR.x} ${DECK_FR.y + frontThick} L ${DECK_FL.x} ${DECK_FL.y + frontThick} Z`;
    const rightEdgePath = `M ${DECK_FR.x} ${DECK_FR.y} L ${DECK_RIGHT.x} ${DECK_RIGHT.y} L ${DECK_RIGHT.x} ${DECK_RIGHT.y + 6.5} L ${DECK_FR.x} ${DECK_FR.y + frontThick} Z`;

    // Notch buka layar di tengah tepi depan
    const nL = { x: DECK_FL.x + (DECK_FR.x - DECK_FL.x) * 0.43, y: DECK_FL.y + (DECK_FR.y - DECK_FL.y) * 0.43 };
    const nR = { x: DECK_FL.x + (DECK_FR.x - DECK_FL.x) * 0.57, y: DECK_FL.y + (DECK_FR.y - DECK_FL.y) * 0.57 };
    const notchPath = `M ${nL.x.toFixed(1)} ${nL.y.toFixed(1)} L ${nR.x.toFixed(1)} ${nR.y.toFixed(1)} L ${nR.x.toFixed(1)} ${(nR.y + 3.2).toFixed(1)} L ${nL.x.toFixed(1)} ${(nL.y + 3.2).toFixed(1)} Z`;

    // Keyboard gelap dengan tombol individual terpisah mengikuti perspektif dek
    const kbQuad: Quad = [
      bilerpQuad(DECK_MAIN, 0.14, 0.11),
      bilerpQuad(DECK_MAIN, 0.87, 0.11),
      bilerpQuad(DECK_MAIN, 0.85, 0.59),
      bilerpQuad(DECK_MAIN, 0.11, 0.59),
    ];
    const rowDefs = [
      { v0: 0.04, v1: 0.15, cols: 13 },
      { v0: 0.19, v1: 0.34, cols: 13 },
      { v0: 0.38, v1: 0.53, cols: 12 },
      { v0: 0.57, v1: 0.72, cols: 11 },
      { v0: 0.76, v1: 0.94, cols: 0 }, // baris spacebar
    ];
    const keyPolys: string[] = [];
    for (const row of rowDefs) {
      if (row.cols === 0) {
        const spans = [
          [0.02, 0.13],
          [0.15, 0.25],
          [0.27, 0.71],
          [0.73, 0.84],
          [0.86, 0.98],
        ];
        for (const [u0, u1] of spans) {
          keyPolys.push(
            polyStr([
              bilerpQuad(kbQuad, u0, row.v0),
              bilerpQuad(kbQuad, u1, row.v0),
              bilerpQuad(kbQuad, u1, row.v1),
              bilerpQuad(kbQuad, u0, row.v1),
            ])
          );
        }
      } else {
        const pad = 0.015;
        const step = (1 - pad * 2) / row.cols;
        const gap = step * 0.14;
        for (let c = 0; c < row.cols; c++) {
          const u0 = pad + c * step + gap * 0.5;
          const u1 = pad + (c + 1) * step - gap * 0.5;
          keyPolys.push(
            polyStr([
              bilerpQuad(kbQuad, u0, row.v0),
              bilerpQuad(kbQuad, u1, row.v0),
              bilerpQuad(kbQuad, u1, row.v1),
              bilerpQuad(kbQuad, u0, row.v1),
            ])
          );
        }
      }
    }

    // Trackpad terpusat
    const tpPoly = polyStr([
      bilerpQuad(DECK_MAIN, 0.34, 0.65),
      bilerpQuad(DECK_MAIN, 0.66, 0.65),
      bilerpQuad(DECK_MAIN, 0.65, 0.91),
      bilerpQuad(DECK_MAIN, 0.31, 0.91),
    ]);

    // Garis pantulan tipis cermin di bawah tepi depan
    const reflPath = `M ${DECK_FL.x} ${DECK_FL.y + 8} L ${DECK_FR.x} ${DECK_FR.y + 8} L ${DECK_RIGHT.x} ${DECK_RIGHT.y + 7} L ${DECK_RIGHT.x + 12} ${DECK_RIGHT.y + 58} L ${DECK_FR.x} ${DECK_FR.y + 68} L ${DECK_FL.x - 16} ${DECK_FL.y + 62} Z`;

    return {
      lidPath,
      screenPath,
      screenMatrix,
      camPos,
      deckTopPath,
      frontEdgePath,
      rightEdgePath,
      notchPath,
      kbWell: polyStr(kbQuad),
      keyPolys,
      tpPoly,
      reflPath,
      glarePoly: polyStr([
        bilerpQuad(screenQuad, 0.0, 0.0),
        bilerpQuad(screenQuad, 0.44, 0.0),
        bilerpQuad(screenQuad, 0.14, 1.0),
        bilerpQuad(screenQuad, 0.0, 1.0),
      ]),
    };
  }, []);

  return (
    <div className="pointer-events-none relative w-[1344px] h-[756px]">
      <svg
        viewBox="0 0 1344 756"
        className="absolute inset-0 h-full w-full overflow-visible"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="s4l-alum-frame" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F2F6FC" />
            <stop offset="50%" stopColor="#CDD8E6" />
            <stop offset="100%" stopColor="#94A6BE" />
          </linearGradient>
          <linearGradient id="s4l-deck" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#E4EBF4" />
            <stop offset="55%" stopColor="#C9D4E4" />
            <stop offset="100%" stopColor="#A9B8CD" />
          </linearGradient>
          <linearGradient id="s4l-front-edge" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#F1F5FA" />
            <stop offset="55%" stopColor="#BCC8DA" />
            <stop offset="100%" stopColor="#7E90A9" />
          </linearGradient>
          <linearGradient id="s4l-right-edge" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#98A9C0" />
            <stop offset="100%" stopColor="#657791" />
          </linearGradient>
          <linearGradient id="s4l-trackpad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#D6E0EC" />
            <stop offset="100%" stopColor="#B8C6D8" />
          </linearGradient>
          <linearGradient id="s4l-refl" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#9BB4D6" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="s4l-shadow-grad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#0B1B3A" stopOpacity="0.06" />
            <stop offset="35%" stopColor="#0B1B3A" stopOpacity="0.28" />
            <stop offset="78%" stopColor="#0B1B3A" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#0B1B3A" stopOpacity="0.05" />
          </linearGradient>
          <filter id="s4l-blur" x="-20%" y="-40%" width="140%" height="200%">
            <feGaussianBlur stdDeviation="11" />
          </filter>
          <clipPath id="s4l-screen-clip">
            <path d={geo.screenPath} />
          </clipPath>
        </defs>

        {/* Bayangan kontak lembut di bawah dek */}
        <path
          d={`M ${DECK_FL.x - 10} ${DECK_FL.y + 8} L ${DECK_FR.x + 8} ${DECK_FR.y + 12} L ${DECK_RIGHT.x + 20} ${DECK_RIGHT.y + 12} L ${DECK_RIGHT.x - 18} ${DECK_RIGHT.y + 34} L ${DECK_FR.x} ${DECK_FR.y + 36} L ${DECK_FL.x + 8} ${DECK_FL.y + 24} Z`}
          fill="url(#s4l-shadow-grad)"
          filter="url(#s4l-blur)"
        />
        {/* Pantulan cermin samar memudar ke bawah */}
        <path d={geo.reflPath} fill="url(#s4l-refl)" />

        {/* Dek aluminium silver */}
        <path d={geo.deckTopPath} fill="url(#s4l-deck)" stroke="#F3F7FC" strokeWidth="1" strokeOpacity="0.85" />
        {/* Cekungan keyboard gelap */}
        <polygon points={geo.kbWell} fill="#161F31" />
        {/* Baris keycap terpisah */}
        {geo.keyPolys.map((pts, i) => (
          <polygon key={`lk-${i}`} points={pts} fill="#2A3750" stroke="#101827" strokeWidth="0.7" />
        ))}
        {/* Trackpad terpusat */}
        <polygon points={geo.tpPoly} fill="url(#s4l-trackpad)" stroke="#95A6BC" strokeWidth="1" />

        {/* Bibir depan & tepi kanan aluminium tipis */}
        <path d={geo.frontEdgePath} fill="url(#s4l-front-edge)" />
        <path d={geo.rightEdgePath} fill="url(#s4l-right-edge)" />
        <path d={geo.notchPath} fill="#7A8CA5" />

        {/* Engsel gelap tipis */}
        <line
          x1={DECK_BL.x}
          y1={DECK_BL.y}
          x2={DECK_BR.x}
          y2={DECK_BR.y}
          stroke="#182235"
          strokeWidth="4.5"
          strokeLinecap="round"
        />

        {/* Bingkai luar aluminium silver layar */}
        <path d={geo.lidPath} fill="url(#s4l-alum-frame)" stroke="#FFFFFF" strokeWidth="1.2" strokeOpacity="0.75" />
        {/* Rim neon cyan khusus dark mode */}
        <path d={geo.lidPath} fill="none" stroke="#38E1FF" strokeWidth="1.8" className="hidden dark:block" style={{ filter: "drop-shadow(0 0 12px rgba(56,225,255,0.65))" }} />
        {/* Bezel hitam tipis 10px */}
        <path d={roundedQuadPath(insetQuad(LAPTOP_LID, 2.5, 2.5, 2.5, 2.5), 12)} fill="#090F1C" />
        {/* Titik kamera kecil */}
        <circle cx={geo.camPos.x} cy={geo.camPos.y} r="2.6" fill="#20314F" />
        <circle cx={geo.camPos.x} cy={geo.camPos.y} r="1.1" fill="#4E6D9E" />
      </svg>

      {/* Layer layar HTML tajam yang dipetakan persis ke 4 sudut layar menggunakan CSS matrix3d */}
      <div
        className="absolute inset-0"
        style={{ clipPath: "url(#s4l-screen-clip)" }}
      >
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            transformOrigin: "0 0",
            transform: geo.screenMatrix,
          }}
        >
          <LaptopScreenHTML />
        </div>
      </div>

      {/* Glare diagonal tipis di atas layar */}
      <svg
        viewBox="0 0 1344 756"
        className="pointer-events-none absolute inset-0 h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="s4l-glare" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.16" />
            <stop offset="65%" stopColor="#FFFFFF" stopOpacity="0.04" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
        </defs>
        <polygon points={geo.glarePoly} fill="url(#s4l-glare)" clipPath="url(#s4l-screen-clip)" />
      </svg>
    </div>
  );
}

/**
 * Phone SVG 1344×756 presisi berdasarkan 4 sudut target + isi layar HTML dipetakan dengan CSS matrix3d.
 */
export function Scene4PhoneSVG() {
  const geo = useMemo(() => {
    const outerPath = roundedQuadPath(PHONE_OUTER, 34);
    const bezelQuad = insetQuad(PHONE_OUTER, 3.5, 3.5, 3.5, 3.5);
    const bezelPath = roundedQuadPath(bezelQuad, 30);
    const screenQuad = insetQuad(PHONE_OUTER, 9.5, 9.5, 9.5, 9.5);
    const screenPath = roundedQuadPath(screenQuad, 25);
    const screenMatrix = computeMatrix3d(PHONE_SRC_W, PHONE_SRC_H, screenQuad);

    // Highlight tipis pada tepi frame kiri & atas
    const [tl, tr, , bl] = PHONE_OUTER;
    const hlPath = `M ${bl.x + 3} ${bl.y - 26} L ${tl.x + 2} ${tl.y + 28} Q ${tl.x + 3} ${tl.y + 2} ${tl.x + 30} ${tl.y + 4} L ${tr.x - 32} ${tr.y - 2}`;

    // Tombol samping mengikuti arah sisi quad
    const btnRight = polyStr([
      bilerpQuad(PHONE_OUTER, 1.0, 0.24),
      bilerpQuad(PHONE_OUTER, 1.022, 0.24),
      bilerpQuad(PHONE_OUTER, 1.022, 0.36),
      bilerpQuad(PHONE_OUTER, 1.0, 0.36),
    ]);
    const btnLeft1 = polyStr([
      bilerpQuad(PHONE_OUTER, -0.02, 0.20),
      bilerpQuad(PHONE_OUTER, 0.0, 0.20),
      bilerpQuad(PHONE_OUTER, 0.0, 0.28),
      bilerpQuad(PHONE_OUTER, -0.02, 0.28),
    ]);
    const btnLeft2 = polyStr([
      bilerpQuad(PHONE_OUTER, -0.02, 0.31),
      bilerpQuad(PHONE_OUTER, 0.0, 0.31),
      bilerpQuad(PHONE_OUTER, 0.0, 0.39),
      bilerpQuad(PHONE_OUTER, -0.02, 0.39),
    ]);

    // Pantulan cermin samar di bawah HP
    const [, , br] = PHONE_OUTER;
    const reflPath = `M ${bl.x} ${bl.y + 6} L ${br.x} ${br.y + 6} L ${br.x - 10} ${br.y + 62} L ${bl.x - 10} ${bl.y + 56} Z`;

    return {
      outerPath,
      bezelPath,
      screenPath,
      screenMatrix,
      hlPath,
      btnRight,
      btnLeft1,
      btnLeft2,
      reflPath,
      glarePoly: polyStr([
        bilerpQuad(screenQuad, 0.0, 0.0),
        bilerpQuad(screenQuad, 0.56, 0.0),
        bilerpQuad(screenQuad, 0.14, 1.0),
        bilerpQuad(screenQuad, 0.0, 1.0),
      ]),
    };
  }, []);

  return (
    <div className="pointer-events-none relative w-[1344px] h-[756px]">
      <svg
        viewBox="0 0 1344 756"
        className="absolute inset-0 h-full w-full overflow-visible"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="s4p-frame" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#3B4D6B" />
            <stop offset="35%" stopColor="#1B2840" />
            <stop offset="75%" stopColor="#0E1729" />
            <stop offset="100%" stopColor="#2A3A57" />
          </linearGradient>
          <linearGradient id="s4p-refl" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#0B1B3A" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
          <filter id="s4p-shadow" x="-30%" y="-20%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="12" />
          </filter>
          <clipPath id="s4p-screen-clip">
            <path d={geo.screenPath} />
          </clipPath>
        </defs>

        {/* Bayangan kontak lembut di bawah & belakang kiri HP (efek jatuh di atas laptop) */}
        <ellipse cx="1138" cy="666" rx="108" ry="18" fill="#0B1B3A" fillOpacity="0.30" filter="url(#s4p-shadow)" />
        <path d={geo.outerPath} transform="translate(-14 14)" fill="#0B1B3A" fillOpacity="0.22" filter="url(#s4p-shadow)" />

        {/* Pantulan cermin samar memudar ke bawah */}
        <path d={geo.reflPath} fill="url(#s4p-refl)" />

        {/* Tombol samping metallic */}
        <polygon points={geo.btnRight} fill="#364866" />
        <polygon points={geo.btnLeft1} fill="#364866" />
        <polygon points={geo.btnLeft2} fill="#364866" />

        {/* Frame metal gelap radius 34px */}
        <path d={geo.outerPath} fill="url(#s4p-frame)" />
        {/* Bezel hitam tipis */}
        <path d={geo.bezelPath} fill="#070C17" />
        {/* Highlight tipis di tepi frame */}
        <path d={geo.hlPath} fill="none" stroke="#FFFFFF" strokeOpacity="0.42" strokeWidth="1.4" strokeLinecap="round" />
        {/* Rim neon cyan khusus dark mode */}
        <path d={geo.outerPath} fill="none" stroke="#38E1FF" strokeWidth="1.8" className="hidden dark:block" style={{ filter: "drop-shadow(0 0 12px rgba(56,225,255,0.65))" }} />
      </svg>

      {/* Layer layar HTML tajam yang dipetakan persis ke 4 sudut layar menggunakan CSS matrix3d */}
      <div
        className="absolute inset-0"
        style={{ clipPath: "url(#s4p-screen-clip)" }}
      >
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            transformOrigin: "0 0",
            transform: geo.screenMatrix,
          }}
        >
          <PhoneScreenHTML />
        </div>
      </div>

      {/* Glare diagonal halus */}
      <svg
        viewBox="0 0 1344 756"
        className="pointer-events-none absolute inset-0 h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="s4p-glare" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.18" />
            <stop offset="65%" stopColor="#FFFFFF" stopOpacity="0.04" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
        </defs>
        <polygon points={geo.glarePoly} fill="url(#s4p-glare)" clipPath="url(#s4p-screen-clip)" />
      </svg>
    </div>
  );
}
