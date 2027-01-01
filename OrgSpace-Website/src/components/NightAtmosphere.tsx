"use client";

import { useEffect, useRef, useState } from "react";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  color: string;
}

const PARTICLE_COLORS = ["#38E1FF", "#1677FF", "#7C6CFF", "#8CC2FF"];

/**
 * Atmosfer global khusus mode gelap ("OrgSpace Night"):
 * - Grid teknologi tipis (CSS fixed)
 * - Satu kanvas fixed dengan partikel lambat (40 desktop, 15 mobile)
 * - Scroll progress bar tipis bercahaya di tepi atas layar
 *
 * Seluruh efek otomatis mati & disembunyikan saat mode terang, tab tidak aktif,
 * atau prefers-reduced-motion aktif.
 */
export function NightAtmosphere() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);

  const [isDark, setIsDark] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  // Pantau class "dark" pada <html> agar berpindah halus tanpa reload
  useEffect(() => {
    const syncTheme = () => {
      setIsDark(document.documentElement.classList.contains("dark"));
    };
    syncTheme();

    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-theme"] });
    window.addEventListener("orgspace_theme_change", syncTheme);
    return () => {
      observer.disconnect();
      window.removeEventListener("orgspace_theme_change", syncTheme);
    };
  }, []);

  // Pantau prefers-reduced-motion
  useEffect(() => {
    const mqMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      setReducedMotion(mqMotion.matches);
    };
    sync();

    mqMotion.addEventListener("change", sync);
    return () => {
      mqMotion.removeEventListener("change", sync);
    };
  }, []);

  // Scroll progress bar tipis bercahaya di atas layar (hanya aktif di dark mode)
  useEffect(() => {
    if (!isDark) return;
    let rafId = 0;

    const updateProgress = () => {
      rafId = 0;
      const bar = progressRef.current;
      if (!bar) return;
      const scrollTop = window.scrollY;
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, scrollTop / maxScroll)) : 0;
      bar.style.transform = `scaleX(${ratio.toFixed(4)})`;
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateProgress);
    };

    updateProgress();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [isDark]);

  // Kanvas partikel lambat: 40 desktop, 15 mobile; berhenti saat tab tersembunyi / light mode / reduced motion
  useEffect(() => {
    if (!isDark || reducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;
    let particles: Particle[] = [];

    const createParticles = (count: number) => {
      particles = Array.from({ length: count }, (_, i) => {
        const seed = (i + 1) * 7919;
        const r1 = ((seed * 13) % 997) / 997;
        const r2 = ((seed * 29) % 991) / 991;
        const r3 = ((seed * 43) % 983) / 983;
        return {
          x: r1 * width,
          y: r2 * height,
          vx: (r3 - 0.5) * 0.22,
          vy: -0.08 - r1 * 0.16,
          r: 1.0 + (i % 3) * 0.75,
          alpha: 0.22 + r2 * 0.36,
          color: PARTICLE_COLORS[i % PARTICLE_COLORS.length],
        };
      });
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = width >= 768 ? 40 : 15;
      createParticles(count);
    };

    const tick = () => {
      if (document.hidden) {
        rafId = 0;
        return;
      }
      ctx.clearRect(0, 0, width, height);
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -8) {
          p.y = height + 8;
          p.x = Math.random() * width;
        }
        if (p.x < -8) p.x = width + 8;
        if (p.x > width + 8) p.x = -8;

        ctx.beginPath();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.shadowBlur = 10;
        ctx.shadowColor = p.color;
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;
      rafId = window.requestAnimationFrame(tick);
    };

    const onVisibility = () => {
      if (document.hidden) {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else if (!rafId) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    resize();
    rafId = window.requestAnimationFrame(tick);
    window.addEventListener("resize", resize, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
      if (rafId) window.cancelAnimationFrame(rafId);
      ctx.clearRect(0, 0, width, height);
    };
  }, [isDark, reducedMotion]);

  return (
    <>
      {/* Thin glowing scroll progress bar di tepi atas (khusus dark mode) */}
      <div
        aria-hidden="true"
        className="night-only pointer-events-none fixed inset-x-0 top-0 z-50 h-[2.5px] bg-transparent"
      >
        <div
          ref={progressRef}
          className="night-scroll-bar h-full w-full origin-left will-change-transform"
          style={{ transform: "scaleX(0)" }}
        />
      </div>

      {/* Grid teknologi tipis fixed (khusus dark mode) */}
      <div
        aria-hidden="true"
        className="night-grid-bg pointer-events-none fixed inset-0 z-0"
      />

      {/* Satu kanvas fixed untuk partikel lambat (khusus dark mode & non-reduced-motion) */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="night-particles pointer-events-none fixed inset-0 z-0"
      />
    </>
  );
}
