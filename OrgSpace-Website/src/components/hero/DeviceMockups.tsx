"use client";

import type { RefObject } from "react";

interface PhoneMockupProps {
  brandRef?: RefObject<HTMLDivElement | null>;
  photoRef?: RefObject<HTMLDivElement | null>;
  agendaRef?: RefObject<HTMLDivElement | null>;
  membersRef?: RefObject<HTMLDivElement | null>;
  /** Lapisan layar khusus Scene 4 agar Scene 3 tetap tidak berubah */
  finalScreenRef?: RefObject<HTMLDivElement | null>;
  /** Gunakan "final" untuk tampilan statis prefers-reduced-motion */
  variant?: "assembly" | "final";
}

/**
 * Ilustrasi vektor gedung modern bernuansa biru untuk banner "Latihan Dasar Kepemimpinan"
 * pada perangkat Scene 4 (dibuat murni dengan SVG tanpa aset gambar referensi).
 */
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
        <linearGradient id="s4-glass-left" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#DCEBFF" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#6AA7FF" stopOpacity="0.88" />
        </linearGradient>
        <linearGradient id="s4-glass-right" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0E4DB5" />
          <stop offset="100%" stopColor="#0B2E70" />
        </linearGradient>
        <linearGradient id="s4-roof" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
          <stop offset="100%" stopColor="#B8D8FF" stopOpacity="0.85" />
        </linearGradient>
      </defs>

      {/* Cahaya langit di belakang gedung */}
      <circle cx="205" cy="40" r="46" fill="#FFFFFF" fillOpacity="0.16" />
      <ellipse cx="145" cy="28" rx="34" ry="11" fill="#FFFFFF" fillOpacity="0.18" />
      <ellipse cx="222" cy="64" rx="28" ry="8" fill="#FFFFFF" fillOpacity="0.12" />

      {/* Pohon kiri */}
      <rect x="111" y="114" width="4" height="22" rx="2" fill="#0B3B8C" fillOpacity="0.55" />
      <circle cx="113" cy="108" r="14" fill="#3B82F6" fillOpacity="0.62" />
      <circle cx="103" cy="116" r="10" fill="#60A5FA" fillOpacity="0.68" />
      <circle cx="122" cy="116" r="9" fill="#2563EB" fillOpacity="0.58" />

      {/* Sayap kanan gedung */}
      <path d="M188 54L244 74V148H188V54Z" fill="url(#s4-glass-right)" />
      <path d="M188 54L244 74V80L188 61V54Z" fill="#8CC2FF" fillOpacity="0.5" />
      {/* Garis kaca sayap kanan */}
      {[86, 100, 114, 128].map((y) => (
        <path
          key={`wr-${y}`}
          d={`M194 ${y - 8}L238 ${y + 6}`}
          stroke="#8CC2FF"
          strokeOpacity="0.38"
          strokeWidth="1.5"
        />
      ))}
      {[204, 218, 232].map((x) => (
        <path
          key={`wv-${x}`}
          d={`M${x} 64V146`}
          stroke="#8CC2FF"
          strokeOpacity="0.22"
          strokeWidth="1.2"
        />
      ))}

      {/* Badan utama gedung kaca */}
      <path d="M126 60L188 42V148H126V60Z" fill="url(#s4-glass-left)" />
      <path d="M126 60L188 42V50L126 67V60Z" fill="url(#s4-roof)" />
      {/* Kisi-kisi kaca modern */}
      {[140, 155, 170].map((x, i) => (
        <path
          key={`mv-${x}`}
          d={`M${x} ${56 - i * 4.2}V148`}
          stroke="#0B4DB8"
          strokeOpacity="0.26"
          strokeWidth="1.4"
        />
      ))}
      {[78, 95, 112, 129].map((y) => (
        <path
          key={`mh-${y}`}
          d={`M126 ${y}L188 ${y - 16}`}
          stroke="#FFFFFF"
          strokeOpacity="0.45"
          strokeWidth="1.5"
        />
      ))}
      {/* Kilau kaca diagonal */}
      <path d="M138 62L168 53L146 138L128 142L138 62Z" fill="#FFFFFF" fillOpacity="0.2" />

      {/* Kanopi pintu masuk */}
      <path d="M148 128L188 119V148H148V128Z" fill="#0B3B8C" fillOpacity="0.42" />
      <path d="M142 126L189 115L193 119L145 130L142 126Z" fill="#FFFFFF" fillOpacity="0.88" />

      {/* Pohon aksen depan kanan */}
      <rect x="234" y="122" width="4" height="22" rx="2" fill="#092A66" fillOpacity="0.65" />
      <circle cx="236" cy="116" r="13" fill="#2DD4BF" fillOpacity="0.58" />
      <circle cx="246" cy="122" r="9" fill="#0EA5E9" fillOpacity="0.62" />
      <circle cx="227" cy="124" r="8" fill="#60A5FA" fillOpacity="0.58" />

      {/* Bayangan dasar */}
      <rect x="92" y="140" width="168" height="12" fill="#0B2E70" fillOpacity="0.24" />
    </svg>
  );
}

/**
 * Konten layar HP versi Scene 4 (dipakai sebagai overlay di Scene 4 dan di mode reduced-motion).
 */
function Scene4PhoneScreen() {
  return (
    <div className="flex h-full w-full flex-col gap-2 bg-gradient-to-b from-[#FFFFFF] via-[#F5F9FF] to-[#EBF3FF] dark:from-[#061120] dark:via-[#08172B] dark:to-[#0A1E38] px-2.5 pt-6 pb-2.5 text-[#0B1B3A] dark:text-[#F2F6FF] transition-colors duration-[400ms]">
      {/* Header organisasi */}
      <div className="flex items-center justify-between gap-1.5 rounded-[12px] bg-white dark:bg-[#0D1E36] px-2 py-1.5 shadow-[0_6px_14px_-10px_rgba(11,27,58,0.2)] border border-[#1677FF]/12 dark:border-[#38E1FF]/22">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[8px] bg-gradient-to-br from-[#0B5ED7] to-[#1677FF] text-[10px] font-extrabold text-white shadow-xs">
            O
          </span>
          <div className="min-w-0">
            <p className="text-[8.5px] font-extrabold leading-tight truncate text-[#0B1B3A] dark:text-[#F2F6FF]">
              OSIS Nusantara
            </p>
            <p className="text-[6.2px] font-semibold text-[#52607A] dark:text-[#A9B8D4] truncate">
              Periode 2026/2027
            </p>
          </div>
        </div>
        <span className="rounded-full bg-[#FF6A00] px-1.5 py-0.5 text-[6px] font-extrabold text-[#0B1B3A] shrink-0">
          Aktif
        </span>
      </div>

      {/* Banner dokumentasi dengan ilustrasi gedung */}
      <div className="relative overflow-hidden rounded-[14px] bg-gradient-to-br from-[#0B5ED7] via-[#1677FF] to-[#63A9FF] dark:from-[#0C2F70] dark:via-[#1658C0] dark:to-[#22A8D8] px-2.5 pt-2.5 pb-2.5 text-white shadow-[0_12px_24px_-12px_rgba(22,119,255,0.55)]">
        <CampusBannerArt className="pointer-events-none absolute right-0 bottom-0 h-[92%] w-[68%] opacity-90" />
        <div className="relative z-10 max-w-[122px]">
          <span className="inline-block rounded-full bg-white/22 px-1.5 py-0.5 text-[5.8px] font-bold uppercase tracking-wider backdrop-blur-xs">
            Dokumentasi
          </span>
          <p className="mt-1.5 text-[11px] font-extrabold leading-[1.12] drop-shadow-xs">
            Latihan Dasar Kepemimpinan
          </p>
          <p className="mt-1 text-[6px] font-medium text-white/90 leading-tight">
            Aula Utama · Sabtu, 18 Oktober
          </p>
        </div>
        <span
          aria-hidden="true"
          className="absolute right-2 bottom-2 z-10 flex h-5 w-5 items-center justify-center rounded-full bg-[#FF6A00] text-[#0B1B3A] shadow-sm"
        >
          <svg className="h-2.5 w-2.5" viewBox="0 0 16 16" fill="none">
            <path d="M3.5 8h9m0 0L9 4.5M12.5 8 9 11.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </div>

      {/* Agenda Terdekat */}
      <div className="rounded-[12px] bg-white dark:bg-[#0D1E36] p-2 shadow-[0_6px_14px_-10px_rgba(11,27,58,0.18)] border border-[#1677FF]/10 dark:border-[#38E1FF]/22">
        <div className="flex items-center justify-between mb-1.5">
          <p className="text-[7.5px] font-extrabold text-[#0B1B3A] dark:text-[#F2F6FF]">Agenda Terdekat</p>
          <span className="text-[6px] font-bold text-[#1677FF] dark:text-[#38E1FF]">Lihat Semua →</span>
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 rounded-[9px] bg-[#F2F7FF] dark:bg-[#1677FF]/15 px-1.5 py-1.5">
            <span className="flex h-6 w-6 shrink-0 flex-col items-center justify-center rounded-[7px] bg-[#1677FF] text-white">
              <span className="text-[7.5px] font-extrabold leading-none">18</span>
              <span className="text-[5px] font-semibold leading-none mt-0.5">Okt</span>
            </span>
            <div className="min-w-0">
              <p className="text-[7.2px] font-extrabold text-[#0B1B3A] dark:text-[#F2F6FF] truncate">Rapat Koordinasi</p>
              <p className="text-[5.8px] font-medium text-[#52607A] dark:text-[#A9B8D4] truncate">15.30-17.00</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 rounded-[9px] bg-[#FFF4EC] dark:bg-[#FF6A00]/15 px-1.5 py-1.5">
            <span className="flex h-6 w-6 shrink-0 flex-col items-center justify-center rounded-[7px] bg-[#FF6A00] text-[#0B1B3A]">
              <span className="text-[7.5px] font-extrabold leading-none">25</span>
              <span className="text-[5px] font-bold leading-none mt-0.5">Okt</span>
            </span>
            <div className="min-w-0">
              <p className="text-[7.2px] font-extrabold text-[#0B1B3A] dark:text-[#F2F6FF] truncate">Pentas Seni Sekolah</p>
              <p className="text-[5.8px] font-medium text-[#52607A] dark:text-[#A9B8D4] truncate">08.00-12.00</p>
            </div>
          </div>
        </div>
      </div>

      {/* Daftar Pengurus */}
      <div className="mt-auto rounded-[12px] bg-white dark:bg-[#0D1E36] p-2 shadow-[0_6px_14px_-10px_rgba(11,27,58,0.18)] border border-[#1677FF]/10 dark:border-[#38E1FF]/22">
        <p className="text-[7.5px] font-extrabold text-[#0B1B3A] dark:text-[#F2F6FF] mb-1.5">Daftar Pengurus</p>
        <div className="grid grid-cols-3 gap-1 text-center">
          {[
            { initials: "RA", role: "Ketua", bg: "bg-[#E6F1FF] dark:bg-[#1677FF]/25 text-[#0B5ED7] dark:text-[#66B2FF]" },
            { initials: "DN", role: "Sekretaris", bg: "bg-[#FFF0E5] dark:bg-[#FF6A00]/25 text-[#C24F00] dark:text-[#FF9E54]" },
            { initials: "MF", role: "Bendahara", bg: "bg-[#E9F3FF] dark:bg-[#38E1FF]/20 text-[#1677FF] dark:text-[#38E1FF]" },
          ].map((m) => (
            <div key={m.role} className="rounded-[8px] bg-[#F7FAFF] dark:bg-[#09182D] py-1.5 px-0.5 border border-[#1677FF]/8 dark:border-[#38E1FF]/18">
              <span className={`mx-auto flex h-5.5 w-5.5 items-center justify-center rounded-full text-[6.5px] font-extrabold ${m.bg}`}>
                {m.initials}
              </span>
              <p className="mt-1 text-[5.8px] font-bold text-[#0B1B3A] dark:text-[#F2F6FF] truncate">{m.role}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * Mockup HP CSS (rasio 9:19, tanpa address bar browser).
 * - Mode "assembly" (default): keempat blok dirakit satu per satu pada Scene 3 (teks & visual Scene 3 asli),
 *   sedangkan layer finalScreenRef memudar masuk halus khusus saat Scene 4.
 * - Mode "final": langsung menampilkan layar Scene 4 (untuk prefers-reduced-motion).
 */
export function PhoneMockup({
  brandRef,
  photoRef,
  agendaRef,
  membersRef,
  finalScreenRef,
  variant = "assembly",
}: PhoneMockupProps = {}) {
  const isFinalOnly = variant === "final";

  return (
    <div className="relative w-full h-full">
      {/* Bayangan kontak rapat agar HP tampak kokoh duduk di permukaan */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-[7px] left-[6%] right-[6%] h-[14px] rounded-[999px] bg-[#0B1B3A]/32 dark:bg-black/68 blur-md"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-[16px] left-[8%] right-[8%] h-[18px] rounded-[24px] bg-gradient-to-b from-white/40 via-[#8CC2FF]/15 to-transparent dark:from-[#8CC2FF]/10 blur-sm opacity-70"
      />
      <div className="relative w-full h-full rounded-[32px] border-[5px] border-[#101C33] bg-gradient-to-b from-[#1A2942] via-[#0D1A33] to-[#081122] p-[2.5px] shadow-[0_32px_64px_-18px_rgba(7,16,31,0.46),0_12px_28px_-12px_rgba(22,119,255,0.28)] dark:shadow-[0_0_40px_-8px_rgba(56,225,255,0.38),0_32px_64px_-18px_rgba(0,0,0,0.82)] ring-1 ring-white/35 dark:ring-[#38E1FF]/55 select-none">
      {/* Aksen tombol samping metallic */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-[8px] top-[76px] h-10 w-[2.5px] rounded-r-sm bg-gradient-to-b from-[#A8B8CE] via-[#4A5B74] to-[#1D2B42]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -left-[8px] top-[64px] h-6 w-[2.5px] rounded-l-sm bg-gradient-to-b from-[#A8B8CE] via-[#4A5B74] to-[#1D2B42]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -left-[8px] top-[98px] h-9 w-[2.5px] rounded-l-sm bg-gradient-to-b from-[#A8B8CE] via-[#4A5B74] to-[#1D2B42]"
      />

      {/* Dynamic Island minimalis */}
      <div
        className="pointer-events-none absolute top-[9px] left-1/2 -translate-x-1/2 z-30 h-[9px] w-[54px] rounded-full bg-[#060C18] ring-1 ring-white/10"
        aria-hidden="true"
      />
      {/* Kilau kaca diagonal */}
      <div
        className="pointer-events-none absolute inset-0 z-20 rounded-[28px] bg-gradient-to-tr from-transparent via-white/6 to-white/18"
        aria-hidden="true"
      />

      <div className="relative h-full w-full overflow-hidden rounded-[26px]">
        {isFinalOnly ? (
          <Scene4PhoneScreen />
        ) : (
          <>
            {/* Layar Scene 3 (light mode: asli; dark mode: dark UI) */}
            <div className="relative flex h-full w-full flex-col gap-2.5 overflow-hidden bg-gradient-to-b from-[#F7FAFF] via-[#F2F7FF] to-[#E6F0FF] dark:from-[#061120] dark:via-[#08172B] dark:to-[#0A1E38] px-3 pt-7 pb-3 text-[#0B1B3A] dark:text-[#F2F6FF]">
              {/* 1. Nama organisasi */}
              <div
                ref={brandRef}
                className="flex items-center justify-between rounded-[14px] bg-white dark:bg-[#0D1E36] px-2.5 py-2 shadow-[0_6px_16px_-10px_rgba(11,27,58,0.22)] border border-[#1677FF]/12 dark:border-[#38E1FF]/22 will-change-transform"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#1677FF] to-[#8CC2FF] text-[10px] font-extrabold text-white">
                    O
                  </span>
                  <div className="min-w-0">
                    <p className="text-[9.5px] font-extrabold leading-tight truncate text-[#0B1B3A] dark:text-[#F2F6FF]">
                      OSIS Nusantara
                    </p>
                    <p className="text-[7px] font-semibold text-[#52607A] dark:text-[#A9B8D4] truncate">
                      Periode 2026/2027
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-[#FF6A00] px-1.5 py-0.5 text-[7px] font-extrabold text-[#0B1B3A] shrink-0">
                  Aktif
                </span>
              </div>

              {/* 2. Foto kegiatan */}
              <div
                ref={photoRef}
                className="relative overflow-hidden rounded-[16px] bg-gradient-to-br from-[#0E56D8] via-[#1677FF] to-[#8CC2FF] dark:from-[#0C2F70] dark:via-[#1658C0] dark:to-[#22A8D8] p-3 text-white shadow-[0_12px_24px_-12px_rgba(22,119,255,0.55)] will-change-transform"
              >
                <div className="pointer-events-none absolute -right-4 -bottom-5 h-20 w-20 rounded-full bg-[#FF6A00]/80" aria-hidden="true" />
                <div className="pointer-events-none absolute top-3 right-4 h-7 w-7 rounded-full bg-white/25" aria-hidden="true" />
                <div className="relative z-10">
                  <span className="inline-block rounded-full bg-white/22 px-2 py-0.5 text-[7px] font-bold uppercase tracking-wider">
                    Dokumentasi
                  </span>
                  <p className="mt-1.5 text-[12px] font-extrabold leading-tight max-w-[140px]">
                    Latihan Dasar Kepemimpinan
                  </p>
                  <p className="mt-0.5 text-[7.5px] text-white/85">
                    Aula Utama · Sabtu
                  </p>
                </div>
              </div>

              {/* 3. Agenda */}
              <div
                ref={agendaRef}
                className="rounded-[14px] bg-white dark:bg-[#0D1E36] p-2.5 shadow-[0_6px_16px_-10px_rgba(11,27,58,0.2)] border border-[#1677FF]/12 dark:border-[#38E1FF]/22 will-change-transform"
              >
                <div className="flex items-center justify-between mb-1.5">
                  <p className="text-[8.5px] font-extrabold text-[#0B1B3A] dark:text-[#F2F6FF]">Agenda Terdekat</p>
                  <span className="text-[7px] font-bold text-[#1677FF] dark:text-[#38E1FF]">Semua →</span>
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 rounded-[9px] bg-[#F2F7FF] dark:bg-[#1677FF]/15 px-2 py-1.5">
                    <span className="flex h-6 w-6 shrink-0 flex-col items-center justify-center rounded-[7px] bg-[#1677FF] text-white">
                      <span className="text-[8px] font-extrabold leading-none">18</span>
                      <span className="text-[5.5px] font-semibold uppercase leading-none mt-0.5">Okt</span>
                    </span>
                    <div className="min-w-0">
                      <p className="text-[8px] font-extrabold truncate">Rapat Koordinasi</p>
                      <p className="text-[6.5px] text-[#52607A] dark:text-[#A9B8D4] truncate">15.30 · Ruang OSIS</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 rounded-[9px] bg-[#FFF4EC] dark:bg-[#FF6A00]/15 px-2 py-1.5">
                    <span className="flex h-6 w-6 shrink-0 flex-col items-center justify-center rounded-[7px] bg-[#FF6A00] text-[#0B1B3A]">
                      <span className="text-[8px] font-extrabold leading-none">25</span>
                      <span className="text-[5.5px] font-bold uppercase leading-none mt-0.5">Okt</span>
                    </span>
                    <div className="min-w-0">
                      <p className="text-[8px] font-extrabold truncate">Pentas Seni Sekolah</p>
                      <p className="text-[6.5px] text-[#52607A] dark:text-[#A9B8D4] truncate">08.00 · Lapangan</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* 4. Daftar pengurus */}
              <div
                ref={membersRef}
                className="mt-auto rounded-[14px] bg-white dark:bg-[#0D1E36] p-2.5 shadow-[0_6px_16px_-10px_rgba(11,27,58,0.2)] border border-[#1677FF]/12 dark:border-[#38E1FF]/22 will-change-transform"
              >
                <p className="text-[8.5px] font-extrabold text-[#0B1B3A] dark:text-[#F2F6FF] mb-1.5">Daftar Pengurus</p>
                <div className="grid grid-cols-3 gap-1.5 text-center">
                  {[
                    { initials: "RA", role: "Ketua", bg: "bg-[#1677FF] text-white" },
                    { initials: "DN", role: "Sekretaris", bg: "bg-[#FF6A00] text-[#0B1B3A]" },
                    { initials: "MF", role: "Bendahara", bg: "bg-[#8CC2FF] dark:bg-[#38E1FF] text-[#0B1B3A]" },
                  ].map((m) => (
                    <div key={m.initials} className="rounded-[9px] bg-[#F7FAFF] dark:bg-[#09182D] py-1.5 px-1">
                      <span className={`mx-auto flex h-6 w-6 items-center justify-center rounded-full text-[7.5px] font-extrabold ${m.bg}`}>
                        {m.initials}
                      </span>
                      <p className="mt-1 text-[6.5px] font-bold text-[#0B1B3A] dark:text-[#F2F6FF] truncate">{m.role}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Overlay layar Scene 4: memudar masuk mulus hanya di Scene 4 */}
            <div
              ref={finalScreenRef}
              className="pointer-events-none absolute inset-0 z-10 opacity-0 will-change-opacity"
            >
              <Scene4PhoneScreen />
            </div>
          </>
        )}
      </div>
      </div>
    </div>
  );
}

const KEY_ROWS = [
  14, // baris function
  14, // baris angka
  14, // QWERTY
  13, // ASDF
  12, // ZXCV
];

/**
 * Mockup Laptop Silver 3D (HTML + CSS + SVG) khusus Scene 4:
 * - Bodi aluminium perak glossy, bezel hitam, engsel metalik
 * - Dek keyboard gelap dengan baris tombol + trackpad kaca lebar dalam perspektif 3D
 * - Seluruh konten layar sesuai ejaan spesifikasi Scene 4
 */
export function LaptopMockup() {
  return (
    <div
      className="relative w-full select-none"
      style={{ transformStyle: "preserve-3d" }}
    >
      {/* Bayangan kontak rapat agar laptop tampak kokoh duduk di permukaan */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-[4%] right-[4%] -bottom-[6px] h-[18px] rounded-[999px] bg-[#0B1B3A]/28 dark:bg-black/66 blur-md"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-[8%] right-[8%] -bottom-[16px] h-[20px] rounded-[999px] bg-gradient-to-b from-white/42 via-[#8CC2FF]/16 to-transparent dark:from-[#8CC2FF]/10 blur-md opacity-72"
      />

      {/* Bingkai luar aluminium silver layar (tipis & elegan) */}
      <div
        className="relative rounded-t-[16px] p-[2.5px] bg-gradient-to-b from-[#F2F6FB] via-[#CFD9E6] to-[#9EB0C6] shadow-[0_-1px_0_rgba(255,255,255,0.92)_inset,0_20px_48px_-22px_rgba(11,27,58,0.36)]"
        style={{ transform: "rotateX(2deg)", transformOrigin: "bottom center" }}
      >
        {/* Bezel hitam tipis glossy */}
        <div className="relative rounded-t-[14px] bg-[#0A1120] px-[7px] pt-[10px] pb-[7px]">
          {/* Kamera depan kecil */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-[3.5px] left-1/2 -translate-x-1/2 h-[4px] w-[4px] rounded-full bg-[#1C2A44] ring-1 ring-white/15"
          />

          {/* Layar website OSIS Nusantara */}
          <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[5px] bg-gradient-to-br from-[#FFFFFF] via-[#F4F8FF] to-[#E8F1FF] text-[#0B1B3A] flex flex-col">
            {/* Kilau kaca diagonal halus */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-20 bg-gradient-to-tr from-transparent via-white/8 to-white/22"
            />

            {/* Header website */}
            <div className="relative z-10 flex items-center justify-between px-4 py-2 bg-white/95 border-b border-[#1677FF]/12">
              <div className="flex items-center gap-2 min-w-0">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px] bg-gradient-to-br from-[#0B5ED7] to-[#1677FF] text-[10px] font-extrabold text-white shadow-xs">
                  O
                </span>
                <div className="min-w-0">
                  <p className="text-[10px] font-extrabold leading-none text-[#0B1B3A] truncate">
                    OSIS Nusantara
                  </p>
                  <p className="text-[6.8px] font-semibold text-[#52607A] mt-0.5 truncate">
                    Periode 2026/2027
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 text-[8px] font-bold text-[#52607A] shrink-0">
                <span className="text-[#1677FF] border-b-[1.5px] border-[#1677FF] pb-0.5">
                  Beranda
                </span>
                <span>Agenda</span>
                <span>Pengumuman</span>
              </div>
            </div>

            {/* Konten utama website */}
            <div className="relative z-10 grid flex-1 grid-cols-[1.34fr_0.86fr] gap-2.5 p-3 min-h-0">
              {/* Kolom kiri: Banner + Daftar Pengurus */}
              <div className="flex flex-col gap-2 min-h-0">
                <div className="relative flex-1 overflow-hidden rounded-[12px] bg-gradient-to-br from-[#0B5ED7] via-[#1677FF] to-[#5AA8FF] p-3.5 text-white flex flex-col justify-center shadow-[0_14px_26px_-14px_rgba(22,119,255,0.62)]">
                  <CampusBannerArt className="pointer-events-none absolute right-0 bottom-0 h-full w-[66%]" />
                  <div className="relative z-10 max-w-[190px]">
                    <span className="inline-block rounded-full bg-white/22 px-2 py-0.5 text-[6.5px] font-bold uppercase tracking-wider backdrop-blur-xs">
                      Dokumentasi
                    </span>
                    <p className="mt-1.5 text-[15px] font-extrabold leading-[1.12] drop-shadow-xs">
                      Latihan Dasar Kepemimpinan
                    </p>
                    <p className="mt-1.5 text-[7.5px] font-medium text-white/90">
                      Aula Utama · Sabtu, 18 Oktober
                    </p>
                  </div>
                  <span
                    aria-hidden="true"
                    className="absolute right-3 bottom-3 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-[#FF6A00] text-[#0B1B3A] shadow-md"
                  >
                    <svg className="h-3 w-3" viewBox="0 0 16 16" fill="none">
                      <path d="M3.5 8h9m0 0L9 4.5M12.5 8 9 11.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                </div>

                {/* Daftar Pengurus (tetap bersih di kiri bawah, tidak tertutup HP) */}
                <div className="grid grid-cols-4 gap-1.5">
                  <div className="flex flex-col items-center justify-center gap-1 rounded-[10px] bg-white px-1.5 py-2 border border-[#1677FF]/12 shadow-[0_4px_10px_-8px_rgba(11,27,58,0.18)]">
                    <span className="flex h-5.5 w-5.5 items-center justify-center rounded-full bg-[#E6F1FF] text-[#0B5ED7]">
                      <svg className="h-3 w-3" viewBox="0 0 16 16" fill="none">
                        <circle cx="8" cy="5.5" r="2.2" stroke="currentColor" strokeWidth="1.5" />
                        <path d="M3.5 13c.6-2.3 2.3-3.5 4.5-3.5s3.9 1.2 4.5 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                      </svg>
                    </span>
                    <span className="text-[6px] font-extrabold text-[#0B1B3A] text-center leading-tight">
                      Daftar Pengurus
                    </span>
                  </div>
                  {[
                    { role: "Ketua", initials: "RA", pill: "bg-[#FFF0E5] text-[#C24F00]" },
                    { role: "Sekretaris", initials: "DN", pill: "bg-[#E6F1FF] text-[#0B5ED7]" },
                    { role: "Bendahara", initials: "MF", pill: "bg-[#E8F4FF] text-[#1677FF]" },
                  ].map((m) => (
                    <div
                      key={m.role}
                      className="flex flex-col items-center justify-center gap-1 rounded-[10px] bg-white px-1.5 py-2 border border-[#1677FF]/12 shadow-[0_4px_10px_-8px_rgba(11,27,58,0.18)]"
                    >
                      <span className={`flex h-5.5 w-5.5 items-center justify-center rounded-full text-[7px] font-extrabold ${m.pill}`}>
                        {m.initials}
                      </span>
                      <span className="text-[6.5px] font-extrabold text-[#0B1B3A] text-center leading-tight">
                        {m.role}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Kolom kanan: Agenda Terdekat (padat, bersih, aman dari tepi HP) */}
              <div className="flex flex-col gap-2 rounded-[12px] bg-white p-2.5 pr-4 border border-[#1677FF]/12 shadow-[0_6px_16px_-10px_rgba(11,27,58,0.14)] min-h-0">
                <p className="text-[9px] font-extrabold text-[#0B1B3A]">Agenda Terdekat</p>
                <div className="space-y-2">
                  <div className="flex items-start gap-2 rounded-[9px] bg-[#F2F7FF] p-2">
                    <span className="flex h-7 w-7 shrink-0 flex-col items-center justify-center rounded-[7px] bg-[#1677FF] text-white">
                      <span className="text-[8.5px] font-extrabold leading-none">18</span>
                      <span className="text-[5.5px] font-semibold leading-none mt-0.5">Okt</span>
                    </span>
                    <div className="min-w-0">
                      <p className="text-[7.8px] font-extrabold leading-tight text-[#0B1B3A]">
                        Rapat Koordinasi
                      </p>
                      <p className="mt-0.5 text-[6.5px] font-medium text-[#52607A]">
                        15.30-17.00
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2 rounded-[9px] bg-[#FFF4EC] p-2">
                    <span className="flex h-7 w-7 shrink-0 flex-col items-center justify-center rounded-[7px] bg-[#FF6A00] text-[#0B1B3A]">
                      <span className="text-[8.5px] font-extrabold leading-none">25</span>
                      <span className="text-[5.5px] font-bold leading-none mt-0.5">Okt</span>
                    </span>
                    <div className="min-w-0">
                      <p className="text-[7.8px] font-extrabold leading-tight text-[#0B1B3A]">
                        Pentas Seni Sekolah
                      </p>
                      <p className="mt-0.5 text-[6.5px] font-medium text-[#52607A]">
                        08.00-12.00
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Engsel metalik tipis */}
      <div className="relative z-10 mx-auto h-[3.5px] w-full bg-gradient-to-r from-[#1A2438] via-[#344564] to-[#1A2438]" />

      {/* Dek keyboard & trackpad pendek dan ramping dalam perspektif 3D */}
      <div className="relative z-10 w-full h-[30px]" style={{ perspective: "980px", transformStyle: "preserve-3d" }}>
        <div
          className="relative mx-auto w-[101%] -ml-[0.5%] rounded-b-[12px] bg-gradient-to-b from-[#E1E8F2] via-[#C9D4E3] to-[#AEBDD1] px-[8%] pt-[7px] pb-[8px] shadow-[inset_0_1.5px_2px_rgba(255,255,255,0.82)]"
          style={{
            transform: "rotateX(75deg)",
            transformOrigin: "top center",
            transformStyle: "preserve-3d",
          }}
        >
          {/* Cekungan keyboard ramping */}
          <div className="rounded-[5px] bg-[#161F31] p-[4px] shadow-[inset_0_1.5px_3px_rgba(0,0,0,0.48)] space-y-[2.5px]">
            {KEY_ROWS.map((count, rowIdx) => (
              <div key={`kr-${rowIdx}`} className="flex items-center gap-[2.5px]">
                {Array.from({ length: count }).map((_, kIdx) => (
                  <span
                    key={`k-${rowIdx}-${kIdx}`}
                    className={`${
                      rowIdx === 0 ? "h-[4px]" : "h-[7.5px]"
                    } flex-1 rounded-[1.5px] bg-gradient-to-b from-[#364663] to-[#232F46] shadow-[inset_0_0.5px_0_rgba(255,255,255,0.16)]`}
                  />
                ))}
              </div>
            ))}
            {/* Baris spacebar */}
            <div className="flex items-center gap-[2.5px]">
              <span className="h-[7.5px] w-[10%] rounded-[1.5px] bg-[#28354D]" />
              <span className="h-[7.5px] w-[10%] rounded-[1.5px] bg-[#28354D]" />
              <span className="h-[7.5px] flex-1 rounded-[1.5px] bg-gradient-to-b from-[#374765] to-[#25324B] shadow-[inset_0_0.5px_0_rgba(255,255,255,0.18)]" />
              <span className="h-[7.5px] w-[10%] rounded-[1.5px] bg-[#28354D]" />
              <span className="h-[7.5px] w-[10%] rounded-[1.5px] bg-[#28354D]" />
            </div>
          </div>

          {/* Trackpad kaca pipih */}
          <div className="mx-auto mt-[6px] h-[34px] w-[34%] rounded-[5px] border border-[#96A7BE] bg-gradient-to-b from-[#D4DEE9] via-[#C3CFDE] to-[#B5C3D6] shadow-[inset_0_1px_2px_rgba(255,255,255,0.7)]" />

          {/* Bibir depan aluminium tipis */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-full h-[7.5px] rounded-b-[10px] bg-gradient-to-b from-[#EDF2F8] via-[#C4D0E1] to-[#8C9DB5] shadow-[0_10px_20px_-8px_rgba(11,27,58,0.42),inset_0_1px_0_rgba(255,255,255,0.92)]"
            style={{
              transform: "rotateX(-75deg)",
              transformOrigin: "top center",
            }}
          >
            {/* Lekukan buka layar (thumb notch) */}
            <span className="absolute top-0 left-1/2 -translate-x-1/2 h-[3px] w-14 rounded-b-[4px] bg-gradient-to-b from-[#8A9BB3] to-[#B4C3D6]" />
          </div>
        </div>
      </div>
    </div>
  );
}
