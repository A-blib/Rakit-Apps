"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { PainPointsList } from "./PainPointsList";

interface BubbleConfig {
  id: string;
  text: string;
  timeS: number;
  side: "left" | "right";
  /** Posisi di dalam kolom kiri (3 di kiri kepala, 3 di kanan kepala) */
  posClass: string;
  /** Arah tarikan collapse ke pusat kepala saat 7.0s */
  collapseTranslate: string;
  tailClass: string;
  mobileVisible: boolean;
  floatDelayS: number;
}

const BUBBLES: BubbleConfig[] = [
  // 3 bubble sisi KIRI kepala
  {
    id: "desain",
    text: "Desainnya yang kayak gimana?",
    timeS: 1.8,
    side: "left",
    posClass: "left-[1%] top-[10%] sm:top-[11%]",
    collapseTranslate: "translate3d(140px, 110px, 0) scale(0.1)",
    tailClass: "right-[-4px] bottom-[-5px]",
    mobileVisible: true,
    floatDelayS: -0.9,
  },
  {
    id: "mulai",
    text: "Mulai dari mana, ya?",
    timeS: 0.5,
    side: "left",
    posClass: "left-[0%] top-[39%] sm:top-[38%]",
    collapseTranslate: "translate3d(155px, 15px, 0) scale(0.1)",
    tailClass: "right-[-5px] bottom-[8px]",
    mobileVisible: true,
    floatDelayS: 0,
  },
  {
    id: "biaya",
    text: "Bayarnya berapa, ya?",
    timeS: 5.0,
    side: "left",
    posClass: "left-[1%] top-[67%] sm:top-[65%]",
    collapseTranslate: "translate3d(145px, -85px, 0) scale(0.1)",
    tailClass: "right-[-5px] top-[10px]",
    mobileVisible: false,
    floatDelayS: -2.1,
  },
  // 3 bubble sisi KANAN kepala
  {
    id: "coding",
    text: "Harus belajar coding dulu?",
    timeS: 3.0,
    side: "right",
    posClass: "right-[1%] top-[8%] sm:top-[9%]",
    collapseTranslate: "translate3d(-140px, 115px, 0) scale(0.1)",
    tailClass: "left-[-4px] bottom-[-5px]",
    mobileVisible: true,
    floatDelayS: -1.7,
  },
  {
    id: "domain",
    text: "Domain sama hosting itu apa?",
    timeS: 4.0,
    side: "right",
    posClass: "right-[0%] top-[36%] sm:top-[35%]",
    collapseTranslate: "translate3d(-155px, 20px, 0) scale(0.1)",
    tailClass: "left-[-5px] bottom-[8px]",
    mobileVisible: true,
    floatDelayS: -0.4,
  },
  {
    id: "pengurus",
    text: "Kalau ganti pengurus, siapa yang urus?",
    timeS: 6.0,
    side: "right",
    posClass: "right-[0%] top-[64%] sm:top-[62%]",
    collapseTranslate: "translate3d(-145px, -80px, 0) scale(0.1)",
    tailClass: "left-[-5px] top-[10px]",
    mobileVisible: false,
    floatDelayS: -1.2,
  },
];

const IMPACT_ANGLES = [-155, -125, -45, -18, 16, 48, 132, 162];

const LIGHT_VIDEO_SRC = "/problem/person.mp4";
const LIGHT_POSTER_SRC = "/problem/person.webp";
const DARK_VIDEO_SRC = "/problem/person-alpha-v2.webm";
const DARK_POSTER_SRC = "/problem/person-alpha-v2.webp";
const CROSSFADE_LEAD_S = 0.55;
const CROSSFADE_MS = 500;

type StagePhase = "idle" | "intro" | "collapse" | "slam" | "split" | "final";

function subscribeTheme(callback: () => void) {
  window.addEventListener("orgspace_theme_change", callback);
  window.addEventListener("storage", callback);
  const observer = new MutationObserver(callback);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-theme"] });
  return () => {
    window.removeEventListener("orgspace_theme_change", callback);
    window.removeEventListener("storage", callback);
    observer.disconnect();
  };
}

function getIsDarkSnapshot(): boolean {
  if (typeof document === "undefined") return false;
  return document.documentElement.classList.contains("dark");
}

function getIsDarkServerSnapshot(): boolean {
  return false;
}

/**
 * Deteksi Safari asli saja (Chrome, Edge, Opera, Firefox, dan Android juga memuat kata "Safari" di UA).
 */
function detectRealSafari(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  return /^((?!chrome|chromium|crios|fxios|edg|edgios|opr|opera|android).)*safari/i.test(ua);
}

/**
 * Section 2 ("Masih ribet kelola website sendiri?"):
 * - Satu latar kontinu #DAE8F7 (dark #050F1D).
 * - Animasi masuk diputar HANYA sekali per page load (flag hanya di memori).
 * - Toggle light/dark tidak pernah mengulang animasi.
 * - Dark mode memakai /problem/person-alpha-v2.webm (VP9 alpha transparan) tanpa mix-blend-mode/mask/panel.
 */
export function ProblemSection() {
  const headerRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const ribetSlotRef = useRef<HTMLParagraphElement>(null);
  const videoARef = useRef<HTMLVideoElement>(null);
  const videoBRef = useRef<HTMLVideoElement>(null);

  const isDark = useSyncExternalStore(subscribeTheme, getIsDarkSnapshot, getIsDarkServerSnapshot);
  const [isSafari, setIsSafari] = useState(false);

  const [headerEntered, setHeaderEntered] = useState(false);
  const [phase, setPhase] = useState<StagePhase>("idle");
  const [visibleCount, setVisibleCount] = useState(0);
  const [activeSlot, setActiveSlot] = useState<0 | 1>(0);
  const [instantFinal, setInstantFinal] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [slamOffset, setSlamOffset] = useState<{ x: number; y: number; scale: number }>({
    x: 0,
    y: 0,
    scale: 1,
  });

  // Flag & state ref hanya di memori (reset otomatis hanya saat browser refresh)
  const hasPlayedRef = useRef(false);
  const isVisibleRef = useRef(false);
  const activeSlotRef = useRef<0 | 1>(0);
  const crossfadingRef = useRef(false);
  const crossfadeTimerRef = useRef<number | null>(null);
  const phaseTimersRef = useRef<number[]>([]);
  const safetyTimerRef = useRef<number | null>(null);
  const rafRef = useRef(0);
  const phaseRef = useRef<StagePhase>("idle");

  const useStaticPosterForSafari = isDark && isSafari;
  const videoFailedRef = useRef(videoFailed);
  const reducedMotionRef = useRef(reducedMotion);
  const useStaticPosterRef = useRef(useStaticPosterForSafari);
  const isDarkRef = useRef(isDark);

  useEffect(() => {
    videoFailedRef.current = videoFailed;
    reducedMotionRef.current = reducedMotion;
    useStaticPosterRef.current = useStaticPosterForSafari;
    isDarkRef.current = isDark;
  }, [isDark, reducedMotion, useStaticPosterForSafari, videoFailed]);

  // Deteksi Safari asli hanya sekali saat mount di klien
  useEffect(() => {
    const id = window.requestAnimationFrame(() => setIsSafari(detectRealSafari()));
    return () => window.cancelAnimationFrame(id);
  }, []);

  const videoSrc = isDark ? DARK_VIDEO_SRC : LIGHT_VIDEO_SRC;
  const posterSrc = isDark ? DARK_POSTER_SRC : LIGHT_POSTER_SRC;
  const themeKey = isDark ? "dark" : "light";

  const setStagePhase = useCallback((next: StagePhase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  /** Hitung transform dari posisi flex final "RIBET, KAN?" ke tepat tengah stage untuk animasi slam */
  const measureSlamOffset = useCallback(() => {
    const stageEl = stageRef.current;
    const slotEl = ribetSlotRef.current;
    if (!stageEl || !slotEl || window.innerWidth < 1024) {
      setSlamOffset({ x: 0, y: 0, scale: 1 });
      return;
    }
    const stageRect = stageEl.getBoundingClientRect();
    const slotRect = slotEl.getBoundingClientRect();
    const finalCenterX = slotRect.left + slotRect.width / 2;
    const finalCenterY = slotRect.top + slotRect.height / 2;
    const targetCenterX = stageRect.left + stageRect.width / 2;
    const targetCenterY = stageRect.top + stageRect.height * 0.42;
    setSlamOffset({
      x: Math.round(targetCenterX - finalCenterX),
      y: Math.round(targetCenterY - finalCenterY),
      scale: 1.95,
    });
  }, []);

  const clearTimers = useCallback(() => {
    for (const id of phaseTimersRef.current) {
      window.clearTimeout(id);
    }
    phaseTimersRef.current = [];
    if (crossfadeTimerRef.current !== null) {
      window.clearTimeout(crossfadeTimerRef.current);
      crossfadeTimerRef.current = null;
    }
    if (safetyTimerRef.current !== null) {
      window.clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
  }, []);

  const pauseAllVideos = useCallback(() => {
    videoARef.current?.pause();
    videoBRef.current?.pause();
  }, []);

  const playActiveVideo = useCallback(() => {
    if (videoFailedRef.current || reducedMotionRef.current || useStaticPosterRef.current || !isVisibleRef.current) {
      return;
    }
    const vid = activeSlotRef.current === 0 ? videoARef.current : videoBRef.current;
    vid?.play().catch(() => {});
  }, []);

  /** Loop mulus dengan crossfade 0.5s (hanya 1 video tampil di luar jendela crossfade) */
  const startCrossfadeLoopMonitor = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);

    const monitor = () => {
      if (
        isVisibleRef.current &&
        !videoFailedRef.current &&
        !reducedMotionRef.current &&
        !useStaticPosterRef.current
      ) {
        const curSlot = activeSlotRef.current;
        const curVid = curSlot === 0 ? videoARef.current : videoBRef.current;
        const nextSlot: 0 | 1 = curSlot === 0 ? 1 : 0;
        const nextVid = nextSlot === 0 ? videoARef.current : videoBRef.current;

        if (
          curVid &&
          nextVid &&
          !crossfadingRef.current &&
          Number.isFinite(curVid.duration) &&
          curVid.duration > 1 &&
          curVid.currentTime >= curVid.duration - CROSSFADE_LEAD_S
        ) {
          crossfadingRef.current = true;
          nextVid.currentTime = 0;
          nextVid.play().catch(() => {});
          setActiveSlot(nextSlot);

          crossfadeTimerRef.current = window.setTimeout(() => {
            curVid.pause();
            curVid.currentTime = 0;
            activeSlotRef.current = nextSlot;
            crossfadingRef.current = false;
            crossfadeTimerRef.current = null;
          }, CROSSFADE_MS + 60);
        }
      }

      rafRef.current = requestAnimationFrame(monitor);
    };

    rafRef.current = requestAnimationFrame(monitor);
  }, []);

  // Saat tema berubah, muat ulang & putar video tema baru TANPA mengulang animasi entrance
  useEffect(() => {
    if (crossfadeTimerRef.current !== null) {
      window.clearTimeout(crossfadeTimerRef.current);
      crossfadeTimerRef.current = null;
    }
    crossfadingRef.current = false;
    activeSlotRef.current = 0;
    const frameId = window.requestAnimationFrame(() => setActiveSlot(0));

    // Reset status error saat pindah tema agar video tema tujuan tetap dicoba
    const errResetId = window.requestAnimationFrame(() => setVideoFailed(false));

    if (!reducedMotionRef.current && !useStaticPosterRef.current && isVisibleRef.current) {
      const vidA = videoARef.current;
      const vidB = videoBRef.current;
      if (vidB) {
        vidB.pause();
        vidB.currentTime = 0;
      }
      if (vidA) {
        vidA.currentTime = 0;
        vidA.play().catch(() => {});
      }
      if (hasPlayedRef.current) {
        startCrossfadeLoopMonitor();
      }
    }

    return () => {
      window.cancelAnimationFrame(frameId);
      window.cancelAnimationFrame(errResetId);
    };
  }, [isDark, startCrossfadeLoopMonitor]);

  const startSequence = useCallback(() => {
    if (hasPlayedRef.current) return;
    hasPlayedRef.current = true;
    if (safetyTimerRef.current !== null) {
      window.clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
    setHeaderEntered(true);
    setInstantFinal(false);
    measureSlamOffset();
    setStagePhase("intro");
    setVisibleCount(0);
    activeSlotRef.current = 0;
    crossfadingRef.current = false;
    setActiveSlot(0);

    const vidA = videoARef.current;
    const vidB = videoBRef.current;
    if (vidB) {
      vidB.pause();
      vidB.currentTime = 0;
    }
    if (vidA && !videoFailedRef.current && !useStaticPosterRef.current) {
      try {
        vidA.currentTime = 0;
        vidA.play().catch(() => {});
      } catch {
        // Animasi entrance tetap berjalan
      }
      startCrossfadeLoopMonitor();
    }

    // Urutan muncul bubble sesuai waktu asli (0.5s, 1.8s, 3.0s, 4.0s, 5.0s, 6.0s)
    const sorted = [...BUBBLES].sort((a, b) => a.timeS - b.timeS);
    sorted.forEach((b, idx) => {
      phaseTimersRef.current.push(
        window.setTimeout(() => setVisibleCount(idx + 1), b.timeS * 1000)
      );
    });
    phaseTimersRef.current.push(window.setTimeout(() => setStagePhase("collapse"), 7000));
    phaseTimersRef.current.push(
      window.setTimeout(() => {
        measureSlamOffset();
        setStagePhase("slam");
      }, 7200)
    );
    phaseTimersRef.current.push(window.setTimeout(() => setStagePhase("split"), 8500));
    phaseTimersRef.current.push(window.setTimeout(() => setStagePhase("final"), 9350));
  }, [measureSlamOffset, setStagePhase, startCrossfadeLoopMonitor]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      setReducedMotion(mq.matches);
      if (mq.matches) {
        clearTimers();
        hasPlayedRef.current = true;
        setHeaderEntered(true);
        setInstantFinal(true);
        setVisibleCount(BUBBLES.length);
        setStagePhase("final");
      }
    };
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, [clearTimers, setStagePhase]);

  // Animasi pop-up header section 2 sekali saja per page load
  useEffect(() => {
    const el = headerRef.current;
    if (!el || headerEntered || reducedMotion) return;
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
  }, [headerEntered, reducedMotion]);

  // Observer & visibilitas: TIDAK bergantung pada isDark agar toggle tema tidak pernah memicu ulang animasi
  useEffect(() => {
    const stageEl = stageRef.current;
    if (!stageEl || reducedMotion) return;

    const checkVisibilityAndStart = () => {
      const rect = stageEl.getBoundingClientRect();
      const vh = window.innerHeight || document.documentElement.clientHeight;
      const inScreen = rect.bottom > 0 && rect.top < vh;
      const topEntered = rect.bottom > 0 && rect.top < vh * 0.8;
      isVisibleRef.current = inScreen;

      if (topEntered && !hasPlayedRef.current) {
        startSequence();
      } else if (inScreen) {
        if (!hasPlayedRef.current && safetyTimerRef.current === null) {
          // Pengaman: jika animasi belum mulai dalam 1.5s saat section sudah di layar, tampilkan state akhir
          safetyTimerRef.current = window.setTimeout(() => {
            safetyTimerRef.current = null;
            if (!hasPlayedRef.current) {
              hasPlayedRef.current = true;
              setHeaderEntered(true);
              setInstantFinal(true);
              setVisibleCount(BUBBLES.length);
              setStagePhase("final");
            }
          }, 1500);
        }
        playActiveVideo();
      } else {
        pauseAllVideos();
      }
    };

    const visObserver = new IntersectionObserver(
      ([entry]) => {
        isVisibleRef.current = entry.isIntersecting;
        if (entry.isIntersecting) {
          if (!hasPlayedRef.current) {
            startSequence();
          } else {
            playActiveVideo();
          }
        } else {
          pauseAllVideos();
        }
      },
      { threshold: 0, rootMargin: "0px 0px -20% 0px" }
    );

    const onScroll = () => checkVisibilityAndStart();
    const onResize = () => {
      if (phaseRef.current === "slam") measureSlamOffset();
    };

    visObserver.observe(stageEl);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });

    // Cek saat mount (termasuk saat browser memulihkan scroll tepat di Section 2)
    const mountRaf = window.requestAnimationFrame(checkVisibilityAndStart);

    return () => {
      window.cancelAnimationFrame(mountRaf);
      visObserver.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      clearTimers();
      pauseAllVideos();
      // Hanya reset di cleanup StrictMode jika sequence belum selesai (bukan akibat theme toggle)
      if (phaseRef.current !== "final") {
        hasPlayedRef.current = false;
      }
    };
  }, [clearTimers, measureSlamOffset, pauseAllVideos, playActiveVideo, reducedMotion, setStagePhase, startSequence]);

  const handleVideoError = () => {
    setVideoFailed(true);
  };

  const isSplitOrFinal = phase === "split" || phase === "final";
  const showSlam = phase === "slam" || isSplitOrFinal;
  const showCards = phase === "final";
  const isShaking = phase === "slam" && !instantFinal;
  const showShockwave = phase === "slam" && !instantFinal;
  const isCollapsing = phase === "collapse";
  const showFloatingFinalBubbles = isSplitOrFinal;

  // Urutan waktu kemunculan bubble (untuk pencocokan visibleCount)
  const bubbleAppearRank = new Map(
    [...BUBBLES].sort((a, b) => a.timeS - b.timeS).map((b, idx) => [b.id, idx])
  );

  return (
    <section
      id="kendala"
      className="relative w-full overflow-x-clip bg-[#DAE8F7] dark:bg-[#050F1D] text-[#0B1B3A] dark:text-[#F2F6FF] pt-[80px] pb-20 lg:pt-[80px] lg:pb-24 transition-colors duration-[400ms]"
    >
      <div className="relative z-10 dark:z-auto mx-auto w-full max-w-[1400px] px-4 sm:px-6 lg:px-8 flex flex-col items-center">
        {/* Header ringkas dengan efek pop-up perlahan saat terlihat */}
        <header
          ref={headerRef}
          className={`flex flex-col items-center text-center ${
            headerEntered ? "prob-header-in" : "pop-waiting"
          }`}
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-rose-200/90 dark:border-[#FF4D5A]/40 bg-white/85 dark:bg-[rgba(56,16,28,0.68)] px-4 py-1 text-xs font-bold text-rose-700 dark:text-[#FF858F] dark:shadow-[0_0_20px_-8px_rgba(255,77,90,0.45)] backdrop-blur-md">
            <span className="size-1.5 rounded-full bg-rose-500 animate-pulse" />
            Kendala Nyata Pengurus
          </div>

          <h2 className="mt-3 font-sans text-[28px] sm:text-[34px] lg:text-[40px] font-black tracking-tight text-[#0B1B3A] dark:text-[#F2F6FF] leading-[1.12]">
            Masih ribet kelola website sendiri?
          </h2>

          <p className="mt-2 max-w-[700px] text-[14px] sm:text-[15px] lg:text-[16px] text-[#52607A] dark:text-[#A9B8D4] leading-[1.45]">
            Banyak pengurus organisasi kesulitan membuat dan mengelola website karena keterbatasan waktu, pergantian kepengurusan, dan ketiadaan anggota yang menguasai koding.
          </p>
        </header>

        {/* Daftar aksesibel screen reader untuk semua teks thought bubble */}
        <ul className="sr-only">
          {BUBBLES.map((b) => (
            <li key={`sr-${b.id}`}>{b.text}</li>
          ))}
        </ul>

        {/* ==================== TWO-COLUMN STAGE (50% / 50%, GAP 32px) ==================== */}
        <div
          ref={stageRef}
          className={`relative mt-6 lg:mt-8 grid w-full grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 items-center ${
            isShaking ? "problem-stage-shake" : ""
          }`}
        >
          {/* KOLOM KIRI (50%): layer video & layer bubble dipisah; dark mode memakai WebM VP9 transparan tanpa mix-blend-mode, bg, border, shadow, panel, atau mask */}
          <div className="relative w-full">
            {/* Layer 1: VIDEO WRAPPER */}
            <div
              className={`relative w-full ${
                instantFinal
                  ? ""
                  : "lg:transition-transform lg:duration-[800ms] lg:ease-[cubic-bezier(0.22,1,0.36,1)]"
              } ${
                isSplitOrFinal ? "lg:translate-x-0" : "lg:translate-x-[calc(50%+16px)]"
              }`}
            >
              <div className="relative mx-auto w-full aspect-[4/3] sm:aspect-[16/11] lg:aspect-[16/12] overflow-hidden">
                {/* Light mode tetap memakai mask radial asli; dark mode tanpa mask/bg/shadow/border/gradient */}
                <div className="night-person-mask pointer-events-none absolute left-1/2 top-[52%] -translate-x-1/2 -translate-y-1/2 w-[170%] max-w-none aspect-video">
                  {!videoFailed && !reducedMotion && !useStaticPosterForSafari ? (
                    <>
                      <video
                        key={`vid-a-${themeKey}`}
                        ref={videoARef}
                        poster={posterSrc}
                        autoPlay
                        muted
                        loop
                        playsInline
                        preload="auto"
                        onError={handleVideoError}
                        className={`absolute inset-0 h-full w-full object-contain transition-opacity duration-500 ${
                          activeSlot === 0 ? "opacity-100" : "opacity-0"
                        }`}
                      >
                        <source
                          src={videoSrc}
                          type={isDark ? "video/webm" : "video/mp4"}
                          onError={handleVideoError}
                        />
                      </video>
                      <video
                        key={`vid-b-${themeKey}`}
                        ref={videoBRef}
                        poster={posterSrc}
                        muted
                        loop
                        playsInline
                        preload="auto"
                        onError={handleVideoError}
                        className={`absolute inset-0 h-full w-full object-contain transition-opacity duration-500 ${
                          activeSlot === 1 ? "opacity-100" : "opacity-0"
                        }`}
                      >
                        <source
                          src={videoSrc}
                          type={isDark ? "video/webm" : "video/mp4"}
                          onError={handleVideoError}
                        />
                      </video>
                    </>
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={`poster-${themeKey}`}
                      src={posterSrc}
                      alt="Pengurus organisasi tampak bingung di depan laptop"
                      className="h-full w-full object-contain"
                    />
                  )}
                </div>
              </div>
            </div>

            {/* Layer 2: 6 Thought bubbles (sibling dengan blend normal agar kaca neon tetap tajam) */}
            <div
              className={`pointer-events-none absolute inset-0 z-20 ${
                instantFinal
                  ? ""
                  : "lg:transition-transform lg:duration-[800ms] lg:ease-[cubic-bezier(0.22,1,0.36,1)]"
              } ${
                isSplitOrFinal ? "lg:translate-x-0" : "lg:translate-x-[calc(50%+16px)]"
              }`}
            >
              <div className="relative mx-auto w-full aspect-[4/3] sm:aspect-[16/11] lg:aspect-[16/12]">
                {BUBBLES.map((b) => {
                  const rank = bubbleAppearRank.get(b.id) ?? 0;
                  const appearedInIntro =
                    (phase === "intro" || phase === "collapse") && rank < visibleCount;
                  const visible = showFloatingFinalBubbles || (appearedInIntro && !isCollapsing);

                  return (
                    <div
                      key={b.id}
                      aria-hidden="true"
                      className={`pointer-events-none absolute z-20 ${b.posClass} ${
                        b.mobileVisible ? "block" : "hidden lg:block"
                      }`}
                    >
                      <div
                        style={
                          isCollapsing
                            ? {
                                transform: b.collapseTranslate,
                                opacity: 0,
                                transition: "transform 220ms ease-in, opacity 200ms ease-in",
                              }
                            : showFloatingFinalBubbles && !reducedMotion
                              ? { animationDelay: `${b.floatDelayS}s` }
                              : undefined
                        }
                        className={`relative rounded-[16px] sm:rounded-[18px] bg-white/95 dark:bg-[rgba(16,28,51,0.72)] dark:backdrop-blur-md dark:border dark:border-[#38E1FF]/40 px-2.5 py-1.5 sm:px-3 sm:py-2 max-w-[124px] sm:max-w-[158px] xl:max-w-[172px] text-[10.5px] sm:text-[11.5px] xl:text-[12px] font-bold leading-snug text-[#0B1B3A] dark:text-[#F2F6FF] shadow-[0_8px_20px_-8px_rgba(11,27,58,0.22)] dark:shadow-[0_0_22px_-6px_rgba(56,225,255,0.40)] ${
                          visible
                            ? showFloatingFinalBubbles && !reducedMotion
                              ? "opacity-100 problem-bubble-float"
                              : "problem-bubble-pop"
                            : isCollapsing
                              ? ""
                              : "opacity-0"
                        }`}
                      >
                        <span>{b.text}</span>
                        <span
                          className={`absolute h-2 w-2 rounded-full bg-white/95 dark:bg-[#163055] dark:border dark:border-[#38E1FF]/45 ${b.tailClass}`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* SHOCKWAVE & IMPACT LINES saat slam (7.2s) di tengah stage */}
          {showShockwave && (
            <div
              aria-hidden="true"
              className="pointer-events-none hidden lg:block absolute left-1/2 top-[42%] z-25"
            >
              <span className="problem-shockwave absolute left-0 top-0 h-[190px] w-[190px] rounded-full border-[5px] border-[#E5232B]" />
              {IMPACT_ANGLES.map((angle) => (
                <span
                  key={`il-${angle}`}
                  style={{ "--line-angle": `${angle}deg` } as React.CSSProperties}
                  className="problem-impact-line absolute left-0 top-0 h-[4px] w-[42px] -mt-[2px] origin-left rounded-full bg-[#E5232B]"
                />
              ))}
            </div>
          )}

          {/* KOLOM KANAN (50%): FLEX VERTIKAL MURNI — "RIBET, KAN?" + gap 24px + 6 kartu (tanpa absolute) */}
          <div className="relative z-30 flex w-full flex-col gap-6 items-center lg:items-start">
            <div className="flex w-full justify-center lg:justify-start">
              <div
                style={
                  phase === "slam" && !instantFinal
                    ? {
                        transform: `translate3d(${slamOffset.x}px, ${slamOffset.y}px, 0) scale(${slamOffset.scale})`,
                      }
                    : { transform: "translate3d(0, 0, 0) scale(1)" }
                }
                className={`origin-center ${
                  instantFinal
                    ? ""
                    : "lg:transition-[transform,opacity] lg:duration-[800ms] lg:ease-[cubic-bezier(0.22,1,0.36,1)]"
                } ${showSlam ? "opacity-100" : "opacity-0 pointer-events-none"}`}
              >
                <p
                  ref={ribetSlotRef}
                  className={`font-sans font-black uppercase tracking-[-0.03em] text-[#E5232B] dark:text-[#FF4D5A] dark:[text-shadow:0_0_26px_rgba(255,61,77,0.70),0_0_52px_rgba(229,35,43,0.38)] leading-none whitespace-nowrap text-[38px] min-[360px]:text-[44px] sm:text-[52px] lg:text-[56px] ${
                    phase === "slam" && !instantFinal ? "problem-ribet-slam" : ""
                  }`}
                >
                  RIBET, KAN?
                </p>
              </div>
            </div>

            <div className={`w-full ${showCards ? "pointer-events-auto" : "pointer-events-none"}`}>
              <PainPointsList revealed={showCards} instant={instantFinal} />
            </div>
          </div>
        </div>
      </div>

      {/* Pudar lembut 100px di bagian bawah khusus mode terang (mode gelap satu latar kontinu #050F1D) */}
      <div
        aria-hidden="true"
        className="dark:hidden pointer-events-none absolute inset-x-0 bottom-0 h-[100px] bg-gradient-to-b from-transparent to-white"
      />
    </section>
  );
}
