"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";

const CHECKLIST_ITEMS = [
  "Gratis tanpa kartu kredit",
  "Setup dalam 5 menit",
  "Bisa dikelola lewat HP",
  "Domain instan orgspace.app",
];

export function CtaSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const [entered, setEntered] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  // Picu animasi masuk sekali saat section terlihat
  useEffect(() => {
    const mqMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotion = () => {
      setReducedMotion(mqMotion.matches);
      if (mqMotion.matches) setEntered(true);
    };
    syncMotion();
    mqMotion.addEventListener("change", syncMotion);

    const el = sectionRef.current;
    if (!el || mqMotion.matches) {
      return () => mqMotion.removeEventListener("change", syncMotion);
    }

    if (typeof IntersectionObserver === "undefined") {
      const id = window.requestAnimationFrame(() => setEntered(true));
      return () => {
        window.cancelAnimationFrame(id);
        mqMotion.removeEventListener("change", syncMotion);
      };
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setEntered(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      mqMotion.removeEventListener("change", syncMotion);
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      id="akses-awal"
      className="relative w-full overflow-x-clip bg-gradient-to-b from-white via-[#EEF5FF] to-[#EEF5FF] dark:bg-none dark:bg-[#050F1D] pt-5 pb-16 md:pt-8 md:pb-[96px] scroll-mt-[110px] text-[#0B1E36] dark:text-[#F2F6FF] transition-colors duration-[400ms]"
      aria-labelledby="cta-final-heading"
    >
      {/* 2 pendar biru lembut + 1 pendar oranye kecil (tanpa kotak, border, atau garis) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 select-none overflow-hidden">
        <div className="absolute top-[10%] left-[6%] h-[340px] w-[340px] rounded-full bg-[#8CC2FF]/32 dark:bg-[#1677FF]/18 blur-3xl" />
        <div className="absolute bottom-[6%] right-[10%] h-[420px] w-[420px] rounded-full bg-[#1677FF]/16 dark:bg-[#0B5ED7]/22 blur-3xl" />
        <div className="absolute top-[22%] right-[26%] h-36 w-36 rounded-full bg-[#FF6A00]/16 dark:bg-[#FF6A00]/14 blur-3xl" />
      </div>

      <div className="relative z-10 mx-auto max-w-[1200px] px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-end gap-12 lg:gap-10">
          {/* KOLOM KIRI: rata kiri, teks naik baris demi baris */}
          <div className="lg:col-span-7 text-left">
            {/* 1. Kalimat pembuka biru 20px */}
            <p
              className={`text-[18px] sm:text-[20px] font-semibold text-[#1677FF] dark:text-[#66B2FF] tracking-tight ${
                entered ? "cta-l-intro" : "opacity-0 translate-y-4"
              }`}
            >
              Siap punya website sendiri? Coba sekarang.
            </p>

            {/* 2. Badge yang sudah ada */}
            <div
              className={`mt-4 inline-flex items-center gap-2 rounded-full bg-blue-100/80 dark:bg-blue-500/15 px-4 py-1.5 text-xs font-bold text-[#0B5ED7] dark:text-[#66B2FF] ${
                entered ? "cta-l-badge" : "opacity-0 translate-y-4"
              }`}
            >
              <span className="size-1.5 rounded-full bg-[#1677FF] dark:bg-[#00C9F2]" />
              Siap Digunakan Hari Ini
            </div>

            {/* 3. Headline navy 48px, "Profesional" gradasi biru */}
            <h2
              id="cta-final-heading"
              className="mt-5 text-[32px] sm:text-[42px] lg:text-[48px] font-black tracking-tight leading-[1.12] text-[#0B1E36] dark:text-white"
            >
              <span className={`block ${entered ? "cta-l-line1" : "opacity-0 translate-y-5"}`}>
                Waktunya Organisasimu
              </span>
              <span className={`block ${entered ? "cta-l-line2" : "opacity-0 translate-y-5"}`}>
                Tampil <span className="cta-pro-gradient">Profesional</span> di Dunia Digital
              </span>
            </h2>

            {/* 4. Deskripsi abu 18px */}
            <p
              className={`mt-5 max-w-xl text-[16px] sm:text-[18px] text-[#475569] dark:text-slate-300 leading-relaxed ${
                entered ? "cta-l-desc" : "opacity-0 translate-y-4"
              }`}
            >
              Tidak perlu lagi pusing memikirkan sewa server tahunan atau mencari anggota yang paham koding. Pilih template, sesuaikan dari HP, dan website resmimu langsung aktif!
            </p>

            {/* 5. Dua tombol: oranye & putih berborder navy (penuh di mobile) */}
            <div
              className={`mt-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 sm:gap-4 ${
                entered ? "cta-l-buttons" : "opacity-0 translate-y-4"
              }`}
            >
              <a
                href="/downloads/orgspace.apk"
                download="orgspace.apk"
                className="night-btn-glow night-btn-orange group inline-flex h-[52px] w-full sm:w-auto items-center justify-center gap-2 rounded-2xl bg-[#FF6A00] px-7 text-sm sm:text-base font-extrabold text-[#07101F] shadow-[0_12px_26px_-10px_rgba(255,106,0,0.55)] transition-[transform,background-color] duration-200 hover:-translate-y-0.5 hover:bg-[#FF7A1A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1677FF]"
              >
                <span>Mulai Gratis (Unduh APK)</span>
                <svg
                  className="size-4 transition-transform duration-200 group-hover:translate-x-1"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path
                    fillRule="evenodd"
                    d="M3 10a.75.75 0 01.75-.75h10.638L10.23 5.29a.75.75 0 111.04-1.08l5.5 5.25a.75.75 0 010 1.08l-5.5 5.25a.75.75 0 11-1.04-1.08l4.158-3.96H3.75A.75.75 0 013 10z"
                    clipRule="evenodd"
                  />
                </svg>
              </a>

              <Link
                href="/docs"
                className="night-btn-glow night-btn-cyan inline-flex h-[52px] w-full sm:w-auto items-center justify-center rounded-2xl border-2 border-[#0B1E36] bg-white px-7 text-sm sm:text-base font-bold text-[#0B1E36] transition-[transform,background-color,color,border-color] duration-200 hover:-translate-y-0.5 hover:bg-[#0B1E36] hover:text-white dark:border-[#38E1FF]/45 dark:bg-[rgba(16,28,51,0.68)] dark:text-[#F2F6FF] dark:backdrop-blur-md dark:hover:bg-[rgba(16,28,51,0.92)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1677FF]"
              >
                Lihat Panduan &amp; Dokumentasi
              </Link>
            </div>

            {/* 6. 4 checklist dalam grid 2x2, masing-masing 1 baris di sm+ dengan ikon centang tergambar bergiliran */}
            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 max-w-lg">
              {CHECKLIST_ITEMS.map((text, idx) => (
                <div
                  key={text}
                  className="flex items-center gap-2.5 sm:whitespace-nowrap text-sm font-semibold text-[#1E293B] dark:text-slate-200"
                >
                  <svg
                    className="size-4.5 shrink-0 text-emerald-600 dark:text-emerald-400"
                    viewBox="0 0 20 20"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M4 10.5L8.2 14.5L16 6"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      style={entered ? { animationDelay: `${950 + idx * 140}ms` } : undefined}
                      className={entered ? "cta-check-draw" : "opacity-0"}
                    />
                  </svg>
                  <span>{text}</span>
                </div>
              ))}
            </div>
          </div>

          {/* KOLOM KANAN: /problem/cta2.webp (1122x1402, transparan), diam penuh, warna asli tanpa filter/glow */}
          <div className="lg:col-span-5 flex items-end justify-center lg:justify-end">
            <div className="relative flex items-end justify-center w-full">
              {/* Lingkaran biru sangat lembut & diam di belakang karakter (dark: soft blue-cyan glow) */}
              <div
                aria-hidden="true"
                className="pointer-events-none select-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 size-[300px] sm:size-[390px] lg:size-[460px] rounded-full bg-[#1677FF]/[0.07] dark:bg-[radial-gradient(circle,rgba(22,119,255,0.28)_0%,rgba(56,225,255,0.12)_45%,transparent_72%)] dark:blur-2xl"
              />

              <div className={`relative z-10 ${entered && !reducedMotion ? "cta-char-fade" : ""}`}>
                <Image
                  src="/problem/cta2.webp"
                  alt="Ilustrasi pengurus organisasi menggunakan OrgSpace"
                  width={1122}
                  height={1402}
                  quality={95}
                  sizes="(min-width: 1024px) 520px, 340px"
                  loading="lazy"
                  className="h-[300px] min-[390px]:h-[380px] sm:h-[420px] lg:h-[640px] w-auto max-w-full object-contain object-bottom select-none"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
