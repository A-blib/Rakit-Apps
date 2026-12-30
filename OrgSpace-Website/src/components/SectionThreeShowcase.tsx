"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import type { GalleryTemplate } from "@/lib/api/types";
import { SCATTERED_OBJECTS } from "./hero/ScatteredObjects";
import { PhoneMockup } from "./hero/DeviceMockups";
import { Scene4Background } from "./hero/Scene4Background";
import { Scene4LaptopSVG, Scene4PhoneSVG } from "./hero/Scene4Devices";
import {
  ISLAND_AREAS,
  KOTA_NIGHT_POSTER_SRC,
  KOTA_NIGHT_VIDEO_SRC,
  KOTA_POSTER_SRC,
  KOTA_VIDEO_SRC,
} from "./hero/KotaOrganisasiScene";

function subscribeHeroTheme(callback: () => void) {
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

function getHeroIsDarkSnapshot(): boolean {
  if (typeof document === "undefined") return false;
  return document.documentElement.classList.contains("dark");
}

function getHeroIsDarkServerSnapshot(): boolean {
  return false;
}

interface SectionThreeShowcaseProps {
  templates?: GalleryTemplate[];
}

const KOTA_START_S = 5.6;
const KOTA_DURATION_S = 6.0; // 0.85s Opening + 2.7s Pop-up 4 area + 1.7s Reveal + 0.75s End
const TOTAL_DURATION_S = 8.0 + KOTA_DURATION_S; // 14.0s

function clamp(value: number, min = 0, max = 1): number {
  return Math.min(max, Math.max(min, value));
}

function easeInOutCubic(t: number): number {
  const x = clamp(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function segment(timeS: number, startS: number, endS: number): number {
  return easeInOutCubic(clamp((timeS - startS) / (endS - startS)));
}

function easeOutBack(t: number): number {
  const x = clamp(t);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

// Urutan sedotan satu per satu (staggered) untuk 14 objek di Scene 2 (1.95s – 3.48s)
const PULL_WINDOWS = SCATTERED_OBJECTS.map((_, idx) => {
  const start = 1.95 + idx * 0.075;
  return { start, end: Math.min(3.48, start + 0.55) };
});

const UNDERLINE_PATH = "M4 13C46 5.5 112 3.5 174 7.5C186 8.2 195 9.2 204 10.5";
const UNDERLINE_PATH_LEN = 208;

/** Ikon-ikon vektor kecil khusus Scene 4 agar tidak menambah dependency npm */
function SparkleIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path d="M10 1.5l1.9 5.3a1 1 0 00.6.6L17.8 9.3l-5.3 1.9a1 1 0 00-.6.6L10 17.1l-1.9-5.3a1 1 0 00-.6-.6L2.2 9.3l5.3-1.9a1 1 0 00.6-.6L10 1.5z" />
    </svg>
  );
}

function RocketIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="M11.7 3.2c2.2-.5 4.2-.2 5.1.7.9.9 1.2 2.9.7 5.1-.5 2.1-1.9 4.2-3.9 5.8l-1.6-3.2-3.2-1.6c1.6-2 3.7-3.4 2.9-6.8z"
        fill="currentColor"
        fillOpacity="0.22"
      />
      <path
        d="M11.8 3.2c2.1-.5 4-.2 4.8.6.8.8 1.1 2.7.6 4.8-.6 2.3-2.1 4.4-4.2 6l-1.3-2.6-2.6-1.3c1.6-2.1 3.7-3.6 2.7-7.5zM8.5 11.4 5 11l2.2-2.2 2 .1M10.8 13.7l.4 3.5 2.2-2.2-.1-2M6.8 13.8c-.9.3-2.1 1.4-2.5 2.5 1.1-.4 2.2-1.6 2.5-2.5z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="13.2" cy="7.4" r="1.1" fill="currentColor" />
    </svg>
  );
}

function PlayCircleIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <circle cx="10" cy="10" r="7.5" stroke="currentColor" strokeWidth="1.6" />
      <path d="M8.5 7.2 13 10l-4.5 2.8V7.2z" fill="currentColor" />
    </svg>
  );
}

function ArrowRightIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="M4.5 10h11m0 0-4.2-4.2M15.5 10l-4.2 4.2"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function OrgSpaceUnderline({
  pathRef,
  drawn = false,
}: {
  pathRef?: React.RefObject<SVGPathElement | null>;
  drawn?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 208 20"
      fill="none"
      aria-hidden="true"
      preserveAspectRatio="none"
      className="pointer-events-none absolute -bottom-[7px] sm:-bottom-[9px] left-0 w-full h-[14px] sm:h-[18px]"
    >
      <defs>
        <linearGradient id="s4-underline-grad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#EA580C" />
          <stop offset="55%" stopColor="#FF6A00" />
          <stop offset="100%" stopColor="#FF9E44" />
        </linearGradient>
      </defs>
      <path
        ref={pathRef}
        d={UNDERLINE_PATH}
        stroke="url(#s4-underline-grad)"
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeDasharray={UNDERLINE_PATH_LEN}
        strokeDashoffset={drawn ? 0 : UNDERLINE_PATH_LEN}
      />
    </svg>
  );
}

/**
 * Hero "From Scattered to One Space" + scene "KOTA ORGANISASI" (10.0s).
 * - Scene 1, 2, 3, Final Scene, trigger one-scroll, tombol Lewati & Putar ulang.
 * - Pulau 3D melayang dilihat dari atas miring dengan 4 distrik yang menyala satu
 *   per satu & tetap menyala setelah dikunjungi.
 */
export function SectionThreeShowcase({ templates: _templates }: SectionThreeShowcaseProps) {
  void _templates;

  const isDark = useSyncExternalStore(subscribeHeroTheme, getHeroIsDarkSnapshot, getHeroIsDarkServerSnapshot);
  const kotaVideoSrc = isDark ? KOTA_NIGHT_VIDEO_SRC : KOTA_VIDEO_SRC;
  const kotaPosterSrc = isDark ? KOTA_NIGHT_POSTER_SRC : KOTA_POSTER_SRC;
  const kotaThemeKey = isDark ? "dark" : "light";

  const [reducedMotion, setReducedMotion] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [posterFailed, setPosterFailed] = useState(false);

  const wrapperRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  const phaseRef = useRef<"idle" | "playing" | "done">("idle");
  const rafRef = useRef(0);
  const startTimeRef = useRef(0);
  const touchStartYRef = useRef<number | null>(null);
  const currentSurfaceRef = useRef<string>("");

  // Scene 1 & 2 refs
  const objectRefs = useRef<(HTMLDivElement | null)[]>([]);
  const scene1HeadlineRef = useRef<HTMLDivElement>(null);
  const scrollHintRef = useRef<HTMLDivElement>(null);
  const logoWrapRef = useRef<HTMLDivElement>(null);
  const logoCoreRef = useRef<HTMLDivElement>(null);
  const logoGlowRef = useRef<HTMLDivElement>(null);
  const orbitRingRef = useRef<HTMLDivElement>(null);
  const scene2HeadlineRef = useRef<HTMLDivElement>(null);

  // Scene 3 refs
  const lightSurfaceRef = useRef<HTMLDivElement>(null);
  const burstGlowRef = useRef<HTMLDivElement>(null);
  const burstRingRef = useRef<HTMLDivElement>(null);
  const scene3HeadlineRef = useRef<HTMLDivElement>(null);
  const phoneWrapRef = useRef<HTMLDivElement>(null);
  const phoneBrandRef = useRef<HTMLDivElement>(null);
  const phonePhotoRef = useRef<HTMLDivElement>(null);
  const phoneAgendaRef = useRef<HTMLDivElement>(null);
  const phoneMembersRef = useRef<HTMLDivElement>(null);

  // Scene "KOTA ORGANISASI" (10.0s video 16:9 tanpa zoom/pan & tanpa dim kotak hitam: 5.6s – 15.6s)
  const kotaLayerRef = useRef<HTMLDivElement>(null);
  const kotaVideoWrapRef = useRef<HTMLDivElement>(null);
  const kotaVideoRef = useRef<HTMLVideoElement>(null);
  const kotaGlowRefs = useRef<(HTMLDivElement | null)[]>([]);
  const kotaOpeningTextRef = useRef<HTMLDivElement>(null);
  const kotaRevealTextRef = useRef<HTMLDivElement>(null);
  const kotaLabelDesktopRefs = useRef<(HTMLDivElement | null)[]>([]);
  const kotaLabelMobileRefs = useRef<(HTMLDivElement | null)[]>([]);
  const kotaCoreGlowRef = useRef<HTMLDivElement>(null);
  const videoPlayingRef = useRef(false);

  // Scene 4 refs
  const scene4BgRef = useRef<HTMLDivElement>(null);
  const scene4PhoneScreenRef = useRef<HTMLDivElement>(null);
  const laptopWrapRef = useRef<HTMLDivElement>(null);
  const s4PhoneWrapRef = useRef<HTMLDivElement>(null);
  const ctaBoxRef = useRef<HTMLDivElement>(null);
  const ctaCanvasRef = useRef<HTMLDivElement>(null);
  const reducedCanvasRef = useRef<HTMLDivElement>(null);
  const ctaBadgeRef = useRef<HTMLDivElement>(null);
  const ctaLine1Ref = useRef<HTMLSpanElement>(null);
  const ctaLine2Ref = useRef<HTMLSpanElement>(null);
  const ctaUnderlinePathRef = useRef<SVGPathElement>(null);
  const ctaDescRef = useRef<HTMLParagraphElement>(null);
  const ctaButtonsRef = useRef<HTMLDivElement>(null);

  // Utility UI refs
  const skipBtnRef = useRef<HTMLButtonElement>(null);
  const replayBtnRef = useRef<HTMLButtonElement>(null);

  const setNavbarSurface = useCallback((surface: "dark" | "light" | null) => {
    const key = surface ?? "";
    if (currentSurfaceRef.current === key) return;
    currentSurfaceRef.current = key;
    if (surface) {
      document.documentElement.dataset.heroSurface = surface;
    } else {
      delete document.documentElement.dataset.heroSurface;
    }
  }, []);

  const unlockScroll = useCallback(() => {
    document.documentElement.style.overflow = "";
    document.body.style.overflow = "";
  }, []);

  const lockScroll = useCallback(() => {
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
  }, []);

  const applyTime = useCallback(
    (s: number) => {
      const stageEl = stageRef.current;
      if (!stageEl) return;

      const width = stageEl.clientWidth;
      const height = stageEl.clientHeight;
      const isMobile = width < 768;
      const isDesktop = width >= 1024;
      const spreadW = Math.min(width, 1480);
      const spreadH = Math.min(height, 920);

      // Adaptasi warna navbar (gelap di Scene 1–2 & video Kota Organisasi agar kontras jelas, terang di Scene 3–4 mode terang)
      const wrapperEl = wrapperRef.current;
      if (phaseRef.current === "done" && wrapperEl && wrapperEl.getBoundingClientRect().bottom <= 80) {
        setNavbarSurface(null);
      } else if (s >= KOTA_START_S && s < KOTA_START_S + KOTA_DURATION_S - 0.25) {
        setNavbarSurface("dark");
      } else {
        setNavbarSurface(s >= 3.85 ? "light" : "dark");
      }

      // ==================== SCENE 1 → 2: GATHERING (0.0 – 3.5s) ====================
      const s1Out = segment(s, 0.05, 0.95);
      if (scene1HeadlineRef.current) {
        scene1HeadlineRef.current.style.opacity = (1 - s1Out).toFixed(3);
        scene1HeadlineRef.current.style.transform = `translate3d(0, ${(-34 * s1Out).toFixed(1)}px, 0) scale(${(1 - 0.06 * s1Out).toFixed(3)})`;
      }

      const hintOut = segment(s, 0.0, 0.55);
      if (scrollHintRef.current) {
        const hintFade = 1 - hintOut;
        scrollHintRef.current.style.opacity = hintFade.toFixed(3);
        scrollHintRef.current.style.transform = `translate3d(0, ${(hintOut * 14).toFixed(1)}px, 0)`;
      }

      const orbitLinear = clamp(s / 3.45);
      const orbitCurved = Math.pow(orbitLinear, 1.42);

      SCATTERED_OBJECTS.forEach((obj, idx) => {
        const el = objectRefs.current[idx];
        if (!el) return;

        const xPct = isMobile
          ? (obj.mobileX ?? obj.desktopX)
          : !isDesktop
            ? (obj.tabletX ?? obj.desktopX)
            : obj.desktopX;
        const yPct = isMobile
          ? (obj.mobileY ?? obj.desktopY)
          : !isDesktop
            ? (obj.tabletY ?? obj.desktopY)
            : obj.desktopY;

        const baseX = (xPct / 100) * spreadW;
        const baseY = (yPct / 100) * spreadH;

        const win = PULL_WINDOWS[idx];
        const pullT = segment(s, win.start, win.end);

        const totalOrbitDeg = 1080 + (idx % 4) * 40;
        const startAngle = Math.atan2(baseY, baseX);
        const startRadius = Math.hypot(baseX, baseY);
        const currentAngle = startAngle + ((totalOrbitDeg * Math.PI) / 180) * orbitCurved;

        const radiusFactor = 1 - pullT;
        const orbitEllipseY = 1 - 0.16 * orbitCurved;
        const x = Math.cos(currentAngle) * startRadius * radiusFactor;
        const y = Math.sin(currentAngle) * startRadius * radiusFactor * orbitEllipseY;
        const z = obj.depthZ * (1 - pullT) + Math.sin(currentAngle) * 58 * orbitCurved * (1 - pullT);

        const rotX = obj.rotX * (1 - pullT) + pullT * 24;
        const rotY = obj.rotY * (1 - pullT) + orbitCurved * (idx % 2 === 0 ? 360 : -360);
        const rotZ = obj.rotZ * (1 - pullT) + pullT * (idx % 2 === 0 ? 64 : -64);

        const baseScale = obj.baseScale ?? 1;
        const scale = baseScale * (1 - 0.88 * pullT);
        const baseOpacity = obj.baseOpacity ?? 1;
        const fadeT = segment(s, win.start + (win.end - win.start) * 0.45, win.end);

        el.style.transform = `translate3d(-50%, -50%, 0) translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${z.toFixed(1)}px) rotateX(${rotX.toFixed(1)}deg) rotateY(${rotY.toFixed(1)}deg) rotateZ(${rotZ.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
        el.style.opacity = (baseOpacity * (1 - fadeT)).toFixed(3);
      });

      const logoEnter = segment(s, 0.2, 1.15);
      const logoSpin = segment(s, 0.2, 3.55);
      const logoMorph = segment(s, 3.3, 4.05);

      if (logoWrapRef.current) {
        logoWrapRef.current.style.opacity = (logoEnter * (1 - segment(s, 3.55, 4.05))).toFixed(3);
        logoWrapRef.current.style.transform = `translate3d(-50%, -50%, 0) scale(${(lerp(0.4, 1.0, logoEnter) * lerp(1.0, 2.25, logoMorph)).toFixed(3)})`;
      }

      if (logoCoreRef.current) {
        const rotY = -140 + 720 * logoSpin;
        const rotX = 18 * Math.sin(logoSpin * Math.PI * 2);
        const rotZ = -8 + 8 * logoSpin;
        logoCoreRef.current.style.transform = `rotateX(${rotX.toFixed(1)}deg) rotateY(${rotY.toFixed(1)}deg) rotateZ(${rotZ.toFixed(1)}deg)`;
      }

      if (logoGlowRef.current) {
        const glowIn = segment(s, 0.3, 2.1);
        const glowOut = segment(s, 3.55, 4.55);
        logoGlowRef.current.style.opacity = (glowIn * (1 - glowOut) * 0.92).toFixed(3);
        logoGlowRef.current.style.transform = `translate3d(-50%, -50%, 0) scale(${(0.72 + 0.55 * logoSpin + logoMorph * 0.7).toFixed(3)})`;
      }

      if (orbitRingRef.current) {
        orbitRingRef.current.style.opacity = (segment(s, 0.45, 1.35) * (1 - segment(s, 3.05, 3.65))).toFixed(3);
        orbitRingRef.current.style.transform = `translate3d(-50%, -50%, 0) rotateX(68deg) scale(${(0.6 + 0.55 * (1 - orbitLinear * 0.6)).toFixed(3)})`;
      }

      if (scene2HeadlineRef.current) {
        const s2In = segment(s, 0.9, 1.65);
        const s2Out = segment(s, 2.95, 3.65);
        scene2HeadlineRef.current.style.opacity = (s2In * (1 - s2Out)).toFixed(3);
        scene2HeadlineRef.current.style.transform = `translate3d(0, ${(24 * (1 - s2In) - 22 * s2Out).toFixed(1)}px, 0)`;
      }

      // ==================== SCENE 3: BUILDING (3.3 – 5.8s) ====================
      const burstIn = segment(s, 3.3, 3.9);
      const burstOut = segment(s, 3.95, 4.85);
      if (burstGlowRef.current) {
        burstGlowRef.current.style.opacity = (burstIn * (1 - burstOut) * 0.95).toFixed(3);
        burstGlowRef.current.style.transform = `translate3d(-50%, -50%, 0) scale(${lerp(0.15, 2.35, segment(s, 3.3, 4.85)).toFixed(3)})`;
      }

      if (burstRingRef.current) {
        const ringT = clamp((s - 3.32) / 1.45);
        burstRingRef.current.style.opacity = (Math.sin(ringT * Math.PI) * 0.72).toFixed(3);
        burstRingRef.current.style.transform = `translate3d(-50%, -50%, 0) scale(${lerp(0.25, 2.5, easeInOutCubic(ringT)).toFixed(3)})`;
      }

      if (lightSurfaceRef.current) {
        lightSurfaceRef.current.style.opacity = segment(s, 3.35, 4.25).toFixed(3);
      }

      if (scene3HeadlineRef.current) {
        const s3In = segment(s, 3.7, 4.35);
        const s3Out = segment(s, 5.25, 5.75);
        scene3HeadlineRef.current.style.opacity = (s3In * (1 - s3Out)).toFixed(3);
        scene3HeadlineRef.current.style.transform = `translate3d(0, ${(22 * (1 - s3In) - 24 * s3Out).toFixed(1)}px, 0)`;
      }

      // ==================== SCENE "KOTA ORGANISASI" (6.0s VIDEO 16:9 TANPA ZOOM/PAN) ====================
      const kt = s - KOTA_START_S; // 0.0 – 6.0
      const sFinal = s - KOTA_DURATION_S; // Geser final scene tepat +6.0s

      const kIn = segment(kt, 0.0, 0.4);
      const kOut = segment(kt, 5.4, 6.05);
      const kVisible = kIn * (1 - kOut);

      if (kotaLayerRef.current) {
        kotaLayerRef.current.style.opacity = kVisible.toFixed(3);
        kotaLayerRef.current.style.visibility = kVisible > 0.005 ? "visible" : "hidden";
      }

      // Mulai video tepat sebelum scene masuk & jeda segera ketika di luar scene/layar
      const shouldPlayVideo =
        phaseRef.current === "playing" && s >= KOTA_START_S - 0.5 && s < KOTA_START_S + KOTA_DURATION_S + 0.15;
      const vid = kotaVideoRef.current;
      if (vid) {
        if (shouldPlayVideo && !videoPlayingRef.current) {
          videoPlayingRef.current = true;
          vid.play().catch(() => {});
        } else if (!shouldPlayVideo && (videoPlayingRef.current || !vid.paused)) {
          videoPlayingRef.current = false;
          vid.pause();
        }
      }

      // Tanpa zoom/pan pada video — tetap tajam 1:1 di dalam kotak 16:9.
      // Hanya menyusut lembut pada END (5.25–6.0s).
      const shrinkToPhone = segment(kt, 5.25, 5.95);
      if (kotaVideoWrapRef.current) {
        kotaVideoWrapRef.current.style.opacity = (1 - shrinkToPhone * 0.92).toFixed(3);
        kotaVideoWrapRef.current.style.transform =
          shrinkToPhone > 0.001 ? `scale(${lerp(1, 0.24, shrinkToPhone).toFixed(3)})` : "none";
      }

      // 0.0 – 0.85s OPENING: "Setiap organisasi punya cerita."
      if (kotaOpeningTextRef.current) {
        const oIn = segment(kt, 0.06, 0.32);
        const oOut = segment(kt, 0.68, 0.92);
        kotaOpeningTextRef.current.style.opacity = (oIn * (1 - oOut)).toFixed(3);
        kotaOpeningTextRef.current.style.transform = `translate3d(0, ${(14 * (1 - oIn) - 12 * oOut).toFixed(1)}px, 0)`;
      }

      // 0.85 – 3.55s: 4 pop-up lucu muncul berurutan & tetap tampil bersama,
      // lalu memudar hilang di 3.55 – 3.88s sebelum teks atas Reveal muncul!
      const popExit = segment(kt, 3.55, 3.88);
      ISLAND_AREAS.forEach((area, idx) => {
        const popStart = 0.85 + idx * 0.43;
        const popRaw = clamp((kt - popStart) / 0.4);
        const popScale = popRaw > 0 ? Math.max(0, easeOutBack(popRaw)) : 0;
        const popOp = clamp(popRaw * 2.4) * (1 - popExit);

        // Soft glow ikut menyala lalu memudar bersama bubble
        const glowEl = kotaGlowRefs.current[idx];
        if (glowEl) {
          glowEl.style.opacity = (clamp(popRaw * 1.6) * (1 - popExit)).toFixed(3);
        }

        const tiltDeg = idx % 2 === 0 ? -2.2 : 2.2;
        const tilt = lerp(tiltDeg * 2.2, 0, clamp(popRaw));

        const deskEl = kotaLabelDesktopRefs.current[idx];
        if (deskEl) {
          deskEl.style.opacity = popOp.toFixed(3);
          deskEl.style.transform = `translate(-50%, -100%) scale(${popScale.toFixed(3)}) rotate(${tilt.toFixed(1)}deg)`;
        }

        const mobEl = kotaLabelMobileRefs.current[idx];
        if (mobEl) {
          mobEl.style.opacity = popOp.toFixed(3);
          const originY = area.mobilePlacement === "below" ? "0%" : "-100%";
          mobEl.style.transform = `translate(-50%, ${originY}) scale(${popScale.toFixed(3)}) rotate(${(tilt * 0.6).toFixed(1)}deg)`;
        }
      });

      // 3.78 – 5.38s REVEAL di ATAS (setelah nama-nama organisasi hilang agar tidak bertumpuk)
      if (kotaRevealTextRef.current) {
        const rIn = segment(kt, 3.78, 4.12);
        const rOut = segment(kt, 5.15, 5.45);
        kotaRevealTextRef.current.style.opacity = (rIn * (1 - rOut)).toFixed(3);
        kotaRevealTextRef.current.style.transform = `translate3d(0, ${(14 * (1 - rIn) - 10 * rOut).toFixed(1)}px, 0)`;
      }

      // 5.25 – 6.0s END: cahaya berkumpul di tengah saat pulau menyusut jadi HP
      if (kotaCoreGlowRef.current) {
        const coreT = segment(kt, 5.25, 5.95);
        kotaCoreGlowRef.current.style.opacity = (Math.sin(coreT * Math.PI) * 0.96).toFixed(3);
        kotaCoreGlowRef.current.style.transform = `translate(-50%, -50%) scale(${lerp(0.3, 2.4, coreT).toFixed(3)})`;
      }

      // ==================== PERANGKAT: SCENE 3 → LARUT KE PULAU → KEMBALI JADI HP → FINAL SCENE ====================
      const phoneIn = segment(s, 3.55, 4.35);
      const phoneDissolve = segment(kt, 0.0, 0.4);
      const phoneReturn = segment(kt, 5.45, 6.0);
      const s4Bg = segment(sFinal, 5.55, 6.45);
      const s4Laptop = segment(sFinal, 5.75, 6.80);
      const s4Phone = segment(sFinal, 5.95, 7.00);
      const s4PhoneSwap = segment(sFinal, 5.85, 6.45);

      if (scene4BgRef.current) {
        scene4BgRef.current.style.opacity = s4Bg.toFixed(3);
      }
      if (scene4PhoneScreenRef.current) {
        scene4PhoneScreenRef.current.style.opacity = s4PhoneSwap.toFixed(3);
      }

      // Kanvas seragam 1344×756 untuk Scene 4 desktop agar proporsi identik di 1366×768 & 1920×890 tanpa terpotong
      const canvasScale = Math.min(width / 1344, height / 756);
      if (ctaCanvasRef.current) {
        if (isDesktop) {
          ctaCanvasRef.current.style.transform = `translate3d(-50%, -50%, 0) scale(${canvasScale.toFixed(4)})`;
        } else {
          ctaCanvasRef.current.style.transform = "";
        }
      }

      const laptopTargetScale = (500 / 540) * canvasScale;
      const laptopTargetX = (0.635 - 0.5) * 1344 * canvasScale;
      const laptopTargetY = (0.53 - 0.5) * 756 * canvasScale;

      if (phoneWrapRef.current) {
        // Hitung posisi & skala HP Scene 3 dari tinggi headline aktual (tanpa transform) agar selalu punya jarak lega
        const headlineEl = scene3HeadlineRef.current;
        const headlineParent = headlineEl?.parentElement;
        const headlineBottom =
          headlineEl && headlineParent
            ? headlineParent.offsetTop + headlineEl.offsetHeight
            : isMobile
              ? 152
              : 168;
        const gapFromHeadline = isMobile ? 28 : 40;
        const bottomSafe = isMobile ? 72 : 42;
        const phoneTopMin = headlineBottom + gapFromHeadline;
        const availableCenterH = Math.max(200, height - phoneTopMin - bottomSafe);
        const phoneBaseH = phoneWrapRef.current.offsetHeight || (isMobile ? 435 : 460);
        const maxCenterScale = isMobile ? 0.80 : isDesktop ? 0.90 : 0.86;
        const phoneCenterScale = clamp(availableCenterH / phoneBaseH, 0.50, maxCenterScale);
        const startY = (phoneTopMin + (height - bottomSafe)) / 2 - height / 2;

        const isShortLandscape = !isDesktop && width >= 600 && height < 520;

        // Di desktop, HP Scene 3 bergeser ke kanan lalu memudar keluar digantikan oleh Scene4PhoneSVG (matrix3d)
        const phoneTargetX = isDesktop
          ? (0.87 - 0.5) * 1344 * canvasScale
          : isShortLandscape
            ? width * 0.29
            : 0;

        // Di mobile/tablet, ukur tinggi aktual blok teks CTA agar HP selalu pas di bawahnya & tidak terpotong
        const ctaEl = ctaBoxRef.current;
        const ctaBottom =
          !isDesktop && ctaEl
            ? ctaEl.getBoundingClientRect().top - stageEl.getBoundingClientRect().top + ctaEl.offsetHeight
            : isMobile
              ? 365
              : 380;
        const s4BottomSafe = isMobile ? 48 : 56;
        const s4TopMin = Math.min(height - 130, ctaBottom + (isMobile ? 12 : 20));
        const availableForPhone = Math.max(88, height - s4TopMin - s4BottomSafe);
        const phoneTargetY = isDesktop
          ? (0.62 - 0.5) * 756 * canvasScale
          : isShortLandscape
            ? 34
            : (s4TopMin + (height - s4BottomSafe)) / 2 - height / 2;

        const phoneFinalScale = isDesktop
          ? (190 / 218) * canvasScale
          : isShortLandscape
            ? clamp((height - 140) / phoneBaseH, 0.34, 0.52)
            : clamp(availableForPhone / phoneBaseH, 0.28, isMobile ? 0.66 : 0.76);

        const x = lerp(0, phoneTargetX, s4Phone);
        const y = lerp(startY, phoneTargetY, s4Phone);
        const scale =
          lerp(0.58, phoneCenterScale, phoneIn) *
          lerp(1, 0.62, phoneDissolve * (1 - phoneReturn)) *
          lerp(1, phoneFinalScale / phoneCenterScale, s4Phone);
        const rotY = lerp(16, 0, phoneIn);
        const rotX = lerp(8, 0, phoneIn);

        const desktopHandoff = isDesktop ? 1 - segment(sFinal, 5.85, 6.30) : 1;
        const pOpacity = phoneIn * (1 - phoneDissolve * (1 - phoneReturn)) * desktopHandoff;
        phoneWrapRef.current.style.opacity = pOpacity.toFixed(3);
        phoneWrapRef.current.style.transform = `translate3d(-50%, -50%, 0) translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) perspective(950px) rotateX(${rotX.toFixed(1)}deg) rotateY(${rotY.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
      }

      const animatePiece = (el: HTMLDivElement | null, startS: number, endS: number) => {
        if (!el) return;
        const t = segment(s, startS, endS);
        el.style.opacity = t.toFixed(3);
        el.style.transform = `translate3d(0, ${((1 - t) * 18).toFixed(1)}px, 0) scale(${(0.95 + 0.05 * t).toFixed(3)})`;
      };

      animatePiece(phoneBrandRef.current, 4.05, 4.5);
      animatePiece(phonePhotoRef.current, 4.35, 4.82);
      animatePiece(phoneAgendaRef.current, 4.7, 5.18);
      animatePiece(phoneMembersRef.current, 5.05, 5.55);

      if (laptopWrapRef.current) {
        laptopWrapRef.current.style.opacity = s4Laptop.toFixed(3);
        laptopWrapRef.current.style.transform = `translate3d(${lerp(56, 0, s4Laptop).toFixed(1)}px, ${lerp(18, 0, s4Laptop).toFixed(1)}px, 0)`;
      }
      if (s4PhoneWrapRef.current) {
        s4PhoneWrapRef.current.style.opacity = s4Phone.toFixed(3);
        s4PhoneWrapRef.current.style.transform = `translate3d(${lerp(42, 0, s4Phone).toFixed(1)}px, ${lerp(24, 0, s4Phone).toFixed(1)}px, 0)`;
      }

      void laptopTargetScale;
      void laptopTargetX;
      void laptopTargetY;

      const animateCta = (el: HTMLElement | null, startS: number, endS: number, dist = 20) => {
        if (!el) return;
        const t = segment(sFinal, startS, endS);
        el.style.opacity = t.toFixed(3);
        el.style.transform = `translate3d(0, ${((1 - t) * dist).toFixed(1)}px, 0)`;
      };

      // Urutan masuk Scene 4: laptop → phone → teks baris per baris → underline menggambar diri → tombol terakhir
      animateCta(ctaBadgeRef.current, 6.30, 6.75, 14);
      animateCta(ctaLine1Ref.current, 6.50, 6.95, 22);
      animateCta(ctaLine2Ref.current, 6.68, 7.15, 22);
      if (ctaUnderlinePathRef.current) {
        const drawT = segment(sFinal, 6.95, 7.45);
        ctaUnderlinePathRef.current.style.strokeDashoffset = (UNDERLINE_PATH_LEN * (1 - drawT)).toFixed(2);
      }
      animateCta(ctaDescRef.current, 7.05, 7.50, 18);
      animateCta(ctaButtonsRef.current, 7.35, 7.85, 16);

      if (ctaButtonsRef.current) {
        ctaButtonsRef.current.style.pointerEvents = sFinal >= 7.35 ? "auto" : "none";
      }

      if (skipBtnRef.current) {
        const skipOpacity = 1 - segment(sFinal, 6.8, 7.45);
        skipBtnRef.current.style.opacity = skipOpacity.toFixed(3);
        skipBtnRef.current.style.pointerEvents = skipOpacity > 0.15 ? "auto" : "none";
        skipBtnRef.current.dataset.tone =
          s >= KOTA_START_S && s < KOTA_START_S + KOTA_DURATION_S - 0.25
            ? "dark"
            : s >= 3.85
              ? "light"
              : "dark";
      }

      if (replayBtnRef.current) {
        const showReplay = s >= TOTAL_DURATION_S - 0.1 && phaseRef.current === "done";
        replayBtnRef.current.style.opacity = showReplay ? "1" : "0";
        replayBtnRef.current.style.pointerEvents = showReplay ? "auto" : "none";
      }
    },
    [setNavbarSurface]
  );

  const finishTimeline = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    if (kotaVideoRef.current) {
      kotaVideoRef.current.pause();
    }
    videoPlayingRef.current = false;
    phaseRef.current = "done";
    unlockScroll();
    applyTime(TOTAL_DURATION_S);
  }, [applyTime, unlockScroll]);

  const startTimeline = useCallback(() => {
    if (phaseRef.current !== "idle") return;
    phaseRef.current = "playing";
    lockScroll();
    startTimeRef.current = performance.now();

    const step = (now: number) => {
      const elapsedS = (now - startTimeRef.current) / 1000;
      const clampedS = Math.min(TOTAL_DURATION_S, Math.max(0, elapsedS));
      applyTime(clampedS);

      if (clampedS < TOTAL_DURATION_S) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        finishTimeline();
      }
    };

    rafRef.current = requestAnimationFrame(step);
  }, [applyTime, finishTimeline, lockScroll]);

  const handleReplay = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    if (kotaVideoRef.current) {
      kotaVideoRef.current.pause();
      kotaVideoRef.current.currentTime = 0;
    }
    videoPlayingRef.current = false;
    window.scrollTo({ top: 0, behavior: "auto" });
    phaseRef.current = "idle";
    applyTime(0);
    startTimeline();
  }, [applyTime, startTimeline]);

  // Reset status error saat tema berganti agar video siang/malam dicoba ulang tanpa mengulang timeline hero
  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      setVideoFailed(false);
      setPosterFailed(false);
    });
    if (videoPlayingRef.current && kotaVideoRef.current) {
      kotaVideoRef.current.play().catch(() => {});
    }
    return () => window.cancelAnimationFrame(id);
  }, [isDark]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const wrapperEl = wrapperRef.current;
    if (!wrapperEl) return;

    if (reducedMotion) {
      phaseRef.current = "done";
      const updateReducedSurface = () => {
        const rect = wrapperEl.getBoundingClientRect();
        if (rect.bottom <= 80) {
          setNavbarSurface(null);
        } else {
          setNavbarSurface("light");
        }
      };
      const syncReducedCanvas = () => {
        const canvasEl = reducedCanvasRef.current;
        if (!canvasEl) return;
        const w = wrapperEl.clientWidth;
        const h = wrapperEl.clientHeight;
        if (w >= 1024) {
          const scale = Math.min(w / 1344, h / 756);
          canvasEl.style.transform = `translate3d(-50%, -50%, 0) scale(${scale.toFixed(4)})`;
        } else {
          canvasEl.style.transform = "";
        }
      };
      updateReducedSurface();
      syncReducedCanvas();
      window.addEventListener("scroll", updateReducedSurface, { passive: true });
      window.addEventListener("resize", syncReducedCanvas, { passive: true });
      return () => {
        window.removeEventListener("scroll", updateReducedSurface);
        window.removeEventListener("resize", syncReducedCanvas);
        setNavbarSurface(null);
      };
    }

    if (window.scrollY > 40) {
      finishTimeline();
    } else {
      applyTime(0);
    }

    const onWheel = (e: WheelEvent) => {
      if (phaseRef.current === "done") return;
      if (phaseRef.current === "playing") {
        e.preventDefault();
        return;
      }
      if (e.deltaY > 0) {
        e.preventDefault();
        startTimeline();
      }
    };

    const onTouchStart = (e: TouchEvent) => {
      if (phaseRef.current === "done") return;
      touchStartYRef.current = e.touches[0]?.clientY ?? null;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (phaseRef.current === "done") return;
      if (phaseRef.current === "playing") {
        e.preventDefault();
        return;
      }
      const startY = touchStartYRef.current;
      const currentY = e.touches[0]?.clientY;
      if (startY != null && currentY != null && startY - currentY > 18) {
        touchStartYRef.current = null;
        e.preventDefault();
        startTimeline();
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (phaseRef.current === "done") return;
      if (e.key === "Escape") {
        finishTimeline();
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || tag === "BUTTON" || tag === "A") return;
      if (e.key === "ArrowDown" || e.key === "PageDown" || e.key === " ") {
        e.preventDefault();
        if (phaseRef.current === "idle") {
          startTimeline();
        }
      }
    };

    const onHeroSkip = () => {
      if (phaseRef.current !== "done") {
        finishTimeline();
      }
    };

    const onScrollSyncNavbar = () => {
      if (phaseRef.current !== "done") return;
      const rect = wrapperEl.getBoundingClientRect();
      if (rect.bottom <= 80) {
        setNavbarSurface(null);
      } else {
        setNavbarSurface("light");
      }
    };

    const onResize = () => {
      if (phaseRef.current === "idle") applyTime(0);
      if (phaseRef.current === "done") applyTime(TOTAL_DURATION_S);
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("orgspace:hero-skip", onHeroSkip);
    window.addEventListener("scroll", onScrollSyncNavbar, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });

    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("orgspace:hero-skip", onHeroSkip);
      window.removeEventListener("scroll", onScrollSyncNavbar);
      window.removeEventListener("resize", onResize);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      unlockScroll();
      setNavbarSurface(null);
    };
  }, [applyTime, finishTimeline, reducedMotion, setNavbarSurface, startTimeline, unlockScroll]);

  const handleStageClick = (e: React.MouseEvent<HTMLElement>) => {
    if (phaseRef.current === "done") return;
    const target = e.target as HTMLElement | null;
    if (target?.closest("a, button")) return;
    finishTimeline();
  };

  if (reducedMotion) {
    return (
      <section
        ref={wrapperRef}
        id="fitur-showcase"
        aria-label="Hero OrgSpace"
        className="relative w-full min-h-[100svh] lg:h-[100svh] overflow-hidden text-[#0B1B3A] dark:text-[#F2F6FF] pt-24 pb-12 lg:p-0"
      >
        <Scene4Background />

        {/* Versi desktop: kanvas 1344×756 terpusat & diskalakan seragam */}
        <div
          ref={reducedCanvasRef}
          className="hidden lg:block relative lg:absolute lg:left-1/2 lg:top-1/2 z-10 w-[1344px] h-[756px] origin-center"
        >
          <span className="absolute z-30 left-[6%] top-[21%] inline-flex items-center gap-1.5 rounded-full border border-[#1677FF]/35 dark:border-[#38E1FF]/40 bg-white/95 dark:bg-[rgba(16,28,51,0.72)] px-4 py-1.5 text-[13px] font-bold tracking-wide text-[#0B5ED7] dark:text-[#38E1FF] shadow-xs dark:shadow-[0_0_20px_-8px_rgba(56,225,255,0.45)] backdrop-blur-md">
            <SparkleIcon className="h-3.5 w-3.5 text-[#1677FF] dark:text-[#38E1FF]" />
            Saatnya Mulai Berkreasi
          </span>

          <h1 className="absolute z-30 left-[6%] top-[28%] w-[41%] font-sans text-[49px] font-extrabold leading-[1.1] tracking-[-0.03em] text-[#0B1B3A] dark:text-[#F2F6FF]">
            <span className="block">
              Ide Website-mu
              <br />
              Layak Jadi Nyata.
            </span>
            <span className="block mt-1 hero-s4-headline-gradient">
              Yuk, Wujudkan
              <br />
              Bersama{" "}
              <span className="relative inline-block">
                OrgSpace!
                <OrgSpaceUnderline drawn />
              </span>
            </span>
          </h1>

          <p className="absolute z-30 left-[6%] top-[64%] w-[36%] text-[15.5px] leading-[1.52] text-[#52607A] dark:text-[#A9B8D4]">
            Dengan OrgSpace, kamu bisa membuat website profesional tanpa perlu coding. Pilih desain, atur konten, dan bangun kehadiran online-mu dengan lebih mudah dan cepat.
          </p>

          <div className="absolute z-30 left-[6%] top-[77%] flex items-center gap-3.5">
            <a
              href="/downloads/orgspace.apk"
              download="orgspace.apk"
              className="night-btn-glow night-btn-orange inline-flex h-[50px] items-center justify-center gap-2 rounded-full bg-[#FF6A00] px-7 text-[15px] font-extrabold text-[#0B1B3A] shadow-[0_14px_28px_-10px_rgba(255,106,0,0.55)] hover:bg-[#FF7A1A] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1677FF] whitespace-nowrap"
            >
              <RocketIcon className="h-4 w-4 shrink-0" />
              <span>Mulai Gratis</span>
              <ArrowRightIcon className="h-4 w-4 shrink-0" />
            </a>
            <Link
              href="/docs"
              className="night-btn-glow night-btn-cyan inline-flex h-[50px] items-center justify-center gap-2 rounded-full border-[1.5px] border-[#0B1B3A]/85 dark:border-[#38E1FF]/45 bg-white dark:bg-[rgba(16,28,51,0.72)] px-7 text-[15px] font-bold text-[#0B1B3A] dark:text-[#F2F6FF] shadow-xs hover:border-[#1677FF] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1677FF] backdrop-blur-md whitespace-nowrap"
            >
              <PlayCircleIcon className="h-4 w-4 text-[#0B1B3A] dark:text-[#38E1FF] shrink-0" />
              <span>Lihat Demo</span>
            </Link>
          </div>

          <div className="pointer-events-none absolute inset-0 z-10">
            <Scene4LaptopSVG />
          </div>

          <div className="pointer-events-none absolute inset-0 z-20">
            <Scene4PhoneSVG />
          </div>
        </div>

        {/* Versi mobile & tablet: teks di atas, hanya HP di bawah, scrollable */}
        <div className="lg:hidden relative z-10 mx-auto flex max-w-[520px] flex-col items-center px-5 sm:px-8 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1677FF]/35 dark:border-[#38E1FF]/40 bg-white/95 dark:bg-[rgba(16,28,51,0.72)] px-3.5 py-1.5 text-xs font-bold tracking-wide text-[#0B5ED7] dark:text-[#38E1FF] shadow-xs dark:shadow-[0_0_20px_-8px_rgba(56,225,255,0.45)] backdrop-blur-md">
            <SparkleIcon className="h-3.5 w-3.5 text-[#1677FF] dark:text-[#38E1FF]" />
            Saatnya Mulai Berkreasi
          </span>
          <h1 className="mt-4 font-sans text-[30px] sm:text-[38px] font-extrabold leading-[1.1] tracking-[-0.03em] text-[#0B1B3A] dark:text-[#F2F6FF]">
            <span className="block">Ide Website-mu Layak Jadi Nyata.</span>
            <span className="block mt-1.5 hero-s4-headline-gradient">
              Yuk, Wujudkan Bersama{" "}
              <span className="relative inline-block">
                OrgSpace!
                <OrgSpaceUnderline drawn />
              </span>
            </span>
          </h1>
          <p className="mt-5 text-sm sm:text-base leading-[1.58] text-[#52607A] dark:text-[#A9B8D4]">
            Dengan OrgSpace, kamu bisa membuat website profesional tanpa perlu coding. Pilih desain, atur konten, dan bangun kehadiran online-mu dengan lebih mudah dan cepat.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <a
              href="/downloads/orgspace.apk"
              download="orgspace.apk"
              className="night-btn-glow night-btn-orange inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#FF6A00] px-6 text-sm font-extrabold text-[#0B1B3A] shadow-[0_12px_24px_-10px_rgba(255,106,0,0.55)] hover:bg-[#FF7A1A] transition-colors whitespace-nowrap"
            >
              <RocketIcon className="h-4 w-4 shrink-0" />
              <span>Mulai Gratis</span>
              <ArrowRightIcon className="h-4 w-4 shrink-0" />
            </a>
            <Link
              href="/docs"
              className="night-btn-glow night-btn-cyan inline-flex h-11 items-center justify-center gap-2 rounded-full border-[1.5px] border-[#0B1B3A]/85 dark:border-[#38E1FF]/45 bg-white dark:bg-[rgba(16,28,51,0.72)] px-6 text-sm font-bold text-[#0B1B3A] dark:text-[#F2F6FF] shadow-xs hover:border-[#1677FF] transition-colors backdrop-blur-md whitespace-nowrap"
            >
              <PlayCircleIcon className="h-4 w-4 text-[#0B1B3A] dark:text-[#38E1FF] shrink-0" />
              <span>Lihat Demo</span>
            </Link>
          </div>
          <div className="mt-8 w-[190px] sm:w-[216px] aspect-[9/19]">
            <PhoneMockup variant="final" />
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      ref={wrapperRef}
      id="fitur-showcase"
      aria-label="Cerita utama OrgSpace"
      onClick={handleStageClick}
      className="relative w-full h-[100svh] bg-[#07101F] dark:bg-[#050F1D]"
    >
      <div
        ref={stageRef}
        className="relative h-[100svh] w-full overflow-hidden bg-[#07101F] dark:bg-[#050F1D] text-white"
        style={{ perspective: "1200px" }}
      >
        {/* LATAR SCENE 1 & 2 */}
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <div
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(58% 52% at 50% 48%, rgba(22, 119, 255, 0.25) 0%, rgba(7, 16, 31, 0) 70%), radial-gradient(40% 35% at 14% 18%, rgba(140, 194, 255, 0.14) 0%, transparent 72%), radial-gradient(36% 32% at 86% 80%, rgba(255, 106, 0, 0.10) 0%, transparent 72%)",
            }}
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse 88% 82% at 50% 50%, transparent 45%, rgba(3, 8, 18, 0.70) 100%)",
            }}
          />
        </div>

        {/* LATAR SCENE 3 & 4 */}
        <div
          ref={lightSurfaceRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-0 will-change-transform bg-gradient-to-br from-[#F7FAFF] via-[#F0F6FF] to-[#EAF2FF] dark:from-[#050F1D] dark:via-[#07152B] dark:to-[#050F1D]"
        >
          <div
            className="absolute inset-0 dark:opacity-80"
            style={{
              background:
                "radial-gradient(54% 48% at 74% 48%, rgba(56, 225, 255, 0.22) 0%, transparent 72%), radial-gradient(40% 38% at 16% 24%, rgba(124, 108, 255, 0.16) 0%, transparent 72%)",
            }}
          />
        </div>

        {/* LATAR KHUSUS SCENE 4 (MEMUDAR MASUK SAAT FINAL STATE) */}
        <div
          ref={scene4BgRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-0 will-change-opacity"
        >
          <Scene4Background />
        </div>

        {/* 14 OBJEK CLAY (SCENE 1 & 2) */}
        <div className="pointer-events-none absolute inset-0" style={{ transformStyle: "preserve-3d" }} aria-hidden="true">
          {SCATTERED_OBJECTS.map((obj, idx) => {
            const visClass =
              obj.visibility === "all"
                ? "block"
                : obj.visibility === "tablet+"
                  ? "hidden md:block"
                  : "hidden lg:block";
            return (
              <div
                key={obj.id}
                ref={(el) => {
                  objectRefs.current[idx] = el;
                }}
                className={`absolute left-1/2 top-1/2 will-change-transform backface-hidden ${visClass}`}
                style={{
                  transformStyle: "preserve-3d",
                  transform: "translate3d(-50%, -50%, 0)",
                  zIndex: 10 + Math.round((obj.depthZ + 40) / 10),
                }}
              >
                <div className="hero-obj-drop" style={{ animationDelay: `${obj.dropDelayMs}ms` }}>
                  <div className={obj.floatClass}>{obj.render()}</div>
                </div>
              </div>
            );
          })}
        </div>

        {/* HALO & CINCIN ORBIT (SCENE 2) */}
        <div
          ref={logoGlowRef}
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 h-[320px] w-[320px] sm:h-[440px] sm:w-[440px] rounded-full opacity-0 will-change-transform"
          style={{
            transform: "translate3d(-50%, -50%, 0) scale(0.72)",
            background:
              "radial-gradient(circle, rgba(140, 194, 255, 0.48) 0%, rgba(22, 119, 255, 0.30) 38%, rgba(22, 119, 255, 0) 72%)",
          }}
        >
          <div className="hero-orbit-glow h-full w-full rounded-full" />
        </div>

        <div
          ref={orbitRingRef}
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 h-[280px] w-[280px] sm:h-[420px] sm:w-[420px] lg:h-[520px] lg:w-[520px] rounded-full border border-[#8CC2FF]/35 opacity-0 will-change-transform"
          style={{
            transform: "translate3d(-50%, -50%, 0) rotateX(68deg) scale(1)",
            boxShadow: "0 0 36px rgba(22, 119, 255, 0.22), inset 0 0 24px rgba(140, 194, 255, 0.14)",
          }}
        />

        {/* BLUE LIGHT BURST (SCENE 3) */}
        <div
          ref={burstGlowRef}
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 z-15 h-[420px] w-[420px] sm:h-[540px] sm:w-[540px] rounded-full opacity-0 will-change-transform"
          style={{
            transform: "translate3d(-50%, -50%, 0) scale(0.15)",
            background:
              "radial-gradient(circle, rgba(255, 255, 255, 0.9) 0%, rgba(140, 194, 255, 0.78) 26%, rgba(22, 119, 255, 0.45) 50%, rgba(22, 119, 255, 0) 74%)",
          }}
        />
        <div
          ref={burstRingRef}
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 z-15 h-[280px] w-[280px] sm:h-[380px] sm:w-[380px] rounded-full border-2 border-[#8CC2FF]/80 opacity-0 will-change-transform"
          style={{ transform: "translate3d(-50%, -50%, 0) scale(0.25)" }}
        />

        {/* LOGO ORGSPACE 3D (SCENE 2 → MORPH SCENE 3) */}
        <div
          ref={logoWrapRef}
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 z-30 opacity-0 will-change-transform"
          style={{ perspective: "900px", transform: "translate3d(-50%, -50%, 0) scale(0.4)" }}
        >
          <div
            ref={logoCoreRef}
            className="relative flex h-28 w-28 sm:h-36 sm:w-36 lg:h-40 lg:w-40 items-center justify-center rounded-[32px] border border-[#8CC2FF]/45 bg-gradient-to-br from-[#1B3A6B]/95 via-[#0E2244]/95 to-[#07101F]/95 shadow-[0_28px_60px_-14px_rgba(22,119,255,0.55),inset_2px_3px_10px_rgba(255,255,255,0.28)]"
            style={{ transformStyle: "preserve-3d" }}
          >
            <Image
              src="/images/orgspace-emblem.png"
              alt=""
              width={90}
              height={96}
              className="h-16 w-auto sm:h-20 lg:h-24 object-contain select-none drop-shadow-[0_12px_24px_rgba(22,119,255,0.45)]"
              priority
            />
          </div>
        </div>

        {/* HEADLINES SCENE 1, 2, 3 */}
        <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center px-6 sm:px-10">
          <div ref={scene1HeadlineRef} className="max-w-[780px] text-center will-change-transform">
            <h1 className="font-sans text-[34px] sm:text-[40px] lg:text-[56px] xl:text-[64px] font-extrabold leading-[1.08] tracking-[-0.03em] text-white drop-shadow-[0_10px_30px_rgba(3,8,18,0.65)]">
              Info organisasimu masih tercecer di mana-mana?
            </h1>
          </div>
        </div>

        <div className="pointer-events-none absolute inset-x-0 top-[20%] sm:top-[18%] lg:top-[16%] z-20 flex justify-center px-6">
          <div ref={scene2HeadlineRef} className="max-w-[680px] text-center opacity-0 will-change-transform">
            <p className="font-sans text-[34px] sm:text-[40px] lg:text-[56px] xl:text-[64px] font-extrabold leading-[1.08] tracking-[-0.03em] text-white">
              Satukan semuanya.
            </p>
          </div>
        </div>

        <div className="pointer-events-none absolute inset-x-0 top-[92px] sm:top-[104px] lg:top-[108px] z-20 flex justify-center px-6">
          <div ref={scene3HeadlineRef} className="max-w-[980px] text-center opacity-0 will-change-transform">
            <p className="font-sans text-[26px] sm:text-[34px] lg:text-[42px] xl:text-[48px] font-extrabold leading-[1.1] tracking-[-0.03em] text-[#0B1B3A] dark:text-[#F2F6FF]">
              Satu website untuk semua ceritanya.
            </p>
          </div>
        </div>

        {/* ==================== SCENE "KOTA ORGANISASI" (10.0s VIDEO 16:9 TAJAM, TANPA ZOOM/PAN) ==================== */}
        <div
          ref={kotaLayerRef}
          aria-hidden="true"
          className="hero-kota-bg pointer-events-none absolute inset-0 z-22 flex flex-col items-center justify-center overflow-hidden opacity-0 p-0 md:pt-[152px] md:pb-[56px] md:px-6"
          style={{ visibility: "hidden" }}
        >
          {/* Teks Opening (0.0 – 1.2s) di atas kotak 16:9, aman dari navbar */}
          <div className="pointer-events-none absolute inset-x-0 top-[76px] sm:top-[88px] md:top-[92px] z-30 flex justify-center px-5">
            <div ref={kotaOpeningTextRef} className="max-w-[760px] text-center opacity-0 will-change-transform">
              <p className="font-sans text-[22px] sm:text-[30px] lg:text-[36px] font-extrabold leading-[1.1] tracking-[-0.03em] text-white drop-shadow-[0_4px_18px_rgba(3,12,32,0.75)]">
                Setiap organisasi punya cerita.
              </p>
            </div>
          </div>

          {/* Teks Reveal tetap di ATAS (muncul setelah 4 bubble nama menghilang, sehingga tidak pernah menimpa!) */}
          <div className="pointer-events-none absolute inset-x-0 top-[76px] sm:top-[88px] md:top-[92px] z-30 flex justify-center px-5">
            <div ref={kotaRevealTextRef} className="max-w-[780px] text-center opacity-0 will-change-transform">
              <p className="font-sans text-[20px] sm:text-[28px] lg:text-[34px] font-extrabold leading-[1.12] tracking-[-0.03em] text-white drop-shadow-[0_4px_18px_rgba(3,12,32,0.75)]">
                Apa pun organisasimu, ada ruangnya di sini.
              </p>
            </div>
          </div>

          {/* Kotak 16:9 terpusat: mobile 110vw (tanpa crop), desktop/tablet tetap seperti semula */}
          <div
            ref={kotaVideoWrapRef}
            className="relative w-[110vw] md:w-full max-md:max-w-none max-md:max-h-none md:max-w-[min(1600px,calc((100svh-210px)*16/9),100%)] md:max-h-[min(900px,calc(100svh-210px))] shrink-0 aspect-[16/9] will-change-transform"
          >
            {/* Feathered mask identik di light & dark mode — tidak ada gaya khusus dark mode pada pulau */}
            <div className="night-island-frame relative h-full w-full overflow-hidden">
              {!videoFailed ? (
                <video
                  key={`kota-vid-${kotaThemeKey}`}
                  ref={kotaVideoRef}
                  poster={kotaPosterSrc}
                  autoPlay
                  muted
                  loop
                  playsInline
                  preload="auto"
                  onError={() => setVideoFailed(true)}
                  className="h-full w-full object-contain"
                >
                  <source src={kotaVideoSrc} type="video/mp4" onError={() => setVideoFailed(true)} />
                </video>
              ) : !posterFailed ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={`kota-poster-${kotaThemeKey}`}
                  src={kotaPosterSrc}
                  alt="Ilustrasi Kota Organisasi OrgSpace"
                  onError={() => setPosterFailed(true)}
                  className="h-full w-full object-contain"
                />
              ) : (
                <div className="h-full w-full bg-[#0A2552]/40" />
              )}

              {/* Soft glow per area (tanpa lapisan dim hitam) */}
              {ISLAND_AREAS.map((area, idx) => (
                <div
                  key={`glow-${area.id}`}
                  ref={(el) => {
                    kotaGlowRefs.current[idx] = el;
                  }}
                  className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full opacity-0"
                  style={{
                    left: `${area.glowX}%`,
                    top: `${area.glowY}%`,
                    width: `${area.glowRadius * 2}%`,
                    height: `${area.glowRadius * 2.6}%`,
                    background: `radial-gradient(ellipse at center, ${area.glowColor} 0%, transparent 72%)`,
                  }}
                />
              ))}
            </div>

            {/* Pop-up lucu Desktop/Tablet (>= 768px): TIDAK DIUBAH */}
            {ISLAND_AREAS.map((area, idx) => (
              <div
                key={`desk-lbl-${area.id}`}
                ref={(el) => {
                  kotaLabelDesktopRefs.current[idx] = el;
                }}
                className="pointer-events-none hidden md:flex absolute z-30 flex-col items-center gap-1 rounded-[16px] border-2 border-white/95 dark:border-[#38E1FF]/40 bg-white/94 dark:bg-[rgba(16,28,51,0.85)] dark:backdrop-blur-md px-3 py-2 text-center shadow-[0_12px_26px_-8px_rgba(11,27,58,0.26)] dark:shadow-[0_0_24px_-8px_rgba(56,225,255,0.42)] origin-bottom opacity-0 will-change-transform"
                style={{
                  left: `${area.labelX}%`,
                  top: `${area.labelY}%`,
                  transform: "translate(-50%, -100%) scale(0)",
                }}
              >
                <p className="inline-flex items-center gap-1.5 font-sans text-[13px] lg:text-[15px] font-extrabold leading-tight tracking-[-0.02em] text-[#0B1B3A] dark:text-[#F2F6FF] whitespace-nowrap">
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: area.accent }}
                  />
                  {area.name}
                </p>
                <div className="flex flex-col items-center gap-0.5">
                  {area.templates.map((tpl) => (
                    <span
                      key={tpl}
                      className="rounded-full bg-[#EDF4FF] dark:bg-[#1677FF]/22 px-2 py-0.5 text-[9px] lg:text-[10px] font-bold text-[#1E3A68] dark:text-[#DCEBFF] whitespace-nowrap"
                    >
                      {tpl}
                    </span>
                  ))}
                </div>
                {/* Ekor kecil pop-up bubble */}
                <span
                  aria-hidden="true"
                  className="absolute -bottom-[6px] left-1/2 -translate-x-1/2 h-3 w-3 rotate-45 rounded-[2px] bg-white/94 dark:bg-[rgba(16,28,51,0.92)] border-r-2 border-b-2 border-white/95 dark:border-[#38E1FF]/40"
                />
              </div>
            ))}

            {/* Pop-up ringkas Mobile (< 768px): langsung di atas pulau dengan garis penunjuk bertingkat */}
            {ISLAND_AREAS.map((area, idx) => {
              const isBelow = area.mobilePlacement === "below";
              return (
                <div
                  key={`mob-lbl-${area.id}`}
                  ref={(el) => {
                    kotaLabelMobileRefs.current[idx] = el;
                  }}
                  className={`pointer-events-none flex md:hidden absolute z-30 flex-col items-center opacity-0 will-change-transform ${
                    isBelow ? "origin-top" : "origin-bottom"
                  }`}
                  style={{
                    left: `${area.mobileX}%`,
                    top: `${area.mobileY}%`,
                    transform: isBelow ? "translate(-50%, 0%) scale(0)" : "translate(-50%, -100%) scale(0)",
                  }}
                >
                  {isBelow && (
                    <div className="flex flex-col items-center" aria-hidden="true">
                      <span
                        className="h-2 w-2 rounded-full border border-white dark:border-[#050F1D] shadow-xs"
                        style={{ backgroundColor: area.accent }}
                      />
                      <span
                        className="w-[1.5px] rounded-full opacity-90"
                        style={{ height: `${area.mobileStemPx}px`, backgroundColor: area.accent }}
                      />
                    </div>
                  )}

                  <div className="w-max max-w-[106px] min-[360px]:max-w-[112px] flex flex-col items-center gap-0.5 rounded-[12px] border border-white/95 dark:border-[#38E1FF]/45 bg-white/94 dark:bg-[rgba(16,28,51,0.88)] dark:backdrop-blur-md px-2 py-1.5 text-center shadow-[0_8px_18px_-6px_rgba(11,27,58,0.28)] dark:shadow-[0_0_18px_-6px_rgba(56,225,255,0.44)]">
                    <p className="inline-flex items-center justify-center gap-1 font-sans text-[12px] font-bold leading-tight text-[#0B1B3A] dark:text-[#F2F6FF] whitespace-nowrap">
                      <span
                        className="h-2 w-2 rounded-full shrink-0"
                        style={{ backgroundColor: area.accent }}
                      />
                      {area.name}
                    </p>
                    <div className="flex flex-col items-center gap-0.5">
                      {area.templates.map((tpl) => (
                        <span
                          key={tpl}
                          className="text-[9.5px] min-[360px]:text-[10px] font-semibold leading-[1.12] min-[360px]:leading-[1.15] text-[#1E3A68] dark:text-[#DCEBFF]"
                        >
                          {tpl}
                        </span>
                      ))}
                    </div>
                  </div>

                  {!isBelow && (
                    <div className="flex flex-col items-center" aria-hidden="true">
                      <span
                        className={`w-[1.5px] rounded-full opacity-90 ${
                          area.id === "kampus"
                            ? "h-[78px] min-[360px]:h-[88px]"
                            : area.id === "sekolah"
                              ? "h-[16px] min-[360px]:h-[26px]"
                              : "h-[10px] min-[360px]:h-[22px]"
                        }`}
                        style={{ backgroundColor: area.accent }}
                      />
                      <span
                        className="h-2 w-2 rounded-full border border-white dark:border-[#050F1D] shadow-xs"
                        style={{ backgroundColor: area.accent }}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Cahaya berkumpul di tengah (END 9.0–10.0s) */}
          <div
            ref={kotaCoreGlowRef}
            className="pointer-events-none absolute left-1/2 top-1/2 z-25 h-40 w-40 rounded-full opacity-0 blur-xl will-change-transform"
            style={{
              background:
                "radial-gradient(circle, #FFFFFF 0%, #8CC2FF 38%, rgba(22,119,255,0.35) 62%, transparent 80%)",
            }}
          />
        </div>

        {/* HP CSS (SCENE 3 & MOBILE/TABLET FINAL SCENE) */}
        <div
          ref={phoneWrapRef}
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 z-25 w-[206px] sm:w-[228px] lg:w-[208px] xl:w-[218px] aspect-[9/19] opacity-0 will-change-transform"
          style={{ transform: "translate3d(-50%, -50%, 0) perspective(950px) scale(0.58)", transformStyle: "preserve-3d" }}
        >
          <PhoneMockup
            brandRef={phoneBrandRef}
            photoRef={phonePhotoRef}
            agendaRef={phoneAgendaRef}
            membersRef={phoneMembersRef}
            finalScreenRef={scene4PhoneScreenRef}
          />
        </div>

        {/* KONTEN CTA & PERANGKAT SVG MATRIX3D FINAL SCENE (desktop: kanvas 1344×756 diskalakan seragam) */}
        <div
          data-s4-cta-layer
          className="pointer-events-none absolute inset-0 z-30 flex items-start lg:block justify-center pt-[76px] sm:pt-[96px] lg:pt-0 [@media(max-height:520px)_and_(min-width:600px)_and_(max-width:1023px)]:items-center [@media(max-height:520px)_and_(min-width:600px)_and_(max-width:1023px)]:pt-[78px] [@media(max-height:520px)_and_(min-width:600px)_and_(max-width:1023px)]:pb-[10px]"
        >
          <div
            ref={ctaCanvasRef}
            className="w-full lg:absolute lg:left-1/2 lg:top-1/2 lg:w-[1344px] lg:h-[756px] lg:origin-center"
          >
            {/* Laptop & HP SVG + layar matrix3d presisi (hanya desktop, di belakang teks kiri) */}
            <div
              ref={laptopWrapRef}
              aria-hidden="true"
              className="pointer-events-none hidden lg:block absolute inset-0 z-10 opacity-0 will-change-transform"
            >
              <Scene4LaptopSVG />
            </div>
            <div
              ref={s4PhoneWrapRef}
              aria-hidden="true"
              className="pointer-events-none hidden lg:block absolute inset-0 z-20 opacity-0 will-change-transform"
            >
              <Scene4PhoneSVG />
            </div>

            <div
              ref={ctaBoxRef}
              className="relative z-30 mx-auto lg:mx-0 max-w-[500px] lg:max-w-none px-5 sm:px-8 lg:px-0 text-center lg:text-left lg:contents [@media(max-height:520px)_and_(min-width:600px)_and_(max-width:1023px)]:mx-0 [@media(max-height:520px)_and_(min-width:600px)_and_(max-width:1023px)]:ml-[4%] [@media(max-height:520px)_and_(min-width:600px)_and_(max-width:1023px)]:max-w-[54%] [@media(max-height:520px)_and_(min-width:600px)_and_(max-width:1023px)]:text-left"
            >
              <div
                ref={ctaBadgeRef}
                className="opacity-0 will-change-transform lg:absolute lg:z-30 lg:left-[6%] lg:top-[21%]"
              >
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1677FF]/35 dark:border-[#38E1FF]/40 bg-white/95 dark:bg-[rgba(16,28,51,0.72)] px-3.5 sm:px-4 py-1 sm:py-1.5 text-[11px] sm:text-xs lg:text-[13px] font-bold tracking-wide text-[#0B5ED7] dark:text-[#38E1FF] shadow-xs dark:shadow-[0_0_20px_-8px_rgba(56,225,255,0.45)] backdrop-blur-md">
                  <SparkleIcon className="h-3.5 w-3.5 text-[#1677FF] dark:text-[#38E1FF]" />
                  Saatnya Mulai Berkreasi
                </span>
              </div>

              <h2 className="mt-2.5 sm:mt-4 lg:mt-0 [@media(max-height:520px)_and_(max-width:1023px)]:mt-2 lg:absolute lg:z-30 lg:left-[6%] lg:top-[28%] lg:w-[41%] font-sans text-[24px] min-[360px]:text-[27px] sm:text-[36px] [@media(max-height:520px)_and_(max-width:1023px)]:text-[22px] lg:text-[49px] font-extrabold leading-[1.1] tracking-[-0.03em] text-[#0B1B3A] dark:text-[#F2F6FF]">
                <span ref={ctaLine1Ref} className="block opacity-0 will-change-transform">
                  Ide Website-mu
                  <br className="hidden lg:inline" />{" "}
                  Layak Jadi Nyata.
                </span>
                <span
                  ref={ctaLine2Ref}
                  className="block mt-1.5 lg:mt-1 opacity-0 will-change-transform hero-s4-headline-gradient"
                >
                  Yuk, Wujudkan
                  <br className="hidden lg:inline" />{" "}
                  Bersama{" "}
                  <span className="relative inline-block">
                    OrgSpace!
                    <OrgSpaceUnderline pathRef={ctaUnderlinePathRef} />
                  </span>
                </span>
              </h2>

              <p
                ref={ctaDescRef}
                className="mt-2.5 sm:mt-6 lg:mt-0 [@media(max-height:520px)_and_(max-width:1023px)]:mt-2 lg:absolute lg:z-30 lg:left-[6%] lg:top-[64%] lg:w-[36%] text-[14px] [@media(max-height:520px)_and_(max-width:1023px)]:text-[13px] sm:text-[15px] lg:text-[15.5px] leading-[1.45] sm:leading-[1.5] text-[#52607A] dark:text-[#A9B8D4] opacity-0 will-change-transform"
              >
                Dengan OrgSpace, kamu bisa membuat website profesional tanpa perlu coding. Pilih desain, atur konten, dan bangun kehadiran online-mu dengan lebih mudah dan cepat.
              </p>

              <div
                ref={ctaButtonsRef}
                className="mt-3 sm:mt-7 lg:mt-0 [@media(max-height:520px)_and_(max-width:1023px)]:mt-3 lg:absolute lg:z-30 lg:left-[6%] lg:top-[77%] flex flex-nowrap sm:flex-wrap items-center justify-center lg:justify-start [@media(max-height:520px)_and_(min-width:600px)_and_(max-width:1023px)]:justify-start gap-2 sm:gap-3.5 opacity-0 will-change-transform pointer-events-none"
              >
                <a
                  href="/downloads/orgspace.apk"
                  download="orgspace.apk"
                  className="night-btn-glow night-btn-orange inline-flex h-11 sm:h-12 lg:h-[50px] items-center justify-center gap-1.5 sm:gap-2 rounded-full bg-[#FF6A00] px-4 sm:px-6 lg:px-7 text-[13px] sm:text-[15px] font-extrabold text-[#0B1B3A] shadow-[0_14px_28px_-10px_rgba(255,106,0,0.55)] transition-transform duration-200 hover:-translate-y-0.5 hover:bg-[#FF7A1A] active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1677FF] whitespace-nowrap"
                >
                  <RocketIcon className="h-4 w-4 shrink-0" />
                  <span>Mulai Gratis</span>
                  <ArrowRightIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                </a>

                <Link
                  href="/docs"
                  className="night-btn-glow night-btn-cyan inline-flex h-11 sm:h-12 lg:h-[50px] items-center justify-center gap-1.5 sm:gap-2 rounded-full border-[1.5px] border-[#0B1B3A]/85 dark:border-[#38E1FF]/45 bg-white dark:bg-[rgba(16,28,51,0.72)] px-4 sm:px-6 lg:px-7 text-[13px] sm:text-[15px] font-bold text-[#0B1B3A] dark:text-[#F2F6FF] shadow-[0_8px_20px_-10px_rgba(11,27,58,0.16)] transition-transform duration-200 hover:-translate-y-0.5 hover:border-[#1677FF] active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1677FF] backdrop-blur-md whitespace-nowrap"
                >
                  <PlayCircleIcon className="h-4 w-4 text-[#0B1B3A] dark:text-[#38E1FF] shrink-0" />
                  <span>Lihat Demo</span>
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* BOTTOM BAR: HINT SCENE 1 + LEWATI + PUTAR ULANG */}
        <div className="pointer-events-none absolute inset-x-0 bottom-[max(1.25rem,env(safe-area-inset-bottom))] sm:bottom-8 z-40 flex items-center justify-between sm:justify-center px-4 sm:px-8">
          <div ref={scrollHintRef} className="will-change-transform">
            <p className="hero-scroll-cue inline-flex items-center gap-2 rounded-full border border-[#8CC2FF]/25 bg-[#0B1B3A]/60 px-3.5 sm:px-4 py-2 text-[12px] sm:text-sm font-semibold text-[#DCEBFF] backdrop-blur-md whitespace-nowrap">
              Scroll untuk merapikan ↓
            </p>
          </div>

          <button
            ref={replayBtnRef}
            type="button"
            onClick={handleReplay}
            className="absolute left-4 sm:left-8 inline-flex min-h-[44px] sm:min-h-0 items-center gap-1.5 rounded-full border border-[#1677FF]/25 dark:border-[#8CC2FF]/35 bg-white/82 dark:bg-[#0B1B3A]/82 px-3.5 py-2 text-xs font-bold text-[#0B1B3A] dark:text-white backdrop-blur-md transition-opacity hover:border-[#1677FF] cursor-pointer whitespace-nowrap opacity-0 pointer-events-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1677FF]"
          >
            ↻ Putar ulang
          </button>

          <button
            ref={skipBtnRef}
            type="button"
            data-tone="dark"
            onClick={finishTimeline}
            className="pointer-events-auto absolute right-4 sm:right-8 inline-flex min-h-[44px] sm:min-h-0 items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-bold backdrop-blur-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1677FF] cursor-pointer whitespace-nowrap data-[tone=dark]:border-[#8CC2FF]/35 data-[tone=dark]:bg-[#0B1B3A]/72 data-[tone=dark]:text-white data-[tone=dark]:hover:bg-[#1677FF]/40 data-[tone=light]:border-[#1677FF]/28 data-[tone=light]:bg-white/80 data-[tone=light]:text-[#0B1B3A] data-[tone=light]:hover:bg-white dark:data-[tone=light]:border-[#8CC2FF]/35 dark:data-[tone=light]:bg-[#0B1B3A]/80 dark:data-[tone=light]:text-white"
          >
            Lewati
          </button>
        </div>
      </div>
    </section>
  );
}
