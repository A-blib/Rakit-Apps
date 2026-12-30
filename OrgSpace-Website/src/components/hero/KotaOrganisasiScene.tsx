export interface IslandFocusArea {
  id: string;
  name: string;
  /** Pusat area untuk highlight glow (% dari kotak video 16:9) */
  glowX: number;
  glowY: number;
  /** Radius soft glow (% dari kotak video 16:9) */
  glowRadius: number;
  /** Posisi jangkar label di desktop (% dari kotak video 16:9, anchor bottom-center) */
  labelX: number;
  labelY: number;
  /** Posisi jangkar & panjang garis penunjuk khusus mobile (< 768px) pada wrapper 110vw 16:9 */
  mobileX: number;
  mobileY: number;
  mobileStemPx: number;
  mobilePlacement: "above" | "below";
  /** Warna aksen lembut area */
  accent: string;
  /** Warna glow transparan */
  glowColor: string;
  /** Nama template asli pada area ini */
  templates: string[];
}

export const KOTA_VIDEO_SRC = "/hero/island.mp4";
export const KOTA_POSTER_SRC = "/hero/island.webp";
export const KOTA_NIGHT_VIDEO_SRC = "/hero/island-night.mp4";
export const KOTA_NIGHT_POSTER_SRC = "/hero/island-night.webp";

/** Ukuran maksimum tampilan = 1.25× resolusi asli video (1280×720) */
export const KOTA_MAX_WIDTH_PX = 1600;
export const KOTA_MAX_HEIGHT_PX = 900;

/**
 * Koordinat nyata tiap area berdasarkan inspeksi frame video island.mp4 (1280×720, 16:9):
 * - Sekolah (kiri, atap merah + bendera): bangunan x 14–34%, y 20–49%
 * - Kampus (tengah atas, kubah biru): bangunan x 35–62%, y 4–32%
 * - Seni & Media (kanan, panggung + papan media): x 64–88%, y 14–48%
 * - Alam & Sosial (tengah bawah, tenda + api unggun + bola bumi): x 38–66%, y 42–72%
 */
export const ISLAND_AREAS: IslandFocusArea[] = [
  {
    id: "sekolah",
    name: "Sekolah",
    glowX: 24,
    glowY: 36,
    glowRadius: 17,
    labelX: 19,
    labelY: 20,
    mobileX: 24,
    mobileY: 27,
    mobileStemPx: 26,
    mobilePlacement: "above",
    accent: "#1677FF",
    glowColor: "rgba(96, 165, 250, 0.30)",
    templates: ["OSIS & MPK Smansa", "Paskibra Satya Bhakti"],
  },
  {
    id: "kampus",
    name: "Kampus",
    glowX: 49,
    glowY: 19,
    glowRadius: 18,
    labelX: 49,
    labelY: 5,
    mobileX: 46,
    mobileY: 12,
    mobileStemPx: 88,
    mobilePlacement: "above",
    accent: "#FF6A00",
    glowColor: "rgba(255, 160, 82, 0.30)",
    templates: ["BEM Universitas Sinergi", "Himpunan Mahasiswa Informatika"],
  },
  {
    id: "seni-media",
    name: "Seni & Media",
    glowX: 75,
    glowY: 31,
    glowRadius: 18,
    labelX: 80,
    labelY: 15,
    mobileX: 74,
    mobileY: 19,
    mobileStemPx: 22,
    mobilePlacement: "above",
    accent: "#A855F7",
    glowColor: "rgba(192, 132, 252, 0.30)",
    templates: ["Soundwave Collective", "Pers Mahasiswa & Media Kampus"],
  },
  {
    id: "alam-sosial",
    name: "Alam & Sosial",
    glowX: 52,
    glowY: 58,
    glowRadius: 18,
    labelX: 51,
    labelY: 45,
    mobileX: 52,
    mobileY: 56,
    mobileStemPx: 26,
    mobilePlacement: "below",
    accent: "#22C55E",
    glowColor: "rgba(74, 222, 128, 0.28)",
    templates: ["Pramuka Tunas Rimba", "Relawan Bumi Lestari"],
  },
];
