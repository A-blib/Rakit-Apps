"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent,
} from "react";
import Image from "next/image";
import type { GalleryTemplate } from "@/lib/api/types";
import { formatNumber, templateCategoryLabel, templateThumbnailSrc } from "@/lib/format";

const DESKTOP_PERSPECTIVE = 1350;
const DESKTOP_MAX_ANGLE_DEG = 31;
const MOBILE_MAX_ANGLE_DEG = 11;
const CURVE_MAX_Z = 152;

/**
 * Data fallback contoh saat tabel landing_templates di backend belum diisi oleh admin.
 * Memastikan landing page tidak kosong dan calon pengguna tetap bisa melihat kualitas desain template OrgSpace.
 */
const FALLBACK_TEMPLATES: GalleryTemplate[] = [
  {
    id: "01111111-1111-1111-1111-111111111111",
    name: "Pramuka Tunas Rimba",
    category: "pramuka",
    thumbnailUrl: null,
    creatorName: "Kwartir Ranting",
    downloads: 148,
    publishedAt: "2026-10-25T10:00:00Z",
    contentTags: ["Profil", "Struktur", "Agenda", "Galeri"],
    previewUrl: "https://orgspace-hosting.my.id/demo/01111111-1111-1111-1111-111111111111/",
  },
  {
    id: "993d9fb6-e22a-4c27-9ee6-dac16d900bba",
    name: "Soundwave Collective",
    category: "seni_olahraga",
    thumbnailUrl: null,
    creatorName: "Echelon Studio",
    downloads: 112,
    publishedAt: "2026-10-26T12:00:00Z",
    contentTags: ["Profil", "Karya", "Kegiatan", "Kontak"],
    previewUrl: "https://orgspace-hosting.my.id/demo/993d9fb6-e22a-4c27-9ee6-dac16d900bba/",
  },
  {
    id: "41899727-2a08-470e-80d1-1e3beaf8da71",
    name: "OSIS & MPK Smansa",
    category: "osis_mpk",
    thumbnailUrl: null,
    creatorName: "Tim Kreatif",
    downloads: 235,
    publishedAt: "2026-10-27T08:00:00Z",
    contentTags: ["Profil", "Proker", "Aspirasi", "Struktur"],
    previewUrl: "https://orgspace-hosting.my.id/demo/41899727-2a08-470e-80d1-1e3beaf8da71/",
  },
  {
    id: "55555555-5555-5555-5555-555555555555",
    name: "BEM Universitas Sinergi",
    category: "bem_dema_dpm",
    thumbnailUrl: null,
    creatorName: "Kementerian Kominfo",
    downloads: 189,
    publishedAt: "2026-10-28T09:00:00Z",
    contentTags: ["Visi-Misi", "Kabinet", "Proker", "Aspirasi"],
    previewUrl: "https://orgspace-hosting.my.id/demo/55555555-5555-5555-5555-555555555555/",
  },
  {
    id: "66666666-6666-6666-6666-666666666666",
    name: "Himpunan Mahasiswa Informatika",
    category: "himpunan",
    thumbnailUrl: null,
    creatorName: "Divisi Medkraf",
    downloads: 142,
    publishedAt: "2026-10-29T11:00:00Z",
    contentTags: ["Profil", "Divisi", "Tutorial", "Event"],
    previewUrl: "https://orgspace-hosting.my.id/demo/66666666-6666-6666-6666-666666666666/",
  },
  {
    id: "77777777-7777-7777-7777-777777777777",
    name: "Pers Mahasiswa & Media Kampus",
    category: "jurnalistik_media",
    thumbnailUrl: null,
    creatorName: "Redaksi Kampus",
    downloads: 98,
    publishedAt: "2026-10-30T14:00:00Z",
    contentTags: ["Berita", "Opini", "Majalah", "Redaksi"],
    previewUrl: "https://orgspace-hosting.my.id/demo/77777777-7777-7777-7777-777777777777/",
  },
  {
    id: "88888888-8888-8888-8888-888888888888",
    name: "Relawan Bumi Lestari",
    category: "seni_olahraga",
    thumbnailUrl: null,
    creatorName: "Komunitas Hijau",
    downloads: 124,
    publishedAt: "2026-10-31T08:30:00Z",
    contentTags: ["Aksi", "Volunter", "Donasi", "Dokumentasi"],
    previewUrl: "https://orgspace-hosting.my.id/demo/88888888-8888-8888-8888-888888888888/",
  },
  {
    id: "99999999-9999-9999-9999-999999999999",
    name: "Paskibra Satya Bhakti",
    category: "pramuka",
    thumbnailUrl: null,
    creatorName: "Korps Paskibra",
    downloads: 87,
    publishedAt: "2026-11-01T10:00:00Z",
    contentTags: ["Profil", "Pasukan", "Prestasi", "Agenda"],
    previewUrl: "https://orgspace-hosting.my.id/demo/99999999-9999-9999-9999-999999999999/",
  },
];

type ThemeKey =
  | "pramuka"
  | "music"
  | "osis"
  | "bem"
  | "informatika"
  | "press"
  | "volunteers"
  | "paskibra"
  | "default";

interface CategoryTheme {
  key: ThemeKey;
  outlineClass: string;
  badgeClass: string;
  accentHex: string;
  shadowClass: string;
}

const THEME_STYLES: Record<ThemeKey, CategoryTheme> = {
  pramuka: {
    key: "pramuka",
    outlineClass: "ring-emerald-500/35 dark:ring-emerald-400/40 hover:ring-emerald-500/70",
    badgeClass:
      "bg-emerald-50 text-emerald-800 border-emerald-200/90 dark:bg-emerald-950/70 dark:text-emerald-200 dark:border-emerald-700/70",
    accentHex: "#10B981",
    shadowClass: "shadow-[0_18px_36px_-18px_rgba(16,185,129,0.28)] dark:shadow-[0_20px_40px_-18px_rgba(0,0,0,0.65)]",
  },
  music: {
    key: "music",
    outlineClass: "ring-purple-500/35 dark:ring-purple-400/40 hover:ring-purple-500/70",
    badgeClass:
      "bg-purple-50 text-purple-800 border-purple-200/90 dark:bg-purple-950/70 dark:text-purple-200 dark:border-purple-700/70",
    accentHex: "#8B5CF6",
    shadowClass: "shadow-[0_18px_36px_-18px_rgba(139,92,246,0.28)] dark:shadow-[0_20px_40px_-18px_rgba(0,0,0,0.65)]",
  },
  osis: {
    key: "osis",
    outlineClass: "ring-blue-500/35 dark:ring-sky-400/40 hover:ring-blue-500/70",
    badgeClass:
      "bg-blue-50 text-blue-800 border-blue-200/90 dark:bg-blue-950/70 dark:text-sky-200 dark:border-blue-700/70",
    accentHex: "#2563EB",
    shadowClass: "shadow-[0_18px_36px_-18px_rgba(37,99,235,0.28)] dark:shadow-[0_20px_40px_-18px_rgba(0,0,0,0.65)]",
  },
  bem: {
    key: "bem",
    outlineClass: "ring-indigo-500/35 dark:ring-indigo-400/40 hover:ring-indigo-500/70",
    badgeClass:
      "bg-indigo-50 text-indigo-800 border-indigo-200/90 dark:bg-indigo-950/70 dark:text-indigo-200 dark:border-indigo-700/70",
    accentHex: "#4F46E5",
    shadowClass: "shadow-[0_18px_36px_-18px_rgba(79,70,229,0.28)] dark:shadow-[0_20px_40px_-18px_rgba(0,0,0,0.65)]",
  },
  informatika: {
    key: "informatika",
    outlineClass: "ring-cyan-500/40 dark:ring-cyan-400/45 hover:ring-cyan-500/75",
    badgeClass:
      "bg-cyan-50 text-cyan-800 border-cyan-200/90 dark:bg-cyan-950/70 dark:text-cyan-200 dark:border-cyan-700/70",
    accentHex: "#0891B2",
    shadowClass: "shadow-[0_18px_36px_-18px_rgba(8,145,178,0.3)] dark:shadow-[0_20px_40px_-18px_rgba(0,0,0,0.65)]",
  },
  press: {
    key: "press",
    outlineClass: "ring-amber-500/40 dark:ring-amber-400/45 hover:ring-amber-500/75",
    badgeClass:
      "bg-amber-50 text-amber-800 border-amber-200/90 dark:bg-amber-950/70 dark:text-amber-200 dark:border-amber-700/70",
    accentHex: "#D97706",
    shadowClass: "shadow-[0_18px_36px_-18px_rgba(217,119,6,0.28)] dark:shadow-[0_20px_40px_-18px_rgba(0,0,0,0.65)]",
  },
  volunteers: {
    key: "volunteers",
    outlineClass: "ring-teal-500/40 dark:ring-teal-400/45 hover:ring-teal-500/75",
    badgeClass:
      "bg-teal-50 text-teal-800 border-teal-200/90 dark:bg-teal-950/70 dark:text-teal-200 dark:border-teal-700/70",
    accentHex: "#0D9488",
    shadowClass: "shadow-[0_18px_36px_-18px_rgba(13,148,136,0.28)] dark:shadow-[0_20px_40px_-18px_rgba(0,0,0,0.65)]",
  },
  paskibra: {
    key: "paskibra",
    outlineClass: "ring-red-500/35 dark:ring-red-400/45 hover:ring-red-500/70",
    badgeClass:
      "bg-red-50 text-red-800 border-red-200/90 dark:bg-red-950/70 dark:text-red-200 dark:border-red-700/70",
    accentHex: "#DC2626",
    shadowClass: "shadow-[0_18px_36px_-18px_rgba(220,38,38,0.26)] dark:shadow-[0_20px_40px_-18px_rgba(0,0,0,0.65)]",
  },
  default: {
    key: "default",
    outlineClass: "ring-blue-500/30 dark:ring-sky-400/35 hover:ring-blue-500/65",
    badgeClass:
      "bg-blue-50 text-blue-800 border-blue-200/90 dark:bg-blue-950/70 dark:text-sky-200 dark:border-blue-700/70",
    accentHex: "#1677FF",
    shadowClass: "shadow-[0_18px_36px_-18px_rgba(22,119,255,0.24)] dark:shadow-[0_20px_40px_-18px_rgba(0,0,0,0.65)]",
  },
};

/**
 * Memilih tema visual & ilustrasi mini-website berdasarkan kategori dan nama template.
 * Kategori yang tidak dikenal selalu jatuh ke tema biru default.
 */
function resolveTemplateTheme(template: GalleryTemplate): CategoryTheme {
  const name = (template.name ?? "").toLowerCase();
  const cat = (template.category ?? "").toLowerCase();

  // Cocokkan nama spesifik agar kedelapan template contoh tampil dengan ilustrasinya masing-masing
  if (name.includes("paskibra") || cat === "paskibra") return THEME_STYLES.paskibra;
  if (name.includes("relawan") || name.includes("bumi") || name.includes("lestari") || name.includes("volunteer")) {
    return THEME_STYLES.volunteers;
  }
  if (name.includes("soundwave") || name.includes("musik") || name.includes("music") || cat === "seni_olahraga") {
    return THEME_STYLES.music;
  }
  if (name.includes("pramuka") || cat === "pramuka") return THEME_STYLES.pramuka;
  if (name.includes("osis") || name.includes("mpk") || cat === "osis_mpk") return THEME_STYLES.osis;
  if (name.includes("bem") || name.includes("dema") || cat === "bem_dema_dpm") return THEME_STYLES.bem;
  if (name.includes("informatika") || name.includes("coding") || name.includes("tech") || cat === "himpunan") {
    return THEME_STYLES.informatika;
  }
  if (name.includes("pers") || name.includes("media") || name.includes("jurnal") || cat === "jurnalistik_media") {
    return THEME_STYLES.press;
  }
  return THEME_STYLES.default;
}

function makeSlug(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "template"
  );
}

/**
 * Ilustrasi mini website lengkap per tema saat thumbnailUrl kosong atau gagal dimuat.
 * Dibuat lebih tinggi dari bingkai preview (~155%) agar menggulir perlahan saat di-hover/fokus.
 */
function MiniSiteIllustration({ theme, name }: { theme: ThemeKey; name: string }) {
  const shortTitle = name.split(" ").slice(0, 2).join(" ");

  if (theme === "pramuka") {
    return (
      <div className="w-full min-h-[155%] flex flex-col bg-[#F3FAF6]">
        <svg viewBox="0 0 260 155" className="w-full shrink-0 block" aria-hidden="true">
          <defs>
            <linearGradient id="skyPramuka" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0C3B2E" />
              <stop offset="55%" stopColor="#1E6B52" />
              <stop offset="100%" stopColor="#86EFAC" />
            </linearGradient>
          </defs>
          <rect width="260" height="155" fill="url(#skyPramuka)" />
          <circle cx="204" cy="36" r="18" fill="#FEF08A" opacity="0.92" />
          <circle cx="42" cy="24" r="1.8" fill="#FFFFFF" opacity="0.85" />
          <circle cx="96" cy="18" r="1.4" fill="#FFFFFF" opacity="0.7" />
          <circle cx="152" cy="28" r="1.6" fill="#FFFFFF" opacity="0.8" />
          {/* Bukit & pepohonan pinus */}
          <path d="M0 112 Q65 78 130 105 T260 94 L260 155 L0 155 Z" fill="#14532D" />
          <path d="M0 124 Q80 96 165 120 T260 112 L260 155 L0 155 Z" fill="#166534" />
          <polygon points="34,122 46,84 58,122" fill="#064E3B" />
          <polygon points="52,126 62,94 72,126" fill="#052E16" />
          <polygon points="196,118 208,78 220,118" fill="#064E3B" />
          <polygon points="218,124 232,88 246,124" fill="#052E16" />
          {/* Tenda pramuka & api unggun */}
          <polygon points="94,132 132,86 170,132" fill="#F59E0B" />
          <polygon points="132,86 170,132 150,132" fill="#D97706" />
          <polygon points="122,132 132,106 142,132" fill="#451A03" />
          <rect x="0" y="132" width="260" height="23" fill="#065F46" />
          <ellipse cx="188" cy="136" rx="12" ry="4" fill="#78350F" />
          <path d="M188 122 C180 130 183 136 188 136 C193 136 196 130 188 122 Z" fill="#F97316" />
          <path d="M188 127 C185 131 186 135 188 135 C190 135 191 131 188 127 Z" fill="#FDE047" />
          <rect x="14" y="12" width="52" height="14" rx="7" fill="rgba(255,255,255,0.22)" />
          <text x="40" y="22" textAnchor="middle" fontSize="8" fontWeight="700" fill="#FFFFFF">PRAMUKA</text>
        </svg>
        <div className="p-3 space-y-2.5 flex-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold text-[#064E3B]">{shortTitle}</span>
            <span className="rounded-full bg-[#10B981] px-2 py-0.5 text-[9px] font-bold text-white">Gabung</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-lg bg-white p-2 border border-emerald-200/80">
              <div className="text-[10px] font-bold text-emerald-800">Perkemahan</div>
              <div className="text-[9px] text-emerald-600/90 mt-0.5">Jambore &amp; Latihan</div>
            </div>
            <div className="rounded-lg bg-white p-2 border border-emerald-200/80">
              <div className="text-[10px] font-bold text-emerald-800">Struktur</div>
              <div className="text-[9px] text-emerald-600/90 mt-0.5">Dewan Ambalan</div>
            </div>
          </div>
          <div className="rounded-lg bg-[#DCFCE7] p-2 border border-emerald-300/60">
            <div className="text-[10px] font-bold text-emerald-900">Agenda Terdekat</div>
            <div className="text-[9px] text-emerald-700 mt-0.5">Pelantikan Bantara &amp; Bakti Alam</div>
          </div>
        </div>
      </div>
    );
  }

  if (theme === "music") {
    return (
      <div className="w-full min-h-[155%] flex flex-col bg-[#160B2E]">
        <svg viewBox="0 0 260 155" className="w-full shrink-0 block" aria-hidden="true">
          <defs>
            <linearGradient id="skyMusic" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1E1B4B" />
              <stop offset="50%" stopColor="#581C87" />
              <stop offset="100%" stopColor="#9D174D" />
            </linearGradient>
          </defs>
          <rect width="260" height="155" fill="url(#skyMusic)" />
          {/* Sorot lampu panggung */}
          <polygon points="48,0 10,155 102,155" fill="#C084FC" opacity="0.16" />
          <polygon points="212,0 158,155 250,155" fill="#F472B6" opacity="0.16" />
          <polygon points="130,0 84,155 176,155" fill="#38BDF8" opacity="0.14" />
          {/* Gelombang suara */}
          <path d="M0 96 Q24 58 48 96 T96 96 T144 96 T192 96 T240 96 L260 96" fill="none" stroke="#E879F9" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M0 96 Q20 72 40 96 T80 96 T120 96 T160 96 T200 96 T240 96 T260 96" fill="none" stroke="#38BDF8" strokeWidth="2.2" opacity="0.85" />
          {/* Batang equalizer */}
          {[32, 46, 60, 74, 88, 102, 116, 130, 144, 158, 172, 186, 200, 214, 228].map((x, idx) => {
            const h = [18, 30, 44, 28, 52, 36, 58, 42, 34, 48, 26, 38, 22, 32, 16][idx];
            return (
              <rect
                key={x}
                x={x - 3}
                y={132 - h}
                width="6"
                height={h}
                rx="3"
                fill={idx % 2 === 0 ? "#F472B6" : "#A78BFA"}
                opacity="0.9"
              />
            );
          })}
          {/* Lantai panggung */}
          <rect x="0" y="132" width="260" height="23" fill="#0F0720" />
          <rect x="14" y="12" width="46" height="14" rx="7" fill="rgba(255,255,255,0.18)" />
          <text x="37" y="22" textAnchor="middle" fontSize="8" fontWeight="700" fill="#FDE68A">LIVE</text>
        </svg>
        <div className="p-3 space-y-2.5 flex-1 text-white">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold text-purple-100">{shortTitle}</span>
            <span className="rounded-full bg-[#A855F7] px-2 py-0.5 text-[9px] font-bold text-white">Tiket</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-lg bg-white/10 p-2 border border-purple-400/25">
              <div className="text-[10px] font-bold text-purple-100">Rilisan Baru</div>
              <div className="text-[9px] text-purple-300 mt-0.5">Sesi Akustik Vol. 3</div>
            </div>
            <div className="rounded-lg bg-white/10 p-2 border border-pink-400/25">
              <div className="text-[10px] font-bold text-pink-100">Jadwal Gig</div>
              <div className="text-[9px] text-pink-200 mt-0.5">Pentas Seni Sabtu</div>
            </div>
          </div>
          <div className="rounded-lg bg-purple-500/20 p-2 border border-purple-400/30">
            <div className="text-[10px] font-bold text-white">Studio &amp; Kolaborasi</div>
            <div className="text-[9px] text-purple-200 mt-0.5">Terbuka untuk musisi kampus</div>
          </div>
        </div>
      </div>
    );
  }

  if (theme === "osis") {
    return (
      <div className="w-full min-h-[155%] flex flex-col bg-[#F0F7FF]">
        <svg viewBox="0 0 260 155" className="w-full shrink-0 block" aria-hidden="true">
          <defs>
            <linearGradient id="skyOsis" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1D4ED8" />
              <stop offset="65%" stopColor="#60A5FA" />
              <stop offset="100%" stopColor="#DBEAFE" />
            </linearGradient>
          </defs>
          <rect width="260" height="155" fill="url(#skyOsis)" />
          <circle cx="216" cy="34" r="16" fill="#FEF08A" />
          {/* Awan */}
          <ellipse cx="64" cy="34" rx="22" ry="9" fill="#FFFFFF" opacity="0.85" />
          <ellipse cx="82" cy="32" rx="14" ry="8" fill="#FFFFFF" opacity="0.85" />
          {/* Gedung sekolah */}
          <rect x="38" y="76" width="184" height="58" rx="2" fill="#FFFFFF" />
          <polygon points="28,78 130,44 232,78" fill="#1E40AF" />
          <rect x="110" y="54" width="40" height="80" fill="#EFF6FF" />
          <circle cx="130" cy="70" r="10" fill="#FFFFFF" stroke="#1E40AF" strokeWidth="2.5" />
          <line x1="130" y1="70" x2="130" y2="64" stroke="#1E40AF" strokeWidth="2" />
          <line x1="130" y1="70" x2="135" y2="70" stroke="#1E40AF" strokeWidth="2" />
          {/* Jendela sekolah */}
          {[50, 70, 90, 158, 178, 198].map((x) => (
            <rect key={x} x={x} y="90" width="12" height="16" rx="2" fill="#93C5FD" />
          ))}
          <rect x="120" y="106" width="20" height="28" rx="2" fill="#1D4ED8" />
          {/* Pohon halaman */}
          <circle cx="24" cy="112" r="14" fill="#16A34A" />
          <rect x="22" y="122" width="4" height="12" fill="#78350F" />
          <circle cx="236" cy="112" r="14" fill="#15803D" />
          <rect x="234" y="122" width="4" height="12" fill="#78350F" />
          <rect x="0" y="134" width="260" height="21" fill="#1E3A8A" />
          <rect x="14" y="12" width="48" height="14" rx="7" fill="rgba(255,255,255,0.28)" />
          <text x="38" y="22" textAnchor="middle" fontSize="8" fontWeight="700" fill="#FFFFFF">OSIS</text>
        </svg>
        <div className="p-3 space-y-2.5 flex-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold text-[#1E3A8A]">{shortTitle}</span>
            <span className="rounded-full bg-[#2563EB] px-2 py-0.5 text-[9px] font-bold text-white">Aspirasi</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-lg bg-white p-2 border border-blue-200/90">
              <div className="text-[10px] font-bold text-blue-900">Proker Aktif</div>
              <div className="text-[9px] text-blue-700 mt-0.5">Classmeet &amp; LDKS</div>
            </div>
            <div className="rounded-lg bg-white p-2 border border-blue-200/90">
              <div className="text-[10px] font-bold text-blue-900">MPK</div>
              <div className="text-[9px] text-blue-700 mt-0.5">Kotak Aspirasi Siswa</div>
            </div>
          </div>
          <div className="rounded-lg bg-[#DBEAFE] p-2 border border-blue-300/70">
            <div className="text-[10px] font-bold text-blue-950">Pengumuman Sekolah</div>
            <div className="text-[9px] text-blue-800 mt-0.5">Pendaftaran panitia dibuka</div>
          </div>
        </div>
      </div>
    );
  }

  if (theme === "bem") {
    return (
      <div className="w-full min-h-[155%] flex flex-col bg-[#EEF2FF]">
        <svg viewBox="0 0 260 155" className="w-full shrink-0 block" aria-hidden="true">
          <defs>
            <linearGradient id="skyBem" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1E1B4B" />
              <stop offset="55%" stopColor="#3730A3" />
              <stop offset="100%" stopColor="#818CF8" />
            </linearGradient>
          </defs>
          <rect width="260" height="155" fill="url(#skyBem)" />
          {/* Kubah dan pilar kampus */}
          <path d="M90 76 A40 34 0 0 1 170 76 Z" fill="#C7D2FE" />
          <rect x="44" y="80" width="172" height="50" fill="#FFFFFF" />
          <polygon points="34,82 130,62 226,82" fill="#312E81" />
          {[62, 86, 110, 144, 168, 192].map((x) => (
            <rect key={x} x={x} y="84" width="10" height="44" fill="#E0E7FF" />
          ))}
          <rect x="122" y="102" width="16" height="28" fill="#312E81" />
          {/* Tangga plaza kampus */}
          <rect x="28" y="128" width="204" height="6" fill="#C7D2FE" />
          <rect x="16" y="134" width="228" height="21" fill="#1E1B4B" />
          <circle cx="30" cy="122" r="10" fill="#34D399" opacity="0.85" />
          <circle cx="230" cy="122" r="10" fill="#34D399" opacity="0.85" />
          <rect x="14" y="12" width="44" height="14" rx="7" fill="rgba(255,255,255,0.22)" />
          <text x="36" y="22" textAnchor="middle" fontSize="8" fontWeight="700" fill="#FFFFFF">BEM</text>
        </svg>
        <div className="p-3 space-y-2.5 flex-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold text-[#1E1B4B]">{shortTitle}</span>
            <span className="rounded-full bg-[#4F46E5] px-2 py-0.5 text-[9px] font-bold text-white">Kabinet</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-lg bg-white p-2 border border-indigo-200">
              <div className="text-[10px] font-bold text-indigo-900">Visi &amp; Misi</div>
              <div className="text-[9px] text-indigo-700 mt-0.5">Gerak Bersama Kampus</div>
            </div>
            <div className="rounded-lg bg-white p-2 border border-indigo-200">
              <div className="text-[10px] font-bold text-indigo-900">Kementerian</div>
              <div className="text-[9px] text-indigo-700 mt-0.5">8 Biro &amp; Divisi</div>
            </div>
          </div>
          <div className="rounded-lg bg-[#E0E7FF] p-2 border border-indigo-300/70">
            <div className="text-[10px] font-bold text-indigo-950">Advokasi Mahasiswa</div>
            <div className="text-[9px] text-indigo-800 mt-0.5">Kanal layanan &amp; beasiswa</div>
          </div>
        </div>
      </div>
    );
  }

  if (theme === "informatika") {
    return (
      <div className="w-full min-h-[155%] flex flex-col bg-[#061826]">
        <svg viewBox="0 0 260 155" className="w-full shrink-0 block" aria-hidden="true">
          <rect width="260" height="155" fill="#071E2E" />
          {/* Jalur sirkuit */}
          <g stroke="#06B6D4" strokeWidth="1.5" opacity="0.45" fill="none">
            <path d="M0 32 H48 L64 48 H108" />
            <path d="M0 112 H36 L52 96 H82" />
            <path d="M260 36 H210 L194 52 H166" />
            <path d="M260 120 H218 L202 104 H178" />
            <path d="M130 0 V26" />
          </g>
          <g fill="#22D3EE">
            <circle cx="108" cy="48" r="3" />
            <circle cx="82" cy="96" r="3" />
            <circle cx="166" cy="52" r="3" />
            <circle cx="178" cy="104" r="3" />
            <circle cx="130" cy="26" r="3" />
          </g>
          {/* Jendela editor kode */}
          <rect x="34" y="40" width="192" height="92" rx="10" fill="#0B2A40" stroke="#22D3EE" strokeWidth="1.5" />
          <circle cx="48" cy="54" r="3.5" fill="#FB7185" />
          <circle cx="60" cy="54" r="3.5" fill="#FBBF24" />
          <circle cx="72" cy="54" r="3.5" fill="#34D399" />
          <text x="48" y="76" fontFamily="monospace" fontSize="9.5" fill="#38BDF8">const himpunan = &#123;</text>
          <text x="58" y="92" fontFamily="monospace" fontSize="9.5" fill="#A5F3FC">nama: &quot;HMIF&quot;,</text>
          <text x="58" y="108" fontFamily="monospace" fontSize="9.5" fill="#6EE7B7">status: &quot;open&quot;</text>
          <text x="48" y="122" fontFamily="monospace" fontSize="9.5" fill="#38BDF8">&#125;;</text>
          <rect x="14" y="12" width="44" height="14" rx="7" fill="rgba(6,182,212,0.22)" />
          <text x="36" y="22" textAnchor="middle" fontSize="8" fontWeight="700" fill="#67E8F9">CODE</text>
        </svg>
        <div className="p-3 space-y-2.5 flex-1 text-white">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold text-cyan-100">{shortTitle}</span>
            <span className="rounded-full bg-[#06B6D4] px-2 py-0.5 text-[9px] font-bold text-[#06202F]">Bootcamp</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-lg bg-[#0B2A40] p-2 border border-cyan-500/35">
              <div className="text-[10px] font-bold text-cyan-100">Workshop</div>
              <div className="text-[9px] text-cyan-300 mt-0.5">Web &amp; AI Study Jam</div>
            </div>
            <div className="rounded-lg bg-[#0B2A40] p-2 border border-cyan-500/35">
              <div className="text-[10px] font-bold text-cyan-100">Repository</div>
              <div className="text-[9px] text-cyan-300 mt-0.5">Modul &amp; Arsip Soal</div>
            </div>
          </div>
          <div className="rounded-lg bg-cyan-500/15 p-2 border border-cyan-400/35">
            <div className="text-[10px] font-bold text-cyan-50">Hackathon Tahunan</div>
            <div className="text-[9px] text-cyan-200 mt-0.5">Pendaftaran tim dibuka</div>
          </div>
        </div>
      </div>
    );
  }

  if (theme === "press") {
    return (
      <div className="w-full min-h-[155%] flex flex-col bg-[#FFFBEB]">
        <svg viewBox="0 0 260 155" className="w-full shrink-0 block" aria-hidden="true">
          <rect width="260" height="155" fill="#FEF3C7" />
          {/* Lembar koran */}
          <rect x="20" y="24" width="144" height="114" rx="6" fill="#FFFFFF" stroke="#D97706" strokeWidth="1.5" />
          <rect x="30" y="34" width="124" height="16" rx="2" fill="#92400E" />
          <text x="92" y="45" textAnchor="middle" fontSize="9" fontWeight="800" fill="#FEF3C7">SUARA KAMPUS</text>
          <rect x="30" y="58" width="60" height="36" rx="3" fill="#FDE68A" />
          <rect x="96" y="58" width="58" height="7" rx="2" fill="#78350F" />
          <rect x="96" y="70" width="52" height="5" rx="2" fill="#B45309" opacity="0.7" />
          <rect x="96" y="80" width="46" height="5" rx="2" fill="#B45309" opacity="0.55" />
          <rect x="30" y="102" width="124" height="5" rx="2" fill="#92400E" opacity="0.6" />
          <rect x="30" y="112" width="110" height="5" rx="2" fill="#92400E" opacity="0.4" />
          <rect x="30" y="122" width="90" height="5" rx="2" fill="#92400E" opacity="0.3" />
          {/* Ilustrasi kamera */}
          <rect x="150" y="72" width="88" height="58" rx="10" fill="#1F2937" />
          <rect x="172" y="62" width="32" height="12" rx="4" fill="#374151" />
          <circle cx="194" cy="101" r="20" fill="#F59E0B" />
          <circle cx="194" cy="101" r="14" fill="#0F172A" />
          <circle cx="190" cy="96" r="4" fill="#E0F2FE" opacity="0.85" />
          <circle cx="222" cy="84" r="4" fill="#EF4444" />
          <rect x="14" y="8" width="48" height="13" rx="6.5" fill="#B45309" />
          <text x="38" y="17.5" textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#FFFFFF">PERS</text>
        </svg>
        <div className="p-3 space-y-2.5 flex-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold text-[#78350F]">{shortTitle}</span>
            <span className="rounded-full bg-[#D97706] px-2 py-0.5 text-[9px] font-bold text-white">Redaksi</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-lg bg-white p-2 border border-amber-200">
              <div className="text-[10px] font-bold text-amber-900">Liputan</div>
              <div className="text-[9px] text-amber-700 mt-0.5">Berita &amp; Investigasi</div>
            </div>
            <div className="rounded-lg bg-white p-2 border border-amber-200">
              <div className="text-[10px] font-bold text-amber-900">Buletin</div>
              <div className="text-[9px] text-amber-700 mt-0.5">Edisi Cetak &amp; PDF</div>
            </div>
          </div>
          <div className="rounded-lg bg-[#FDE68A]/70 p-2 border border-amber-300">
            <div className="text-[10px] font-bold text-amber-950">Kirim Tulisan Opini</div>
            <div className="text-[9px] text-amber-900 mt-0.5">Ruang suara mahasiswa</div>
          </div>
        </div>
      </div>
    );
  }

  if (theme === "volunteers") {
    return (
      <div className="w-full min-h-[155%] flex flex-col bg-[#F0FDFA]">
        <svg viewBox="0 0 260 155" className="w-full shrink-0 block" aria-hidden="true">
          <defs>
            <linearGradient id="skyEco" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0F766E" />
              <stop offset="60%" stopColor="#2DD4BF" />
              <stop offset="100%" stopColor="#CCFBF1" />
            </linearGradient>
          </defs>
          <rect width="260" height="155" fill="url(#skyEco)" />
          {/* Bola bumi */}
          <circle cx="130" cy="84" r="46" fill="#0EA5E9" />
          <path d="M104 58 Q122 66 116 84 Q102 92 98 106 Q86 94 90 74 Z" fill="#22C55E" />
          <path d="M138 48 Q160 56 164 78 Q152 88 142 82 Q132 70 138 48 Z" fill="#16A34A" />
          <path d="M136 96 Q152 100 156 116 Q142 126 128 118 Q128 104 136 96 Z" fill="#22C55E" />
          <circle cx="130" cy="84" r="46" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="2.5" />
          {/* Daun di sekitar bumi */}
          <path d="M84 114 C62 106 54 88 62 72 C76 76 88 92 84 114 Z" fill="#15803D" />
          <path d="M176 114 C198 106 206 88 198 72 C184 76 172 92 176 114 Z" fill="#16A34A" />
          <path d="M74 118 C64 118 52 128 48 140 C66 142 78 134 74 118 Z" fill="#4ADE80" />
          <path d="M186 118 C196 118 208 128 212 140 C194 142 182 134 186 118 Z" fill="#4ADE80" />
          <rect x="14" y="12" width="56" height="14" rx="7" fill="rgba(255,255,255,0.28)" />
          <text x="42" y="22" textAnchor="middle" fontSize="8" fontWeight="700" fill="#FFFFFF">RELAWAN</text>
        </svg>
        <div className="p-3 space-y-2.5 flex-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold text-[#115E59]">{shortTitle}</span>
            <span className="rounded-full bg-[#0D9488] px-2 py-0.5 text-[9px] font-bold text-white">Donasi</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-lg bg-white p-2 border border-teal-200">
              <div className="text-[10px] font-bold text-teal-900">Aksi Hijau</div>
              <div className="text-[9px] text-teal-700 mt-0.5">Tanam 1.000 Pohon</div>
            </div>
            <div className="rounded-lg bg-white p-2 border border-teal-200">
              <div className="text-[10px] font-bold text-teal-900">Relawan</div>
              <div className="text-[9px] text-teal-700 mt-0.5">Buka Rekrutmen</div>
            </div>
          </div>
          <div className="rounded-lg bg-[#CCFBF1] p-2 border border-teal-300/70">
            <div className="text-[10px] font-bold text-teal-950">Dampak Bersama</div>
            <div className="text-[9px] text-teal-800 mt-0.5">Dokumentasi kegiatan lapangan</div>
          </div>
        </div>
      </div>
    );
  }

  if (theme === "paskibra") {
    return (
      <div className="w-full min-h-[155%] flex flex-col bg-[#FEF2F2]">
        <svg viewBox="0 0 260 155" className="w-full shrink-0 block" aria-hidden="true">
          <defs>
            <linearGradient id="skyPaskibra" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1E3A8A" />
              <stop offset="58%" stopColor="#60A5FA" />
              <stop offset="100%" stopColor="#FEE2E2" />
            </linearGradient>
          </defs>
          <rect width="260" height="155" fill="url(#skyPaskibra)" />
          {/* Tiang bendera */}
          <rect x="82" y="20" width="5" height="120" rx="2" fill="#E5E7EB" />
          <circle cx="84.5" cy="18" r="5" fill="#FBBF24" />
          {/* Bendera Merah Putih berkibar */}
          <path d="M87 28 Q120 18 152 30 T210 28 L210 56 Q176 58 152 56 T87 54 Z" fill="#DC2626" />
          <path d="M87 54 Q120 44 152 56 T210 54 L210 82 Q176 84 152 82 T87 80 Z" fill="#FFFFFF" />
          <path d="M87 28 Q120 18 152 30 T210 28 L210 82 Q176 84 152 82 T87 80 Z" fill="none" stroke="rgba(0,0,0,0.08)" />
          {/* Lapangan upacara */}
          <rect x="0" y="132" width="260" height="23" fill="#991B1B" />
          <polygon points="70,132 84.5,120 99,132" fill="#F3F4F6" />
          <rect x="14" y="12" width="56" height="14" rx="7" fill="rgba(220,38,38,0.88)" />
          <text x="42" y="22" textAnchor="middle" fontSize="8" fontWeight="700" fill="#FFFFFF">PASKIBRA</text>
        </svg>
        <div className="p-3 space-y-2.5 flex-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold text-[#7F1D1D]">{shortTitle}</span>
            <span className="rounded-full bg-[#DC2626] px-2 py-0.5 text-[9px] font-bold text-white">Pasukan</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-lg bg-white p-2 border border-red-200">
              <div className="text-[10px] font-bold text-red-900">Prestasi</div>
              <div className="text-[9px] text-red-700 mt-0.5">Juara LKBB Provinsi</div>
            </div>
            <div className="rounded-lg bg-white p-2 border border-red-200">
              <div className="text-[10px] font-bold text-red-900">Latihan</div>
              <div className="text-[9px] text-red-700 mt-0.5">PBB &amp; Formasi</div>
            </div>
          </div>
          <div className="rounded-lg bg-[#FEE2E2] p-2 border border-red-300/70">
            <div className="text-[10px] font-bold text-red-950">Korps &amp; Purna</div>
            <div className="text-[9px] text-red-800 mt-0.5">Angkatan &amp; jadwal upacara</div>
          </div>
        </div>
      </div>
    );
  }

  // Tema biru bawaan untuk kategori tidak dikenal
  return (
    <div className="w-full min-h-[155%] flex flex-col bg-[#F0F7FF]">
      <svg viewBox="0 0 260 155" className="w-full shrink-0 block" aria-hidden="true">
        <defs>
          <linearGradient id="skyDefault" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0B5ED7" />
            <stop offset="60%" stopColor="#1677FF" />
            <stop offset="100%" stopColor="#93C5FD" />
          </linearGradient>
        </defs>
        <rect width="260" height="155" fill="url(#skyDefault)" />
        <circle cx="208" cy="36" r="24" fill="#FFFFFF" opacity="0.16" />
        <circle cx="52" cy="126" r="38" fill="#60A5FA" opacity="0.28" />
        <rect x="34" y="54" width="192" height="72" rx="12" fill="rgba(255,255,255,0.92)" />
        <rect x="48" y="68" width="90" height="10" rx="4" fill="#0B1E36" opacity="0.85" />
        <rect x="48" y="84" width="132" height="6" rx="3" fill="#64748B" opacity="0.45" />
        <rect x="48" y="98" width="64" height="16" rx="6" fill="#1677FF" />
        <rect x="120" y="98" width="52" height="16" rx="6" fill="#E0F2FE" />
        <rect x="14" y="12" width="60" height="14" rx="7" fill="rgba(255,255,255,0.24)" />
        <text x="44" y="22" textAnchor="middle" fontSize="8" fontWeight="700" fill="#FFFFFF">ORGSPACE</text>
      </svg>
      <div className="p-3 space-y-2.5 flex-1">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-extrabold text-[#0B1E36]">{shortTitle}</span>
          <span className="rounded-full bg-[#1677FF] px-2 py-0.5 text-[9px] font-bold text-white">Profil</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-lg bg-white p-2 border border-blue-200/80">
            <div className="text-[10px] font-bold text-blue-900">Tentang Kami</div>
            <div className="text-[9px] text-blue-700 mt-0.5">Profil Organisasi</div>
          </div>
          <div className="rounded-lg bg-white p-2 border border-blue-200/80">
            <div className="text-[10px] font-bold text-blue-900">Kegiatan</div>
            <div className="text-[9px] text-blue-700 mt-0.5">Agenda &amp; Galeri</div>
          </div>
        </div>
        <div className="rounded-lg bg-[#DBEAFE] p-2 border border-blue-300/60">
          <div className="text-[10px] font-bold text-blue-950">Kontak Resmi</div>
          <div className="text-[9px] text-blue-800 mt-0.5">Terhubung langsung dari HP</div>
        </div>
      </div>
    </div>
  );
}

/** Bingkai galeri tunggal dengan mini browser di atas (~60%) dan metadata + aksi di bawah. */
function TemplateGalleryCard({
  template,
  index,
  isSelected,
  entered,
  onFocusCard,
  setSlotRef,
  setCurveRef,
}: {
  template: GalleryTemplate;
  index: number;
  isSelected: boolean;
  entered: boolean;
  onFocusCard: (index: number) => void;
  setSlotRef: (el: HTMLDivElement | null) => void;
  setCurveRef: (el: HTMLDivElement | null) => void;
}) {
  const [thumbFailed, setThumbFailed] = useState(false);
  const theme = resolveTemplateTheme(template);
  const thumbnail = !thumbFailed ? templateThumbnailSrc(template) : null;
  const slug = makeSlug(template.name);
  const hasCategory = Boolean(template.category && template.category.trim().length > 0);
  const hasDownloads = typeof template.downloads === "number" && Number.isFinite(template.downloads);

  const handleFocusCapture = (e: FocusEvent<HTMLElement>) => {
    // Abaikan perpindahan fokus antar tombol di dalam kartu yang sama
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
      onFocusCard(index);
    }
  };

  return (
    <div
      ref={setSlotRef}
      style={{ transformStyle: "preserve-3d" }}
      className="shrink-0 snap-center md:snap-align-none"
    >
      {/* Layer kurva cekung berdiri sendiri di luar animasi entrance/opacity/hover agar preserve-3d tidak pernah rata */}
      <div ref={setCurveRef} className="tpl-curve-layer">
        {/* Animasi masuk ditempatkan DI DALAM kurva agar opacity < 1 tidak meratakan sudut 3D */}
        <div
          style={
            entered
              ? { animationDelay: `${Math.min(index, 12) * 180}ms` }
              : { opacity: 0, transform: "translate3d(42px, 14px, 0)" }
          }
          className={entered ? "tpl-entrance" : ""}
        >
        {/* Pembungkus dalam untuk status terpilih: scale 1.04 & opacity penuh tanpa mengganggu loop scroll */}
        <div
          className={`relative transition-[transform,opacity] duration-300 ease-out ${
            isSelected ? "z-10 scale-[1.04] opacity-100" : "z-0 scale-100 opacity-85"
          }`}
        >
          {/* Bingkai luar kategori: border 3px, jarak 8px dari kartu (-inset-[11px]), radius 26px, glow lembut */}
          <span
            aria-hidden="true"
            style={{
              borderColor: theme.accentHex,
              boxShadow: `0 0 0 1px ${theme.accentHex}26, 0 0 22px ${theme.accentHex}45, 0 0 40px ${theme.accentHex}24`,
            }}
            className={`pointer-events-none absolute -inset-[11px] rounded-[26px] border-[3px] transition-opacity duration-300 ease-out ${
              isSelected ? "opacity-100" : "opacity-0"
            }`}
          />
          <article
          onFocusCapture={handleFocusCapture}
          style={{ width: "var(--tpl-card-w)", height: "var(--tpl-card-h)" }}
          className={`tpl-frame-tilt group relative flex flex-col rounded-[20px] bg-white dark:bg-[rgba(16,28,51,0.72)] dark:backdrop-blur-md p-2 ring-1 ${theme.outlineClass} ${theme.shadowClass}`}
        >
          <div className="flex h-full w-full flex-col overflow-hidden rounded-[12px] bg-white dark:bg-[#071427]">
            {/* Atas ~60%: Pratinjau dalam mini browser */}
            <div className="relative flex flex-1 min-h-0 flex-col border-b border-slate-200/80 dark:border-[#38E1FF]/18">
              {/* Bar mini browser */}
              <div className="flex h-7 shrink-0 items-center justify-between gap-2 bg-[#F8FAFC] dark:bg-[#050F1D] px-2.5 border-b border-slate-200/70 dark:border-[#38E1FF]/18">
                <div className="flex items-center gap-1 shrink-0" aria-hidden="true">
                  <span className="size-2 rounded-full bg-[#FF5F56]" />
                  <span className="size-2 rounded-full bg-[#FFBD2E]" />
                  <span className="size-2 rounded-full bg-[#27C93F]" />
                </div>
                <div className="min-w-0 flex-1 flex items-center justify-center gap-1 rounded bg-white dark:bg-[#0B1C34] px-2 py-0.5 text-[11px] font-mono text-slate-600 dark:text-[#A9B8D4] border border-slate-200/80 dark:border-[#38E1FF]/18">
                  <svg className="size-2.5 shrink-0 text-emerald-500" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                    <path
                      fillRule="evenodd"
                      d="M10 1a4.5 4.5 0 00-4.5 4.5V9H5a2 2 0 00-2 2v6a2 2 0 002 2h10a2 2 0 002-2v-6a2 2 0 00-2-2h-.5V5.5A4.5 4.5 0 0010 1zm3 8V5.5a3 3 0 10-6 0V9h6z"
                      clipRule="evenodd"
                    />
                  </svg>
                  <span className="truncate">orgspace.app/{slug}</span>
                </div>
              </div>

              {/* Area pratinjau yang bergulir perlahan saat hover/fokus */}
              <div className="relative flex-1 min-h-0 overflow-hidden bg-[#EEF5FF] dark:bg-[#07152B]">
                {thumbnail ? (
                  <div className="relative h-full w-full tpl-thumb-pan">
                    <Image
                      src={thumbnail}
                      alt={`Pratinjau antarmuka template ${template.name}`}
                      fill
                      loading="lazy"
                      onError={() => setThumbFailed(true)}
                      sizes="(min-width: 768px) 270px, 240px"
                      className="object-cover object-top"
                    />
                  </div>
                ) : (
                  <div className="tpl-preview-pan w-full">
                    <MiniSiteIllustration theme={theme.key} name={template.name} />
                  </div>
                )}
              </div>
            </div>

            {/* Bawah ~40%: Tag kategori, judul 17px (maks 2 baris), pembuat 13px, unduhan, tombol Demo & Pakai */}
            <div className="flex shrink-0 min-h-[164px] md:min-h-[154px] flex-col justify-between p-3 bg-white dark:bg-[rgba(12,24,44,0.92)]">
              <div className="space-y-1.5">
                {(hasCategory || hasDownloads) && (
                  <div className="flex items-center justify-between gap-2">
                    {hasCategory ? (
                      <span
                        className={`inline-flex max-w-[148px] items-center truncate rounded-md border px-2 py-0.5 text-[13px] font-semibold leading-tight ${theme.badgeClass}`}
                      >
                        {templateCategoryLabel(template.category)}
                      </span>
                    ) : (
                      <span />
                    )}
                    {hasDownloads && (
                      <span
                        className="inline-flex shrink-0 items-center gap-1 text-[13px] font-semibold text-slate-600 dark:text-slate-300 leading-tight"
                        aria-label={`${formatNumber(template.downloads)} unduhan`}
                      >
                        <svg className="size-3.5 text-[#1677FF] dark:text-[#66AEFF]" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                          <path
                            fillRule="evenodd"
                            d="M10 3a.75.75 0 01.75.75v10.638l3.96-4.158a.75.75 0 111.08 1.04l-5.25 5.5a.75.75 0 01-1.08 0l-5.25-5.5a.75.75 0 111.08-1.04l3.96 4.158V3.75A.75.75 0 0110 3z"
                            clipRule="evenodd"
                          />
                        </svg>
                        {formatNumber(template.downloads)}
                      </span>
                    )}
                  </div>
                )}

                <h3 className="text-[17px] font-bold leading-[1.2] text-[#0B1E36] dark:text-white line-clamp-2 min-h-[2.4em]">
                  {template.name}
                </h3>

                {template.creatorName && (
                  <p className="text-[13px] leading-tight text-slate-600 dark:text-slate-300 truncate">
                    oleh {template.creatorName}
                  </p>
                )}
              </div>

              {/* Tombol Demo & Pakai berdampingan, tetap mudah diklik saat hover */}
              <div className="mt-2.5 flex items-center gap-2">
                {template.previewUrl ? (
                  <a
                    href={template.previewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Lihat demo template ${template.name}`}
                    className="night-btn-glow night-btn-cyan inline-flex h-11 md:h-9 flex-1 items-center justify-center gap-1 rounded-[10px] border border-slate-300/90 dark:border-[#38E1FF]/32 bg-slate-50 dark:bg-[#09182D] px-2.5 text-[13px] font-bold text-[#0B1E36] dark:text-[#F2F6FF] transition-colors hover:border-[#1677FF] hover:text-[#1677FF] dark:hover:border-[#38E1FF] dark:hover:text-[#38E1FF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1677FF]"
                  >
                    <span>Demo</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    disabled
                    className="inline-flex h-11 md:h-9 flex-1 items-center justify-center rounded-[10px] border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 px-2.5 text-[13px] font-semibold text-slate-400 cursor-not-allowed"
                  >
                    Demo
                  </button>
                )}

                <a
                  href="/downloads/orgspace.apk"
                  download="orgspace.apk"
                  aria-label={`Pakai template ${template.name} lewat aplikasi OrgSpace`}
                  className="night-btn-glow night-btn-cyan inline-flex h-11 md:h-9 flex-1 items-center justify-center gap-1 rounded-[10px] bg-[#1677FF] hover:bg-[#0B5ED7] px-2.5 text-[13px] font-bold text-white shadow-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1677FF]"
                >
                  <span>Pakai</span>
                </a>
              </div>
            </div>
          </div>
        </article>
        </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Section "Website seperti ini yang akan kamu dapatkan".
 * Galeri template bergulir menyamping dengan sticky scroll di desktop (>= 768px)
 * dan native horizontal snap di mobile atau saat prefers-reduced-motion aktif.
 */
export function FeaturedTemplates({
  templates,
  isLoading = false,
}: {
  templates: GalleryTemplate[];
  isLoading?: boolean;
}) {
  // Gunakan seluruh template dari API bila tersedia; bila kosong, fallback ke daftar statis lengkap.
  const displayTemplates = useMemo(
    () => (templates && templates.length > 0 ? templates : FALLBACK_TEMPLATES),
    [templates]
  );
  const total = displayTemplates.length;

  const sectionRef = useRef<HTMLElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const slotRefs = useRef<(HTMLDivElement | null)[]>([]);
  const curveRefs = useRef<(HTMLDivElement | null)[]>([]);

  // Cache ukuran layout: hanya diukur saat load & resize, tidak pernah di dalam loop rAF
  const layoutRef = useRef<{
    sectionTop: number;
    viewportWidth: number;
    startX: number;
    maxScrollX: number;
    slotCenters: number[];
    slotWidths: number[];
  }>({
    sectionTop: 0,
    viewportWidth: 0,
    startX: 0,
    maxScrollX: 0,
    slotCenters: [],
    slotWidths: [],
  });

  const targetXRef = useRef(0);
  const currentXRef = useRef(0);
  const lastTimeRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const isInViewRef = useRef(false);
  const activeIndexRef = useRef(0);

  const [isDesktop, setIsDesktop] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [entered, setEntered] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [metrics, setMetrics] = useState({ viewportH: 800, maxScrollX: 0 });

  const useSticky = isDesktop && !reducedMotion && !isLoading && total > 0;
  const effectiveSticky = useSticky && metrics.maxScrollX > 0;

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

  // Perbarui progress bar, counter, dan transform kurva cekung halus langsung lewat refs
  const applyVisuals = useCallback(
    (scrollX: number) => {
      const layout = layoutRef.current;
      const maxScrollX = layout.maxScrollX;
      const ratio = maxScrollX > 0 ? Math.min(1, Math.max(0, (scrollX - layout.startX) / maxScrollX)) : 0;

      if (progressBarRef.current) {
        const minScale = total > 0 ? 1 / total : 1;
        progressBarRef.current.style.transform = `scaleX(${Math.max(minScale, ratio).toFixed(4)})`;
      }

      const nextActive = total > 1 ? Math.round(ratio * (total - 1)) : 0;
      if (nextActive !== activeIndexRef.current) {
        activeIndexRef.current = nextActive;
        setActiveIndex(nextActive);
      }

      if (reducedMotion) return;

      const halfVp = layout.viewportWidth / 2;
      if (halfVp <= 0) return;

      // Kurva cekung sedang-kuat: desktop 31deg, mobile 11deg, Z +152px, perspective 1350px
      const maxAngle = isDesktop ? DESKTOP_MAX_ANGLE_DEG : MOBILE_MAX_ANGLE_DEG;
      const centers = layout.slotCenters;
      const curves = curveRefs.current;

      for (let i = 0; i < total; i++) {
        const curveEl = curves[i];
        const slotCenter = centers[i];
        if (!curveEl || slotCenter === undefined) continue;

        const rawD = (slotCenter - scrollX - halfVp) / halfVp;
        const d = rawD < -1 ? -1 : rawD > 1 ? 1 : rawD;
        const rotateY = -d * maxAngle;
        const translateZ = d * d * CURVE_MAX_Z;
        // Kompensasi ringan efek pembesaran perspektif agar kartu paling kiri/kanan tidak tampak kebesaran
        const scale = 1.04 - 0.09 * d * d;

        curveEl.style.transform = `translate3d(0, 0, ${translateZ.toFixed(2)}px) rotateY(${rotateY.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
      }
    },
    [isDesktop, reducedMotion, total]
  );

  // Animasi masuk sekali saja saat section terlihat
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || entered || reducedMotion) return;
    if (typeof IntersectionObserver === "undefined") {
      const id = window.requestAnimationFrame(() => setEntered(true));
      return () => window.cancelAnimationFrame(id);
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setEntered(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [entered, reducedMotion]);

  // Ukur ukuran viewport, track, posisi section, dan pusat setiap frame (hanya saat load & resize)
  const measureLayout = useCallback(() => {
    const sec = sectionRef.current;
    const vp = viewportRef.current;
    const track = trackRef.current;
    if (!sec || !vp || !track) return;

    const nextVpW = vp.clientWidth;
    const nextMax = Math.max(0, Math.ceil(track.scrollWidth - nextVpW));
    const slotCenters: number[] = [];
    const slotWidths: number[] = [];
    for (let i = 0; i < total; i++) {
      const slot = slotRefs.current[i];
      if (!slot) {
        slotCenters.push(0);
        slotWidths.push(0);
        continue;
      }
      const w = slot.offsetWidth;
      slotWidths.push(w);
      slotCenters.push(slot.offsetLeft + w / 2);
    }

    layoutRef.current = {
      sectionTop: sec.getBoundingClientRect().top + window.scrollY,
      viewportWidth: nextVpW,
      startX: 0,
      maxScrollX: nextMax,
      slotCenters,
      slotWidths,
    };

    setMetrics((prev) =>
      prev.viewportH === window.innerHeight && prev.maxScrollX === nextMax
        ? prev
        : { viewportH: window.innerHeight, maxScrollX: nextMax }
    );

    const clampedCurrent = Math.min(nextMax, Math.max(0, currentXRef.current));
    currentXRef.current = clampedCurrent;
    applyVisuals(clampedCurrent);
  }, [applyVisuals, total]);

  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      measureLayout();
      window.requestAnimationFrame(measureLayout);
    });
    const ro = new ResizeObserver(measureLayout);
    if (viewportRef.current) ro.observe(viewportRef.current);
    if (trackRef.current) ro.observe(trackRef.current);
    window.addEventListener("resize", measureLayout, { passive: true });
    window.addEventListener("load", measureLayout, { passive: true });
    // Hitung ulang kurva setelah font dan perubahan tema (light/dark)
    document.fonts?.ready?.then(() => measureLayout()).catch(() => {});
    const onThemeChange = () => window.requestAnimationFrame(measureLayout);
    window.addEventListener("orgspace_theme_change", onThemeChange);
    const themeObserver = new MutationObserver(onThemeChange);
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-theme"] });
    return () => {
      window.cancelAnimationFrame(id);
      ro.disconnect();
      themeObserver.disconnect();
      window.removeEventListener("resize", measureLayout);
      window.removeEventListener("load", measureLayout);
      window.removeEventListener("orgspace_theme_change", onThemeChange);
    };
  }, [displayTemplates.length, isDesktop, reducedMotion, measureLayout]);

  // Satu loop requestAnimationFrame untuk smooth scroll + kurva cekung (berhenti saat idle atau di luar layar)
  useEffect(() => {
    const sec = sectionRef.current;
    const vp = viewportRef.current;

    const stopLoop = () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      lastTimeRef.current = null;
    };

    // Pada mode prefers-reduced-motion: datar tanpa smoothing dan tanpa loop rAF
    if (reducedMotion || isLoading || total === 0) {
      stopLoop();
      if (trackRef.current) trackRef.current.style.transform = "";
      for (let i = 0; i < total; i++) {
        const curveEl = curveRefs.current[i];
        if (curveEl) curveEl.style.transform = "";
      }
      currentXRef.current = 0;
      targetXRef.current = 0;

      if (!vp) return;
      const onFlatScroll = () => {
        applyVisuals(vp.scrollLeft);
      };
      onFlatScroll();
      vp.addEventListener("scroll", onFlatScroll, { passive: true });
      return () => vp.removeEventListener("scroll", onFlatScroll);
    }

    if (!effectiveSticky && trackRef.current) {
      trackRef.current.style.transform = "";
    }

    const computeTarget = () => {
      const layout = layoutRef.current;
      if (effectiveSticky) {
        const progress = Math.min(layout.maxScrollX, Math.max(0, window.scrollY - layout.sectionTop));
        return layout.startX + progress;
      }
      return vp ? Math.min(layout.maxScrollX, Math.max(0, vp.scrollLeft)) : 0;
    };

    const tick = (now: number) => {
      if (!isInViewRef.current) {
        stopLoop();
        return;
      }

      const lastTime = lastTimeRef.current;
      const dt = lastTime === null ? 1 / 60 : Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTimeRef.current = now;

      const factor = 1 - Math.exp(-8 * dt);
      const diff = targetXRef.current - currentXRef.current;

      if (Math.abs(diff) < 0.15) {
        currentXRef.current = targetXRef.current;
        rafRef.current = null;
        lastTimeRef.current = null;
      } else {
        currentXRef.current += diff * factor;
        rafRef.current = window.requestAnimationFrame(tick);
      }

      if (effectiveSticky && trackRef.current) {
        trackRef.current.style.transform = `translate3d(${(-currentXRef.current).toFixed(2)}px, 0, 0)`;
      }
      applyVisuals(currentXRef.current);
    };

    const scheduleLoop = () => {
      targetXRef.current = computeTarget();
      if (!isInViewRef.current) return;
      if (rafRef.current === null) {
        lastTimeRef.current = null;
        rafRef.current = window.requestAnimationFrame(tick);
      }
    };

    // Sinkronkan posisi awal langsung tanpa flicker
    const initialTarget = computeTarget();
    targetXRef.current = initialTarget;
    currentXRef.current = initialTarget;
    if (effectiveSticky && trackRef.current) {
      trackRef.current.style.transform = `translate3d(${(-initialTarget).toFixed(2)}px, 0, 0)`;
    }
    applyVisuals(initialTarget);

    let observer: IntersectionObserver | null = null;
    if (sec && typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        ([entry]) => {
          isInViewRef.current = entry.isIntersecting;
          if (entry.isIntersecting) {
            // Segarkan posisi section jika elemen di atasnya berubah tinggi sebelum terlihat
            layoutRef.current.sectionTop = sec.getBoundingClientRect().top + window.scrollY;
            scheduleLoop();
          } else {
            stopLoop();
          }
        },
        { rootMargin: "200px 0px" }
      );
      observer.observe(sec);
    } else {
      isInViewRef.current = true;
    }

    if (effectiveSticky) {
      window.addEventListener("scroll", scheduleLoop, { passive: true });
    } else if (vp) {
      vp.addEventListener("scroll", scheduleLoop, { passive: true });
    }

    return () => {
      observer?.disconnect();
      window.removeEventListener("scroll", scheduleLoop);
      vp?.removeEventListener("scroll", scheduleLoop);
      stopLoop();
    };
  }, [applyVisuals, effectiveSticky, isLoading, reducedMotion, total]);

  // Navigasi ke index kartu tertentu (panah UI & keyboard)
  const goToIndex = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(total - 1, index));
      if (effectiveSticky && sectionRef.current && total > 1) {
        const secTop = sectionRef.current.getBoundingClientRect().top + window.scrollY;
        const targetScrollY = secTop + (layoutRef.current.maxScrollX * clamped) / (total - 1);
        window.scrollTo({ top: targetScrollY, behavior: "smooth" });
        return;
      }
      const slot = slotRefs.current[clamped];
      if (slot) {
        slot.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "nearest", inline: "center" });
      }
      window.requestAnimationFrame(() => applyVisuals(currentXRef.current));
    },
    [applyVisuals, effectiveSticky, reducedMotion, total]
  );

  // Pastikan kartu yang menerima fokus keyboard langsung terlihat
  const handleFocusCard = useCallback(
    (index: number) => {
      const slot = slotRefs.current[index];
      const vp = viewportRef.current;
      if (!slot || !vp) return;

      if (effectiveSticky && sectionRef.current) {
        const vpW = vp.clientWidth;
        const { startX, maxScrollX } = layoutRef.current;
        const pad = 48;
        const slotLeft = slot.offsetLeft - currentXRef.current;
        const slotRight = slotLeft + slot.offsetWidth;
        if (slotLeft >= pad && slotRight <= vpW - pad) return;

        const desiredX = Math.min(
          startX + maxScrollX,
          Math.max(startX, slot.offsetLeft - (vpW - slot.offsetWidth) / 2)
        );
        const secTop = sectionRef.current.getBoundingClientRect().top + window.scrollY;
        window.scrollTo({ top: secTop + (desiredX - startX), behavior: "smooth" });
      } else {
        slot.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "nearest", inline: "center" });
      }
    },
    [effectiveSticky, reducedMotion]
  );

  // Navigasi panah keyboard saat fokus di dalam section atau section sedang sticky aktif
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      const sec = sectionRef.current;
      if (!sec) return;
      const focusInside = Boolean(target && sec.contains(target));
      const rect = sec.getBoundingClientRect();
      const stickyActive = effectiveSticky && rect.top <= 12 && rect.bottom >= window.innerHeight - 12;

      if (!focusInside && !stickyActive) return;

      e.preventDefault();
      goToIndex(activeIndexRef.current + (e.key === "ArrowRight" ? 1 : -1));
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [effectiveSticky, goToIndex]);

  const sectionHeightStyle: CSSProperties | undefined = effectiveSticky
    ? { height: `${metrics.viewportH + metrics.maxScrollX}px` }
    : undefined;

  return (
    <section
      ref={sectionRef}
      id="template-unggulan"
      style={sectionHeightStyle}
      className="tpl-size-vars relative w-full overflow-x-clip bg-gradient-to-b from-white via-[#EEF5FF] to-white dark:bg-none dark:bg-[#050F1D] text-[#0B1E36] dark:text-[#F2F6FF] scroll-mt-0 transition-colors duration-[400ms]"
      aria-labelledby="template-unggulan-heading"
      aria-busy={isLoading || undefined}
    >
      {/* Wrapper sticky 1 layar penuh di bawah navbar melayang (tanpa overflow-hidden agar preserve-3d tidak rata) */}
      <div
        className={`${
          effectiveSticky
            ? "sticky top-0 h-screen flex flex-col justify-center pt-[88px] pb-3"
            : "relative py-10 md:py-12 md:pt-[88px]"
        } w-full`}
      >
        {/* Pendar biru lembut sebagai latar tanpa garis pemisah */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute top-[10%] left-[8%] h-[340px] w-[340px] rounded-full bg-[#8CC2FF]/26 dark:bg-[#1677FF]/16 blur-3xl" />
          <div className="absolute bottom-[8%] right-[6%] h-[380px] w-[380px] rounded-full bg-[#1677FF]/10 dark:bg-[#0B5ED7]/22 blur-3xl" />
        </div>

        <div className="relative z-10 w-full flex flex-col">
          {/* Header Ringkas di Tengah — headline 36px satu baris di desktop */}
          <div
            className={`mx-auto max-w-5xl px-4 sm:px-6 text-center ${
              entered ? "tpl-header-in" : "pop-waiting"
            }`}
          >
            <h2
              id="template-unggulan-heading"
              className="text-[26px] sm:text-[32px] lg:text-[36px] lg:whitespace-nowrap font-black tracking-tight leading-[1.1] text-[#0B1E36] dark:text-white"
            >
              Website seperti ini yang akan kamu dapatkan
            </h2>

            <p className="mt-1.5 mx-auto max-w-2xl text-[14px] sm:text-[15px] leading-snug text-[#475569] dark:text-slate-300">
              Dirancang khusus untuk profil organisasi modern. Pilih template, sesuaikan konten dan foto langsung dari HP,
              lalu terbitkan dalam hitungan menit.
            </p>
          </div>

          {/* Area Baris Template Horizontal */}
          {isLoading ? (
            <div className="mt-6 flex items-center justify-center gap-6 px-6 py-4 overflow-hidden">
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  style={{ width: "var(--tpl-card-w)", height: "var(--tpl-card-h)" }}
                  className="shrink-0 rounded-[20px] bg-white/80 dark:bg-[#0D2140]/80 p-2 ring-1 ring-blue-200/60 dark:ring-slate-700/60 animate-pulse"
                  aria-hidden="true"
                >
                  <div className="h-full w-full rounded-[12px] bg-[#EEF5FF] dark:bg-[#081931]" />
                </div>
              ))}
              <span className="sr-only">Memuat koleksi template…</span>
            </div>
          ) : total === 0 ? (
            <div className="mt-10 mx-auto max-w-md px-4 text-center">
              <div className="rounded-[20px] bg-white/90 dark:bg-[#0D2140] p-6 ring-1 ring-blue-200/70 dark:ring-slate-700 shadow-sm">
                <p className="text-[16px] font-bold text-[#0B1E36] dark:text-white">
                  Belum ada template tersedia
                </p>
                <p className="mt-1.5 text-[14px] text-slate-600 dark:text-slate-300">
                  Koleksi template akan tampil di sini begitu ditambahkan oleh admin.
                </p>
              </div>
            </div>
          ) : (
            <>
              <div
                ref={viewportRef}
                role="region"
                aria-label="Galeri template siap pakai"
                style={reducedMotion ? undefined : { perspective: `${DESKTOP_PERSPECTIVE}px`, perspectiveOrigin: "50% 50%" }}
                className={`mt-1 sm:mt-2 w-full ${
                  effectiveSticky
                    ? "overflow-visible py-14"
                    : "overflow-x-auto overscroll-x-contain snap-x snap-mandatory no-scrollbar py-12 md:py-14"
                }`}
              >
                <div
                  ref={trackRef}
                  style={reducedMotion ? undefined : { transformStyle: "preserve-3d" }}
                  className="relative flex w-max items-center gap-6 md:gap-7 px-6 md:px-[clamp(32px,5vw,80px)] will-change-transform"
                >
                  {displayTemplates.map((template, idx) => (
                    <TemplateGalleryCard
                      key={template.id}
                      template={template}
                      index={idx}
                      isSelected={activeIndex === idx}
                      entered={entered}
                      onFocusCard={handleFocusCard}
                      setSlotRef={(el) => {
                        slotRefs.current[idx] = el;
                      }}
                      setCurveRef={(el) => {
                        curveRefs.current[idx] = el;
                      }}
                    />
                  ))}
                </div>
              </div>

              {/* Bar Kontrol: Panah Kiri/Kanan, Progress Bar, Counter — tepat 16px di bawah frames */}
              <div className="relative z-20 mt-4 flex items-center justify-center gap-4 px-4 sm:px-6">
                <button
                  type="button"
                  onClick={() => goToIndex(activeIndex - 1)}
                  disabled={activeIndex <= 0}
                  aria-label="Template sebelumnya"
                  className="inline-flex size-11 md:size-9 items-center justify-center rounded-full border border-blue-200/90 dark:border-slate-600 bg-white/90 dark:bg-[#0D2140] text-[#0B1E36] dark:text-slate-100 shadow-xs transition-colors hover:border-[#1677FF] hover:text-[#1677FF] dark:hover:border-[#66AEFF] dark:hover:text-[#66AEFF] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1677FF]"
                >
                  <svg className="size-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                    <path
                      fillRule="evenodd"
                      d="M12.79 5.23a.75.75 0 01-.02 1.06L8.832 10l3.938 3.71a.75.75 0 11-1.04 1.08l-4.5-4.25a.75.75 0 010-1.08l4.5-4.25a.75.75 0 011.06.02z"
                      clipRule="evenodd"
                    />
                  </svg>
                </button>

                <div className="flex items-center gap-3">
                  <div
                    className="relative h-1.5 w-32 sm:w-48 overflow-hidden rounded-full bg-blue-200/70 dark:bg-slate-700/80"
                    aria-hidden="true"
                  >
                    <div
                      ref={progressBarRef}
                      style={{ transform: `scaleX(${(1 / Math.max(1, total)).toFixed(4)})` }}
                      className="h-full w-full origin-left rounded-full bg-gradient-to-r from-[#1677FF] to-[#00C9F2] dark:to-[#38E1FF] dark:shadow-[0_0_12px_rgba(56,225,255,0.75)] will-change-transform"
                    />
                  </div>
                  <span
                    className="min-w-[44px] text-center text-[13px] font-bold tabular-nums text-[#0B1E36] dark:text-slate-200"
                    aria-live="polite"
                  >
                    {activeIndex + 1} / {total}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => goToIndex(activeIndex + 1)}
                  disabled={activeIndex >= total - 1}
                  aria-label="Template berikutnya"
                  className="inline-flex size-11 md:size-9 items-center justify-center rounded-full border border-blue-200/90 dark:border-slate-600 bg-white/90 dark:bg-[#0D2140] text-[#0B1E36] dark:text-slate-100 shadow-xs transition-colors hover:border-[#1677FF] hover:text-[#1677FF] dark:hover:border-[#66AEFF] dark:hover:text-[#66AEFF] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1677FF]"
                >
                  <svg className="size-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                    <path
                      fillRule="evenodd"
                      d="M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z"
                      clipRule="evenodd"
                    />
                  </svg>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
