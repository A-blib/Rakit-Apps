"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";

interface LaunchFeature {
  id: string;
  title: string;
  desc: string;
  glowRgba: string;
  iconColorClass: string;
  iconShadowStyle: CSSProperties;
  icon: ReactNode;
}

const FEATURES: LaunchFeature[] = [
  {
    id: "modules",
    title: "Modul Spesifik Organisasi",
    desc: "Struktur, proker, dan rekrutmen siap pakai.",
    glowRgba: "rgba(22, 119, 255, 0.26)",
    iconColorClass: "text-[#1677FF] dark:text-[#66AEFF]",
    iconShadowStyle: { boxShadow: "0 10px 24px -6px rgba(22, 119, 255, 0.36)" },
    icon: (
      <svg className="h-5.5 w-5.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="12 2 2 7 12 12 22 7 12 2" />
        <polyline points="2 17 12 22 22 17" />
        <polyline points="2 12 12 17 22 12" />
      </svg>
    ),
  },
  {
    id: "mobile",
    title: "Kelola dari Smartphone",
    desc: "Update kegiatan langsung dari HP.",
    glowRgba: "rgba(14, 165, 233, 0.26)",
    iconColorClass: "text-[#0284C7] dark:text-[#7DD3FC]",
    iconShadowStyle: { boxShadow: "0 10px 24px -6px rgba(14, 165, 233, 0.36)" },
    icon: (
      <svg className="h-5.5 w-5.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
        <rect x="5" y="2" width="14" height="20" rx="3" />
        <line x1="12" y1="18" x2="12.01" y2="18" strokeWidth="3" />
        <line x1="9" y1="5" x2="15" y2="5" />
      </svg>
    ),
  },
  {
    id: "estafet",
    title: "Estafet Kepengurusan",
    desc: "Undang admin baru, arsip tetap aman.",
    glowRgba: "rgba(99, 102, 241, 0.26)",
    iconColorClass: "text-[#4F46E5] dark:text-[#A5B4FC]",
    iconShadowStyle: { boxShadow: "0 10px 24px -6px rgba(99, 102, 241, 0.34)" },
    icon: (
      <svg className="h-5.5 w-5.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    ),
  },
  {
    id: "domain",
    title: "Subdomain & Custom Domain",
    desc: "Alamat gratis atau domain sendiri.",
    glowRgba: "rgba(16, 185, 129, 0.24)",
    iconColorClass: "text-[#059669] dark:text-[#6EE7B7]",
    iconShadowStyle: { boxShadow: "0 10px 24px -6px rgba(16, 185, 129, 0.32)" },
    icon: (
      <svg className="h-5.5 w-5.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <line x1="2" y1="12" x2="22" y2="12" />
        <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
      </svg>
    ),
  },
  {
    id: "ssl",
    title: "Keamanan & SSL Otomatis",
    desc: "HTTPS aktif otomatis.",
    glowRgba: "rgba(244, 63, 94, 0.24)",
    iconColorClass: "text-[#E11D48] dark:text-[#FDA4AF]",
    iconShadowStyle: { boxShadow: "0 10px 24px -6px rgba(244, 63, 94, 0.32)" },
    icon: (
      <svg className="h-5.5 w-5.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        <polyline points="9 12 11 14 15 10" />
      </svg>
    ),
  },
  {
    id: "analytics",
    title: "Statistik Pengunjung",
    desc: "Pantau pengunjung websitemu.",
    glowRgba: "rgba(168, 85, 247, 0.26)",
    iconColorClass: "text-[#7E22CE] dark:text-[#D8B4FE]",
    iconShadowStyle: { boxShadow: "0 10px 24px -6px rgba(168, 85, 247, 0.34)" },
    icon: (
      <svg className="h-5.5 w-5.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
        <line x1="18" y1="20" x2="18" y2="10" />
        <line x1="12" y1="20" x2="12" y2="4" />
        <line x1="6" y1="20" x2="6" y2="14" />
      </svg>
    ),
  },
];

const HEADLINE_WORDS = ["Tenang,", "OrgSpace", "yang", "Bereskan."];
const VIDEO_SRC = "/videos/rakit-app-demo.mp4";
const DEFAULT_PHONE_GLOW = "rgba(22, 119, 255, 0.22)";

type TimelinePhase =
  | "idle"
  | "intro-words"
  | "intro-sweep"
  | "intro-sub"
  | "intro-exit"
  | "phone-rise"
  | "phone-logo"
  | "phone-login"
  | "phone-split"
  | "reveal"
  | "alive";

type LoginStatus = "idle" | "typing-email" | "typing-password" | "submitting" | "success";

function buildParticles(count: number) {
  return Array.from({ length: count }, (_, i) => {
    const seed = (i + 1) * 9301 + 49297;
    const r1 = (seed % 997) / 997;
    const r2 = ((seed * 3) % 991) / 991;
    const r3 = ((seed * 7) % 983) / 983;
    const size = 2.5 + (i % 3) * 1.6;
    const isOrange = i === 9;
    return {
      id: i,
      left: `${(r1 * 92 + 4).toFixed(2)}%`,
      top: `${(r2 * 84 + 8).toFixed(2)}%`,
      size,
      op: 0.22 + r3 * 0.34,
      dur: `${(5.5 + r3 * 5).toFixed(1)}s`,
      delay: `${(-r1 * 6).toFixed(2)}s`,
      dx: `${((r2 - 0.5) * 26).toFixed(0)}px`,
      dy: `${(-10 - r3 * 22).toFixed(0)}px`,
      color: isOrange ? "#FF6A00" : i % 2 === 0 ? "#8CC2FF" : "#1677FF",
      bx: `${((r1 - 0.5) * 520).toFixed(0)}px`,
      by: `${((r2 - 0.5) * 220).toFixed(0)}px`,
    };
  });
}

/** Preview website vertikal panjang yang scroll perlahan di layar HP (fallback anti-blank) */
function ScrollingWebsitePreview({ animate }: { animate: boolean }) {
  return (
    <div className="relative h-full w-full overflow-hidden bg-gradient-to-b from-[#F8FBFF] to-[#E5EEFF] dark:from-[#061120] dark:to-[#0A1E38] text-[#0B1B3A] dark:text-[#F2F6FF] select-none">
      <div className={`flex flex-col gap-3 px-3.5 pt-8 pb-6 ${animate ? "pl-preview-scroll" : ""}`}>
        <div className="flex items-center justify-between rounded-[13px] bg-white dark:bg-[#0D1E36] px-2.5 py-2 shadow-xs border border-[#1677FF]/12 dark:border-[#38E1FF]/22">
          <div className="flex items-center gap-2 min-w-0">
            <span className="flex h-6.5 w-6.5 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#0B5ED7] to-[#1677FF] text-[10.5px] font-extrabold text-white">
              O
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-extrabold leading-tight truncate">OSIS Nusantara</p>
              <p className="text-[7px] font-semibold text-[#52607A] dark:text-[#A9B8D4] truncate">Periode 2026/2027</p>
            </div>
          </div>
          <span className="rounded-full bg-[#FF6A00] px-1.5 py-0.5 text-[6.5px] font-extrabold text-[#0B1B3A] shrink-0">
            Aktif
          </span>
        </div>

        <div className="relative overflow-hidden rounded-[15px] bg-gradient-to-br from-[#0B5ED7] via-[#1677FF] to-[#6BB2FF] dark:from-[#0C2F70] dark:via-[#1658C0] dark:to-[#22A8D8] p-3.5 text-white shadow-sm">
          <div className="pointer-events-none absolute -right-4 -bottom-5 h-22 w-22 rounded-full bg-white/18" aria-hidden="true" />
          <span className="inline-block rounded-full bg-white/22 px-2 py-0.5 text-[6.5px] font-bold uppercase tracking-wider">
            Dokumentasi
          </span>
          <p className="mt-1.5 text-[13px] font-extrabold leading-tight max-w-[155px]">
            Latihan Dasar Kepemimpinan
          </p>
          <p className="mt-1 text-[7.5px] text-white/90">Aula Utama · Sabtu, 18 Okt</p>
        </div>

        <div className="rounded-[13px] bg-white dark:bg-[#0D1E36] p-2.5 shadow-xs border border-[#1677FF]/10 dark:border-[#38E1FF]/22">
          <p className="text-[9px] font-extrabold mb-1.5">Agenda Terdekat</p>
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 rounded-[9px] bg-[#F2F7FF] dark:bg-[#1677FF]/15 px-2 py-1.5">
              <span className="flex h-6.5 w-6.5 shrink-0 flex-col items-center justify-center rounded-[7px] bg-[#1677FF] text-white">
                <span className="text-[8.5px] font-extrabold leading-none">18</span>
                <span className="text-[5.5px] leading-none">Okt</span>
              </span>
              <div className="min-w-0">
                <p className="text-[8.5px] font-extrabold truncate">Rapat Koordinasi</p>
                <p className="text-[7px] text-[#52607A] dark:text-[#A9B8D4]">15.30-17.00</p>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-[9px] bg-[#FFF4EC] dark:bg-[#FF6A00]/15 px-2 py-1.5">
              <span className="flex h-6.5 w-6.5 shrink-0 flex-col items-center justify-center rounded-[7px] bg-[#FF6A00] text-[#0B1B3A]">
                <span className="text-[8.5px] font-extrabold leading-none">25</span>
                <span className="text-[5.5px] leading-none">Okt</span>
              </span>
              <div className="min-w-0">
                <p className="text-[8.5px] font-extrabold truncate">Pentas Seni Sekolah</p>
                <p className="text-[7px] text-[#52607A] dark:text-[#A9B8D4]">08.00-12.00</p>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-[13px] bg-white dark:bg-[#0D1E36] p-2.5 shadow-xs border border-[#1677FF]/10 dark:border-[#38E1FF]/22">
          <p className="text-[9px] font-extrabold mb-1.5">Daftar Pengurus</p>
          <div className="grid grid-cols-3 gap-1.5 text-center">
            {[
              { initials: "RA", role: "Ketua", bg: "bg-[#E6F1FF] dark:bg-[#1677FF]/25 text-[#0B5ED7] dark:text-[#66B2FF]" },
              { initials: "DN", role: "Sekretaris", bg: "bg-[#FFF0E5] dark:bg-[#FF6A00]/25 text-[#C24F00] dark:text-[#FF9E54]" },
              { initials: "MF", role: "Bendahara", bg: "bg-[#E9F3FF] dark:bg-[#38E1FF]/20 text-[#1677FF] dark:text-[#38E1FF]" },
            ].map((m) => (
              <div key={m.role} className="rounded-[8px] bg-[#F7FAFF] dark:bg-[#09182D] py-1.5 px-1">
                <span className={`mx-auto flex h-6.5 w-6.5 items-center justify-center rounded-full text-[7.5px] font-extrabold ${m.bg}`}>
                  {m.initials}
                </span>
                <p className="mt-1 text-[7px] font-bold truncate">{m.role}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-[13px] bg-gradient-to-br from-[#0B1B3A] to-[#132E62] p-3 text-white">
          <p className="text-[8.5px] font-extrabold text-[#8CC2FF] dark:text-[#38E1FF]">Pengumuman Resmi</p>
          <p className="mt-1 text-[7.5px] text-white/85 leading-snug">
            Pendaftaran panitia Pentas Seni dibuka sampai Jumat pukul 16.00.
          </p>
        </div>

        <div className="rounded-[13px] bg-white dark:bg-[#0D1E36] p-2.5 border border-[#1677FF]/10 dark:border-[#38E1FF]/22">
          <p className="text-[9px] font-extrabold mb-1.5">Galeri Kegiatan</p>
          <div className="grid grid-cols-2 gap-1.5">
            <div className="h-14 rounded-[8px] bg-gradient-to-br from-[#1677FF] to-[#8CC2FF]" />
            <div className="h-14 rounded-[8px] bg-gradient-to-br from-[#0B5ED7] to-[#3B8EFF]" />
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Section 3:
 * 1. Intro teks di tengah (kata per kata -> sweep "OrgSpace" -> subtitle -> hold 1.8s -> exit 1s).
 * 2. HP asli f009467 naik dari bawah sambil berputar 360° di tengah (layar cincin O).
 * 3. Layar logo OrgSpace + form login otomatis berjalan tepat di tengah.
 * 4. Setelah login berhasil, HP meluncur mulus ke sebelah kanan (1.5s) & membuka aplikasi.
 * 5. Teks & 6 fitur di kiri muncul perlahan dari sebelah kiri satu per satu.
 */
export function OriginalPhoneShowcase() {
  const sectionRef = useRef<HTMLElement>(null);
  const phoneSlotRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const startedRef = useRef(false);
  const phaseRef = useRef<TimelinePhase>("idle");
  const timersRef = useRef<number[]>([]);
  const safetyTimerRef = useRef<number | null>(null);
  const isMobileRef = useRef(false);

  const particles = useMemo(() => buildParticles(28), []);

  const [isMobileLayout, setIsMobileLayout] = useState(false);
  const [phase, setPhase] = useState<TimelinePhase>("idle");
  const [reducedMotion, setReducedMotion] = useState(false);
  const [instantFinal, setInstantFinal] = useState(false);
  const [videoReady, setVideoReady] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const videoErrorRef = useRef(false);
  useEffect(() => {
    videoErrorRef.current = videoError;
  }, [videoError]);
  const [activeGlow, setActiveGlow] = useState<string>(DEFAULT_PHONE_GLOW);
  const [centerToSlot, setCenterToSlot] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // State simulasi logo loading & login otomatis di dalam layar HP sebelum pindah ke kanan
  const [splashProgress, setSplashProgress] = useState(18);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginStatus, setLoginStatus] = useState<LoginStatus>("idle");

  const setTimelinePhase = useCallback((next: TimelinePhase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const measureCenterToSlot = useCallback(() => {
    const secEl = sectionRef.current;
    const slotEl = phoneSlotRef.current;
    if (!secEl || !slotEl || window.innerWidth < 1024) {
      setCenterToSlot({ x: 0, y: 0 });
      return;
    }
    const secRect = secEl.getBoundingClientRect();
    const slotRect = slotEl.getBoundingClientRect();
    const sectionCenterX = secRect.left + secRect.width / 2;
    const sectionCenterY = secRect.top + 80 + (secRect.height - 80) / 2;
    const slotCenterX = slotRect.left + slotRect.width / 2;
    const slotCenterY = slotRect.top + slotRect.height / 2;
    setCenterToSlot({
      x: Math.round(sectionCenterX - slotCenterX),
      y: Math.round(sectionCenterY - slotCenterY),
    });
  }, []);

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) window.clearTimeout(id);
    timersRef.current = [];
    if (safetyTimerRef.current !== null) {
      window.clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
  }, []);

  // Pantau breakpoint < 1024px agar tata letak mobile bertumpuk (headline -> HP -> fitur) tanpa mengganggu desktop
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 1023px)");
    const sync = () => {
      isMobileRef.current = mq.matches;
      setIsMobileLayout(mq.matches);
    };
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const startSequence = useCallback(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    if (safetyTimerRef.current !== null) {
      window.clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
    setInstantFinal(false);
    setSplashProgress(18);
    setLoginEmail("");
    setLoginPassword("");
    setLoginStatus("idle");
    measureCenterToSlot();

    const vid = videoRef.current;
    if (vid && !videoErrorRef.current) vid.play().catch(() => {});

    // Di layar < 1024px: langsung tampilkan urutan bertumpuk (headline -> HP berputar -> daftar fitur)
    if (isMobileRef.current) {
      setTimelinePhase("phone-rise");
      timersRef.current.push(
        window.setTimeout(() => {
          setTimelinePhase("phone-logo");
          setSplashProgress(45);
        }, 2400)
      );
      timersRef.current.push(window.setTimeout(() => setSplashProgress(78), 2850));
      timersRef.current.push(window.setTimeout(() => setSplashProgress(100), 3300));

      const mLoginStart = 3600;
      timersRef.current.push(
        window.setTimeout(() => {
          setTimelinePhase("phone-login");
          setLoginStatus("typing-email");
        }, mLoginStart)
      );
      const mEmail = "admin@orgspace.com";
      for (let i = 1; i <= mEmail.length; i++) {
        timersRef.current.push(
          window.setTimeout(() => setLoginEmail(mEmail.slice(0, i)), mLoginStart + 120 + i * 32)
        );
      }
      const mPassStart = mLoginStart + 820;
      timersRef.current.push(
        window.setTimeout(() => setLoginStatus("typing-password"), mPassStart)
      );
      const mPass = "••••••••••";
      for (let i = 1; i <= mPass.length; i++) {
        timersRef.current.push(
          window.setTimeout(() => setLoginPassword(mPass.slice(0, i)), mPassStart + 100 + i * 38)
        );
      }
      timersRef.current.push(
        window.setTimeout(() => setLoginStatus("submitting"), mLoginStart + 1450)
      );
      timersRef.current.push(
        window.setTimeout(() => setLoginStatus("success"), mLoginStart + 1850)
      );
      timersRef.current.push(window.setTimeout(() => setTimelinePhase("reveal"), 5800));
      timersRef.current.push(window.setTimeout(() => setTimelinePhase("alive"), 8600));
      return;
    }

    setTimelinePhase("intro-words");

    // 0.00–6.45s: Intro teks di tengah (desktop 100% seperti semula)
    timersRef.current.push(window.setTimeout(() => setTimelinePhase("intro-sweep"), 1650));
    timersRef.current.push(window.setTimeout(() => setTimelinePhase("intro-sub"), 2450));
    timersRef.current.push(window.setTimeout(() => setTimelinePhase("intro-exit"), 5450));

    // 6.20–10.70s: HP asli f009467 naik dari bawah sambil berputar cepat 5× (-1800° -> 0°) selama 4.5s di tengah (layar cincin O)
    timersRef.current.push(
      window.setTimeout(() => {
        measureCenterToSlot();
        setTimelinePhase("phone-rise");
      }, 6200)
    );

    // 10.70–12.40s: Tampilkan layar LOGO OrgSpace + progress bar
    timersRef.current.push(
      window.setTimeout(() => {
        setTimelinePhase("phone-logo");
        setSplashProgress(45);
      }, 10700)
    );
    timersRef.current.push(window.setTimeout(() => setSplashProgress(78), 11250));
    timersRef.current.push(window.setTimeout(() => setSplashProgress(100), 11850));

    // 12.40–15.80s: Simulasi login otomatis di layar HP tepat di tengah
    const loginStart = 12400;
    timersRef.current.push(
      window.setTimeout(() => {
        setTimelinePhase("phone-login");
        setLoginStatus("typing-email");
      }, loginStart)
    );
    const emailTarget = "admin@orgspace.com";
    for (let i = 1; i <= emailTarget.length; i++) {
      timersRef.current.push(
        window.setTimeout(() => setLoginEmail(emailTarget.slice(0, i)), loginStart + 220 + i * 48)
      );
    }
    const passStart = loginStart + 1250;
    timersRef.current.push(
      window.setTimeout(() => setLoginStatus("typing-password"), passStart)
    );
    const passTarget = "••••••••••";
    for (let i = 1; i <= passTarget.length; i++) {
      timersRef.current.push(
        window.setTimeout(() => setLoginPassword(passTarget.slice(0, i)), passStart + 160 + i * 55)
      );
    }
    timersRef.current.push(
      window.setTimeout(() => setLoginStatus("submitting"), loginStart + 2200)
    );
    timersRef.current.push(
      window.setTimeout(() => setLoginStatus("success"), loginStart + 2800)
    );

    // 15.80–17.30s: SETELAH login berhasil -> HP meluncur mulus ke sebelah kanan (1.5s) & membuka aplikasi
    timersRef.current.push(
      window.setTimeout(() => {
        measureCenterToSlot();
        setTimelinePhase("phone-split");
      }, 15800)
    );

    // 17.30s: tulisan & fitur muncul perlahan dari sebelah kiri satu per satu
    timersRef.current.push(window.setTimeout(() => setTimelinePhase("reveal"), 17300));
    timersRef.current.push(window.setTimeout(() => setTimelinePhase("alive"), 22350));
  }, [measureCenterToSlot, setTimelinePhase]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      setReducedMotion(mq.matches);
      if (mq.matches) {
        clearTimers();
        startedRef.current = true;
        setInstantFinal(true);
        setTimelinePhase("alive");
      }
    };
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, [clearTimers, setTimelinePhase]);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || reducedMotion) return;

    const triggerIfTopEntered = () => {
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || document.documentElement.clientHeight;
      const inScreen = rect.bottom > 0 && rect.top < vh;
      const topEntered = rect.bottom > 0 && rect.top < vh * 0.8;

      if (topEntered && !startedRef.current) {
        startSequence();
      } else if (inScreen && !startedRef.current && safetyTimerRef.current === null) {
        // Pengaman: jika animasi belum mulai dalam 1.5s saat section sudah di layar, tampilkan state akhir
        safetyTimerRef.current = window.setTimeout(() => {
          safetyTimerRef.current = null;
          if (!startedRef.current) {
            startedRef.current = true;
            setInstantFinal(true);
            setTimelinePhase("alive");
          }
        }, 1500);
      }

      const vid = videoRef.current;
      if (vid && !videoErrorRef.current) {
        if (inScreen && startedRef.current) {
          vid.play().catch(() => {});
        } else if (!inScreen && !vid.paused) {
          vid.pause();
        }
      }
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !startedRef.current) {
          startSequence();
        }
        // Jeda video saat section keluar dari layar agar hemat baterai & CPU di HP
        const vid = videoRef.current;
        if (vid && !videoErrorRef.current) {
          if (entry.isIntersecting && startedRef.current) {
            vid.play().catch(() => {});
          } else if (!entry.isIntersecting && !vid.paused) {
            vid.pause();
          }
        }
      },
      { threshold: 0, rootMargin: "0px 0px -20% 0px" }
    );

    const onResize = () => {
      if (
        phaseRef.current === "phone-rise" ||
        phaseRef.current === "phone-logo" ||
        phaseRef.current === "phone-login"
      ) {
        measureCenterToSlot();
      }
      triggerIfTopEntered();
    };

    observer.observe(el);
    window.addEventListener("scroll", triggerIfTopEntered, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    // Cek saat mount (termasuk setelah refresh langsung di section 3)
    const mountRaf = window.requestAnimationFrame(triggerIfTopEntered);

    return () => {
      window.cancelAnimationFrame(mountRaf);
      observer.disconnect();
      window.removeEventListener("scroll", triggerIfTopEntered);
      window.removeEventListener("resize", onResize);
      clearTimers();
    };
  }, [clearTimers, measureCenterToSlot, reducedMotion, setTimelinePhase, startSequence]);

  const isIntro =
    phase === "intro-words" ||
    phase === "intro-sweep" ||
    phase === "intro-sub" ||
    phase === "intro-exit";
  const showSweep = phase === "intro-sweep" || phase === "intro-sub" || phase === "intro-exit";
  const showIntroSub = phase === "intro-sub" || phase === "intro-exit";
  const isIntroExiting = phase === "intro-exit";
  const isPhoneCentered =
    phase === "phone-rise" ||
    phase === "phone-logo" ||
    phase === "phone-login";
  const showSplashRing = phase === "phone-rise";
  const showLogoOverlay = phase === "phone-logo";
  const showLoginOverlay = phase === "phone-login";
  const showAppScreen = phase === "phone-split" || phase === "reveal" || phase === "alive";
  const showPhone = isPhoneCentered || showAppScreen;
  const isAtRightColumn = showAppScreen;
  const showLeftPanel = phase === "reveal" || phase === "alive";
  const showStackedContent = showLeftPanel || (isMobileLayout && phase !== "idle");
  const isAlive = phase === "alive";

  // Transform & transition HP pertama (f009467) dengan putaran lebih cepat & lebih lama (5× putaran penuh dalam 4.5s)
  // Perspective lebih jauh (2000px) dan scale lebih kecil saat berputar/tengah agar HP tidak terlihat terlalu zoom
  const phonePositionTransform = !showPhone
    ? isMobileLayout
      ? "translate3d(0px, 72px, 0) perspective(1600px) rotateY(-1080deg) scale(0.76)"
      : `translate3d(${centerToSlot.x}px, ${centerToSlot.y + 220}px, 0) perspective(2000px) rotateY(-1800deg) scale(0.68)`
    : isPhoneCentered
      ? isMobileLayout
        ? "translate3d(0px, 0px, 0) perspective(1600px) rotateY(0deg) scale(1)"
        : `translate3d(${centerToSlot.x}px, ${centerToSlot.y}px, 0) perspective(2000px) rotateY(0deg) scale(0.84)`
      : "translate3d(0px, 0px, 0) perspective(2000px) rotateY(0deg) scale(1)";

  const phonePositionTransition =
    phase === "phone-rise"
      ? isMobileLayout
        ? "transform 2.4s cubic-bezier(0.2, 0.8, 0.25, 1), opacity 0.45s ease-out"
        : "transform 4.5s cubic-bezier(0.2, 0.8, 0.25, 1), opacity 0.45s ease-out"
      : phase === "phone-split"
        ? "transform 1.5s cubic-bezier(0.16, 1, 0.3, 1), opacity 1s ease"
        : "opacity 400ms ease-out";

  return (
    <section
      ref={sectionRef}
      id="fitur"
      className="relative w-full min-h-[100dvh] overflow-x-clip bg-gradient-to-b from-white via-[#EEF5FF] to-white dark:bg-none dark:bg-[#050F1D] text-[#0B1B3A] dark:text-[#F2F6FF] pt-24 pb-16 lg:pt-20 lg:pb-10 flex flex-col justify-center scroll-mt-20 transition-colors duration-[400ms]"
    >
      {/* Lingkaran glow biru besar + bentuk melayang kecil + 1 aksen oranye */}
      <div aria-hidden="true" className="night-ambient-fade pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-24 -left-24 h-[460px] w-[460px] rounded-full bg-[#1677FF]/10 dark:bg-[#1677FF]/18 blur-3xl" />
        <div className="absolute top-[18%] -right-28 h-[520px] w-[520px] rounded-full bg-[#8CC2FF]/26 dark:bg-[#0B5ED7]/22 blur-3xl" />
        <div className="absolute bottom-[-80px] left-[32%] h-[340px] w-[340px] rounded-full bg-[#1677FF]/08 dark:bg-[#1677FF]/14 blur-3xl" />

        <span className="hidden sm:block absolute left-[8%] top-[24%] h-4 w-4 rounded-full bg-[#8CC2FF]/45 dark:bg-[#8CC2FF]/25" />
        <span className="hidden sm:block absolute left-[14%] bottom-[22%] h-6 w-6 rounded-lg rotate-12 border border-[#1677FF]/22 bg-white/60 dark:bg-white/5" />
        <span className="hidden sm:block absolute right-[10%] top-[26%] h-5 w-5 rounded-full border border-[#1677FF]/25 bg-white/50 dark:bg-white/5" />
        <span className="hidden sm:block absolute right-[16%] bottom-[24%] h-3 w-3 rounded-full bg-[#FF6A00]/65 shadow-[0_0_12px_rgba(255,106,0,0.45)]" />

        {particles.map((p) => {
          const exitStyle: CSSProperties = isIntroExiting
            ? {
                left: "50%",
                top: "50%",
                transform: `translate3d(${p.bx}, ${p.by}, 0) scale(1.6)`,
                opacity: 0.9,
                transition: "transform 950ms cubic-bezier(0.22, 1, 0.36, 1), opacity 950ms ease-out",
              }
            : {
                left: p.left,
                top: p.top,
                opacity: p.op * 0.45,
                ["--p-op" as string]: p.op * 0.45,
                ["--p-dur" as string]: p.dur,
                ["--p-dx" as string]: p.dx,
                ["--p-dy" as string]: p.dy,
                animationDelay: p.delay,
              };
          return (
            <span
              key={p.id}
              style={{
                width: p.size,
                height: p.size,
                backgroundColor: p.color,
                ...exitStyle,
              }}
              className={`absolute rounded-full ${p.id >= 12 ? "hidden sm:block" : "block"} ${
                isIntroExiting ? "" : "pl-particle"
              }`}
            />
          );
        })}
      </div>

      <div className="relative z-20 mx-auto w-full max-w-[1440px] px-6 sm:px-10 lg:px-14 xl:px-20">
        {/* INTRO TENGAH (khusus desktop >= 1024px agar di HP langsung bertumpuk rapi) */}
        {isIntro && !instantFinal && !isMobileLayout && (
          <div className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center px-6 text-center">
            <h2 className="font-sans text-[36px] sm:text-[52px] lg:text-[64px] xl:text-[72px] font-black tracking-[-0.03em] leading-[1.08]">
              {HEADLINE_WORDS.map((word, idx) => {
                const isOrg = word === "OrgSpace";
                return (
                  <span
                    key={`iw-${idx}`}
                    style={{
                      animationDelay: isIntroExiting ? `${idx * 70}ms` : `${idx * 250}ms`,
                    }}
                    className={`inline-block mr-[0.26em] last:mr-0 ${
                      isIntroExiting ? "pl-word-exit" : "pl-word-in"
                    } ${
                      isOrg
                        ? showSweep && !isIntroExiting
                          ? "pl-sweep-org"
                          : "bg-gradient-to-r from-[#0B5ED7] to-[#1677FF] dark:from-[#66AEFF] dark:to-[#8CC2FF] bg-clip-text text-transparent"
                        : "text-[#0B1B3A] dark:text-white"
                    }`}
                  >
                    {word}
                  </span>
                );
              })}
            </h2>

            <p
              style={{
                transitionDuration: isIntroExiting ? "850ms" : "1200ms",
                filter: isIntroExiting
                  ? "blur(12px)"
                  : showIntroSub
                    ? "blur(0px)"
                    : "blur(12px)",
              }}
              className={`mt-5 max-w-[680px] text-[15px] sm:text-lg lg:text-xl text-[#52607A] dark:text-[#B5C7E3] transition-[opacity,transform,filter] ease-out ${
                isIntroExiting
                  ? "opacity-0 -translate-y-8"
                  : showIntroSub
                    ? "opacity-100 translate-y-0"
                    : "opacity-0 translate-y-5"
              }`}
            >
              Semua yang tadi bikin pusing, sekarang tinggal pakai.
            </p>
          </div>
        )}

        {/* GRID UTAMA (< 1024px: headline -> HP kecil -> daftar fitur; >= 1024px: 58% kiri / 42% kanan seperti semula) */}
        <div
          className={`grid grid-cols-1 lg:grid-cols-[minmax(0,58fr)_minmax(0,42fr)] lg:grid-rows-[auto_auto] lg:content-center gap-y-8 lg:gap-y-0 lg:gap-x-14 xl:gap-x-24 items-center ${
            isIntro && !instantFinal && !isMobileLayout ? "invisible pointer-events-none" : ""
          }`}
        >
          {/* SLOT & HP ASLI f009467 — <1024px di tengah (order-2); >=1024px di kolom kanan (row-span-2) */}
          <div
            ref={phoneSlotRef}
            className="order-2 lg:col-start-2 lg:row-start-1 lg:row-span-2 relative flex flex-col items-center justify-center py-2 lg:py-0 lg:min-h-[min(78vh,640px)]"
          >
            {/* Cincin cahaya neon di sekitar HP (khusus dark mode) */}
            <div
              aria-hidden="true"
              className={`hidden dark:block night-phone-ring pointer-events-none absolute inset-0 m-auto h-[290px] w-[290px] sm:h-[340px] sm:w-[340px] lg:h-[430px] lg:w-[430px] rounded-full border border-[#38E1FF]/30 shadow-[0_0_40px_rgba(56,225,255,0.18),inset_0_0_32px_rgba(22,119,255,0.14)] transition-opacity duration-500 ${
                showPhone ? "opacity-100" : "opacity-0"
              }`}
            />
            <div
              aria-hidden="true"
              className={`hidden dark:block night-phone-ring pointer-events-none absolute inset-0 m-auto h-[350px] w-[350px] sm:h-[410px] sm:w-[410px] lg:h-[520px] lg:w-[520px] rounded-full border border-[#7C6CFF]/24 shadow-[0_0_50px_rgba(124,108,255,0.14)] transition-opacity duration-500 ${
                showPhone ? "opacity-100" : "opacity-0"
              }`}
              style={{ animationDelay: "-2.5s" }}
            />

            {/* Glow lembut di belakang HP (mengikuti hover fitur di kiri) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 m-auto h-[420px] w-[360px] rounded-full blur-3xl transition-[background] duration-500"
              style={{
                background: `radial-gradient(circle, ${activeGlow} 0%, transparent 72%)`,
              }}
            />

            {/* Bayangan Lantai Halus di Bawah HP (asli f009467) */}
            <div
              aria-hidden="true"
              style={{
                transform: instantFinal
                  ? "translateX(0px) scale(1)"
                  : isPhoneCentered
                    ? `translate3d(${centerToSlot.x}px, ${centerToSlot.y}px, 0) scale(0.78)`
                    : isAtRightColumn
                      ? "translate3d(0px, 0px, 0) scale(1)"
                      : `translate3d(${centerToSlot.x}px, ${centerToSlot.y}px, 0) scale(0.4)`,
                transition: instantFinal
                  ? "none"
                  : phase === "phone-rise"
                    ? "transform 4.5s cubic-bezier(0.2, 0.8, 0.25, 1), opacity 0.45s ease"
                    : phase === "phone-split"
                      ? "transform 1.5s cubic-bezier(0.16, 1, 0.3, 1), opacity 1s ease"
                      : "opacity 400ms ease",
              }}
              className={`pointer-events-none absolute bottom-2 lg:bottom-8 w-52 sm:w-68 h-7 bg-black/25 blur-xl rounded-full ${
                showPhone ? "opacity-100" : "opacity-0"
              }`}
            />

            {/* Badan Mockup Smartphone 3D (asli f009467, Rasio Presisi 9:20) */}
            <div
              style={{
                transform: instantFinal
                  ? "translate3d(0px, 0px, 0) perspective(2000px) rotateY(0deg) scale(1)"
                  : phonePositionTransform,
                transition: instantFinal ? "none" : phonePositionTransition,
              }}
              className={`relative w-[206px] min-[390px]:w-[224px] sm:w-[244px] md:w-[258px] lg:w-[290px] aspect-[9/20] rounded-[34px] lg:rounded-[42px] border-[7px] lg:border-[9px] border-[#1E293B] dark:border-[#10223D] bg-[#07111F] shadow-2xl shadow-blue-950/40 dark:shadow-[0_0_52px_-10px_rgba(56,225,255,0.42),0_28px_60px_-18px_rgba(0,0,0,0.85)] ring-1 ring-slate-700/60 dark:ring-[#38E1FF]/55 overflow-hidden select-none will-change-transform ${
                showPhone ? "opacity-100 filter-none" : "opacity-0 blur-xs"
              } ${isAtRightColumn ? "hover:-translate-y-1 transition-transform" : ""}`}
            >
                      {/* Tombol Fisik Smartphone di Samping Luar */}
                      <div className="absolute -left-[11px] top-20 w-[3px] h-8 bg-slate-700 rounded-l-sm pointer-events-none" aria-hidden="true" />
                      <div className="absolute -left-[11px] top-30 w-[3px] h-8 bg-slate-700 rounded-l-sm pointer-events-none" aria-hidden="true" />
                      <div className="absolute -right-[11px] top-24 w-[3px] h-12 bg-slate-700 rounded-r-sm pointer-events-none" aria-hidden="true" />

                      {/* Earpiece Ramping di Bezel Atas */}
                      <div className="absolute top-1 left-1/2 -translate-x-1/2 z-50 w-10 h-1 bg-slate-700/80 rounded-full pointer-events-none" aria-hidden="true" />

                      {/* Lapisan Refleksi Kaca Layar (Glossy Specular Sheen) */}
                      <div className="pointer-events-none absolute inset-0 z-40 bg-gradient-to-tr from-transparent via-white/5 to-white/10 rounded-[34px]" aria-hidden="true" />

                      {/* 4. LAYAR APLIKASI (baru terbuka SETELAH login selesai & HP pindah ke kanan) */}
                      <div
                        className={`relative z-10 h-full w-full transition-opacity duration-700 ${
                          showAppScreen ? "opacity-100" : "opacity-0"
                        }`}
                      >
                        <ScrollingWebsitePreview animate={isAlive && !reducedMotion && !videoReady} />

                        {!videoError && (
                          <video
                            ref={videoRef}
                            src={VIDEO_SRC}
                            poster="/images/splash-orgspace.jpeg"
                            autoPlay
                            loop
                            muted
                            playsInline
                            preload="auto"
                            onCanPlay={() => setVideoReady(true)}
                            onPlaying={() => setVideoReady(true)}
                            onError={() => setVideoError(true)}
                            aria-label="Pratinjau aplikasi OrgSpace di smartphone"
                            className={`absolute inset-0 z-10 h-full w-full object-fill object-center transition-opacity duration-500 ${
                              videoReady && showAppScreen ? "opacity-100" : "opacity-0"
                            }`}
                          />
                        )}
                      </div>

                      {/* 1. LAYAR GAMBAR PERTAMA (Cincin O Biru Besar + Orbit Kuning — asli f009467) */}
                      <div
                        aria-hidden="true"
                        className={`absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#07111F] p-6 text-center text-white transition-opacity duration-700 ${
                          showSplashRing ? "opacity-100" : "opacity-0 pointer-events-none"
                        }`}
                      >
                        <div className="absolute h-56 w-56 rounded-full bg-[#3B82F6]/25 blur-3xl animate-pulse" />
                        <div className="relative flex items-center justify-center">
                          <div className="h-28 w-28 sm:h-32 sm:w-32 rounded-full border-[10px] sm:border-[12px] border-[#3B82F6] shadow-[0_0_40px_rgba(59,130,246,0.5)] flex items-center justify-center relative">
                            <div className="absolute -top-1.5 -right-1.5 h-6 w-6 sm:h-7 sm:w-7 rounded-full bg-[#FFC531] border-2 border-white/60 shadow-lg shadow-yellow-500/50 animate-pulse" />
                          </div>
                        </div>
                      </div>

                      {/* 2. LAYAR GAMBAR KEDUA (Kartu Biru #0B63F6 + Cincin Putih — asli f009467) */}
                      <div
                        aria-hidden="true"
                        className={`absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#07111F] px-6 text-center text-white transition-opacity duration-700 ${
                          showLogoOverlay ? "opacity-100" : "opacity-0 pointer-events-none"
                        }`}
                      >
                        <div className="absolute h-48 w-48 rounded-full bg-[#0B63F6]/30 blur-3xl animate-pulse" />
                        <div className="relative mb-4 flex h-20 w-20 sm:h-22 sm:w-22 items-center justify-center rounded-[24px] bg-[#0B63F6] shadow-2xl shadow-blue-500/40 border border-white/25">
                          <div className="h-11 w-11 sm:h-12 sm:w-12 rounded-full border-[5px] border-white flex items-center justify-center relative">
                            <span className="absolute -top-1 -right-1 h-3.5 w-3.5 rounded-full bg-[#FFC531] border-2 border-white shadow-xs" />
                          </div>
                        </div>
                        <p className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white drop-shadow-md">
                          OrgSpace
                        </p>
                        <p className="mt-1 text-xs sm:text-[13px] text-[#9AB0CC] font-normal tracking-wide">
                          Ruang Kerja &amp; Website Organisasi
                        </p>
                        <div className="mt-8 flex flex-col items-center">
                          <div className="w-24 h-1 bg-[#15243B] rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#4C9AFF] transition-all duration-700 ease-out rounded-full"
                              style={{ width: `${splashProgress}%` }}
                            />
                          </div>
                          <span className="mt-2.5 text-[11px] text-[#9AB0CC] font-normal tracking-tight">
                            Menyiapkan ruang kerjamu...
                          </span>
                        </div>
                      </div>

                      {/* 3. LAYAR FORM LOGIN (asli f009467 dengan tombol Google, divider "atau", dan ikon mata) */}
                      <div
                        className={`absolute inset-0 z-20 flex flex-col justify-center bg-[#07111F] pt-10 pb-6 px-6 text-white transition-opacity duration-700 overflow-hidden ${
                          showLoginOverlay ? "opacity-100" : "opacity-0 pointer-events-none"
                        }`}
                      >
                        <div className="flex items-center gap-2 mb-3 text-slate-300">
                          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="15 18 9 12 15 6" />
                          </svg>
                          <span className="text-xs font-bold text-slate-200">Masuk ke OrgSpace</span>
                        </div>

                        <div className="text-left mb-2.5">
                          <h3 className="text-base sm:text-lg font-black tracking-tight text-white">Masuk</h3>
                          <p className="text-[10px] text-[#9AB0CC] mt-0.5 leading-snug">
                            Masuk untuk mengelola ruang kerja &amp; websitemu.
                          </p>
                        </div>

                        <div className="w-full py-1.5 px-3 rounded-xl bg-[#0E1B2E] border border-[#22344F] flex items-center justify-center gap-2 shadow-xs">
                          <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                          </svg>
                          <span className="text-[11px] font-semibold text-slate-200">
                            Lanjutkan dengan Google
                          </span>
                        </div>

                        <div className="flex items-center gap-2 my-2 text-[9px] text-[#9AB0CC]">
                          <div className="h-px flex-1 bg-[#22344F]" />
                          <span className="uppercase tracking-wider">atau</span>
                          <div className="h-px flex-1 bg-[#22344F]" />
                        </div>

                        <div className="text-left mb-2">
                          <label className="text-[10px] font-semibold text-[#9AB0CC] mb-0.5 block">
                            Email
                          </label>
                          <div
                            className={`w-full h-8 px-3 rounded-xl bg-[#0E1B2E] border flex items-center text-xs text-white transition-colors ${
                              loginStatus === "typing-email"
                                ? "border-[#4C9AFF] ring-1 ring-[#4C9AFF]/40"
                                : "border-[#22344F]"
                            }`}
                          >
                            {loginEmail ? (
                              <span className="font-mono text-[11px] text-white">{loginEmail}</span>
                            ) : (
                              <span className="text-slate-500 text-[11px]">nama@email.com</span>
                            )}
                            {loginStatus === "typing-email" && (
                              <span className="inline-block w-0.5 h-3.5 bg-[#4C9AFF] ml-0.5 animate-pulse" />
                            )}
                          </div>
                        </div>

                        <div className="text-left mb-3">
                          <label className="text-[10px] font-semibold text-[#9AB0CC] mb-0.5 block">
                            Kata Sandi
                          </label>
                          <div
                            className={`w-full h-8 px-3 rounded-xl bg-[#0E1B2E] border flex items-center justify-between text-xs text-white transition-colors ${
                              loginStatus === "typing-password"
                                ? "border-[#4C9AFF] ring-1 ring-[#4C9AFF]/40"
                                : "border-[#22344F]"
                            }`}
                          >
                            <div className="flex items-center">
                              {loginPassword ? (
                                <span className="font-mono text-sm tracking-widest text-white">
                                  {loginPassword}
                                </span>
                              ) : (
                                <span className="text-slate-500 text-[11px]">••••••••</span>
                              )}
                              {loginStatus === "typing-password" && (
                                <span className="inline-block w-0.5 h-3.5 bg-[#4C9AFF] ml-0.5 animate-pulse" />
                              )}
                            </div>
                            <svg className="w-3.5 h-3.5 text-slate-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                              <circle cx="12" cy="12" r="3" />
                            </svg>
                          </div>
                        </div>

                        <div>
                          {loginStatus === "submitting" ? (
                            <div className="w-full h-8.5 rounded-xl bg-[#0B63F6] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-blue-500/30">
                              <svg className="w-3.5 h-3.5 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                              </svg>
                              <span>Memverifikasi...</span>
                            </div>
                          ) : loginStatus === "success" ? (
                            <div className="w-full h-8.5 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-600/30">
                              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                                <polyline points="20 6 9 17 4 12" />
                              </svg>
                              <span>Berhasil Masuk ✓</span>
                            </div>
                          ) : (
                            <div className="w-full h-8.5 rounded-xl bg-[#0B63F6] text-white text-xs font-bold flex items-center justify-center shadow-md shadow-blue-500/20">
                              <span>Masuk</span>
                            </div>
                          )}
                        </div>
                      </div>
            </div>
          </div>

          {/* HEADLINE & SUBTITLE — <1024px paling atas (order-1); >=1024px kolom kiri baris 1 */}
          <div className="order-1 lg:col-start-1 lg:row-start-1 lg:self-end flex flex-col items-center lg:items-start text-center lg:text-left">
            <h2 className="font-sans text-[32px] min-[390px]:text-[36px] sm:text-[44px] lg:text-[48px] xl:text-[56px] font-black tracking-[-0.03em] leading-[1.08] text-[#0B1B3A] dark:text-white">
              <span className="block">
                <span
                  style={showStackedContent && !instantFinal ? { animationDelay: "0ms" } : undefined}
                  className={`inline-block mr-[0.24em] ${
                    showStackedContent
                      ? instantFinal
                        ? "opacity-100"
                        : "s3-from-left"
                      : "opacity-0 -translate-x-14"
                  }`}
                >
                  Tenang,
                </span>
                <span
                  style={showStackedContent && !instantFinal ? { animationDelay: "220ms" } : undefined}
                  className={`inline-block bg-gradient-to-r from-[#0B5ED7] via-[#1677FF] to-[#4A9BFF] dark:from-[#1677FF] dark:via-[#38E1FF] dark:to-[#7C6CFF] bg-clip-text text-transparent ${
                    showStackedContent
                      ? instantFinal
                        ? "opacity-100"
                        : "s3-from-left"
                      : "opacity-0 -translate-x-14"
                  }`}
                >
                  OrgSpace
                </span>
              </span>
              <span className="block">
                <span
                  style={showStackedContent && !instantFinal ? { animationDelay: "420ms" } : undefined}
                  className={`inline-block mr-[0.24em] ${
                    showStackedContent
                      ? instantFinal
                        ? "opacity-100"
                        : "s3-from-left"
                      : "opacity-0 -translate-x-14"
                  }`}
                >
                  yang
                </span>
                <span
                  style={showStackedContent && !instantFinal ? { animationDelay: "600ms" } : undefined}
                  className={`inline-block ${
                    showStackedContent
                      ? instantFinal
                        ? "opacity-100"
                        : "s3-from-left"
                      : "opacity-0 -translate-x-14"
                  }`}
                >
                  Bereskan.
                </span>
              </span>
            </h2>

            <p
              style={showStackedContent && !instantFinal ? { animationDelay: "900ms" } : undefined}
              className={`mt-3 xl:mt-4 max-w-[580px] text-[15px] xl:text-[17px] text-[#52607A] dark:text-[#A9B9D4] leading-relaxed ${
                showStackedContent
                  ? instantFinal
                    ? "opacity-100"
                    : "s3-from-left"
                  : "opacity-0 -translate-x-14 pointer-events-none"
              }`}
            >
              Semua yang tadi bikin pusing, sekarang tinggal pakai.
            </p>
          </div>

          {/* DAFTAR 6 FITUR — <1024px paling bawah (order-3); >=1024px kolom kiri baris 2 */}
          <div className="order-3 lg:col-start-1 lg:row-start-2 lg:self-start mt-0 lg:mt-6 xl:mt-10 grid w-full grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5 xl:gap-x-12 xl:gap-y-9">
              {FEATURES.map((f, idx) => (
                <div
                  key={f.id}
                  onMouseEnter={() => setActiveGlow(f.glowRgba)}
                  onMouseLeave={() => setActiveGlow(DEFAULT_PHONE_GLOW)}
                  style={
                    showStackedContent && !instantFinal
                      ? {
                          animationDelay: `${
                            isMobileLayout ? 650 + idx * 140 : 1250 + idx * 300
                          }ms`,
                        }
                      : undefined
                  }
                  className={`night-glass-card group flex items-start gap-4 rounded-2xl -m-2.5 p-3 text-left hover:bg-white/75 dark:hover:bg-[rgba(16,28,51,0.82)] hover:backdrop-blur-sm border border-transparent ${
                    showStackedContent
                      ? instantFinal
                        ? "opacity-100"
                        : "s3-from-left"
                      : "opacity-0 -translate-x-14 pointer-events-none"
                  }`}
                >
                  <span
                    style={{
                      ...f.iconShadowStyle,
                      ...(showStackedContent && !instantFinal
                        ? {
                            animationDelay: `${
                              isMobileLayout ? 650 + idx * 140 : 1250 + idx * 300
                            }ms`,
                          }
                        : {}),
                    }}
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white dark:bg-[#08162B] dark:ring-1 dark:ring-[#38E1FF]/40 ${f.iconColorClass} ${
                      showStackedContent && !instantFinal ? "pl-icon-draw" : ""
                    }`}
                  >
                    {f.icon}
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-[16px] xl:text-[18px] font-extrabold text-[#0B1B3A] dark:text-[#F2F6FF] leading-snug">
                      {f.title}
                    </h3>
                    <p className="mt-1 text-[14px] xl:text-[15px] text-[#52607A] dark:text-[#A9B8D4] leading-snug">
                      {f.desc}
                    </p>
                  </div>
                </div>
              ))}
          </div>
        </div>
      </div>
    </section>
  );
}
