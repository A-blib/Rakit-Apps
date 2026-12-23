"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ThemeToggle } from "./ThemeToggle";

const NAV_ITEMS = [
  { href: "/#fitur", sectionId: "fitur", label: "Fitur" },
  { href: "/#template-unggulan", sectionId: "template-unggulan", label: "Template" },
  { href: "/#testimoni", sectionId: "testimoni", label: "Testimoni" },
];

/**
 * Header publik melayang dengan efek kaca (glassmorphism):
 * - Sedikit berjarak dari tepi atas layar.
 * - Semakin solid dan berbayang saat halaman di-scroll.
 * - Menu aktif ditandai garis biru halus (IntersectionObserver pada halaman utama).
 * - Berubah menjadi menu hamburger aksesibel di layar HP.
 */
export function SiteHeader() {
  const pathname = usePathname();
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string>("");

  // Deteksi scroll untuk membuat navbar makin solid & berbayang
  useEffect(() => {
    function handleScroll() {
      setIsScrolled(window.scrollY > 24);
    }

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Lacak section yang sedang terlihat di halaman utama untuk garis biru menu aktif
  useEffect(() => {
    if (pathname !== "/" || typeof IntersectionObserver === "undefined") {
      return;
    }

    const targets = NAV_ITEMS.map((item) => document.getElementById(item.sectionId)).filter(
      (el): el is HTMLElement => Boolean(el)
    );

    if (targets.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length > 0) {
          setActiveSection(visible[0].target.id);
        } else if (window.scrollY < 420) {
          setActiveSection("");
        }
      },
      {
        rootMargin: "-25% 0px -55% 0px",
        threshold: [0.1, 0.3, 0.6],
      }
    );

    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [pathname]);

  // Tutup menu mobile lewat tombol Escape agar ramah keyboard
  useEffect(() => {
    if (!mobileMenuOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setMobileMenuOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen]);

  const effectiveActiveSection =
    pathname === "/" ? activeSection : pathname.startsWith("/testimoni") ? "testimoni" : "";

  return (
    <header className="sticky top-0 z-40 w-full pointer-events-none px-3 sm:px-6 pt-3 sm:pt-4">
      <div className="mx-auto w-full max-w-[1200px] pointer-events-auto">
        <nav
          aria-label="Navigasi utama"
          className={`nav-glass flex h-14 sm:h-16 w-full items-center justify-between rounded-[18px] px-4 sm:px-6 ${
            isScrolled ? "nav-glass-scrolled" : ""
          }`}
        >
          {/* Logo Emblem OrgSpace */}
          <Link
            href="/"
            className="flex items-center gap-2.5 group shrink-0 rounded-[10px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-hero-blue"
          >
            <div className="relative flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center transition-transform duration-300 group-hover:scale-105 shrink-0">
              <Image
                src="/images/orgspace-emblem.png"
                alt="Logo OrgSpace"
                width={36}
                height={36}
                className="h-7 w-auto sm:h-8.5 object-contain select-none"
                priority
              />
            </div>
            <span className="text-lg sm:text-[21px] font-extrabold tracking-tight text-hero-navy transition-colors group-hover:text-hero-blue">
              OrgSpace
            </span>
          </Link>

          {/* Menu Navigasi Desktop */}
          <div className="hidden md:flex items-center gap-7 lg:gap-10 text-sm font-semibold">
            {NAV_ITEMS.map((item) => {
              const isActive = effectiveActiveSection === item.sectionId;
              return (
                <Link
                  key={item.sectionId}
                  href={item.href}
                  onClick={() => setActiveSection(item.sectionId)}
                  aria-current={isActive ? "true" : undefined}
                  className={`relative py-1.5 transition-colors duration-200 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-hero-blue after:content-[''] after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[2px] after:rounded-full after:bg-hero-blue after:origin-left after:transition-transform after:duration-250 ${
                    isActive
                      ? "text-hero-blue after:scale-x-100"
                      : "text-hero-navy hover:text-hero-blue after:scale-x-0 hover:after:scale-x-100"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>

          {/* Aksi Kanan: Toggle Tema, CTA, & Hamburger */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <ThemeToggle />

            <a
              href="/downloads/orgspace.apk"
              download="orgspace.apk"
              className="hidden sm:inline-flex hero-btn-primary h-10 px-4.5 sm:px-5 text-xs sm:text-sm whitespace-nowrap"
            >
              Mulai Gratis
            </a>

            {/* Tombol Hamburger Smartphone */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-menu"
              aria-label={mobileMenuOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
              className="flex md:hidden size-9 items-center justify-center rounded-[12px] border border-hero-border-strong bg-hero-surface text-hero-navy hover:border-hero-blue hover:text-hero-blue transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hero-blue cursor-pointer"
            >
              {mobileMenuOpen ? (
                <svg className="size-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                  <path
                    fillRule="evenodd"
                    d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                    clipRule="evenodd"
                  />
                </svg>
              ) : (
                <svg className="size-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                  <path
                    fillRule="evenodd"
                    d="M3 5a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM3 10a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM3 15a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z"
                    clipRule="evenodd"
                  />
                </svg>
              )}
            </button>
          </div>
        </nav>

        {/* Dropdown Menu Navigasi Smartphone */}
        {mobileMenuOpen && (
          <div
            id="mobile-nav-menu"
            className="md:hidden mt-2 nav-glass nav-glass-scrolled rounded-[20px] p-3.5 space-y-1.5 hero-rise"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = effectiveActiveSection === item.sectionId;
              return (
                <Link
                  key={item.sectionId}
                  href={item.href}
                  onClick={() => {
                    setActiveSection(item.sectionId);
                    setMobileMenuOpen(false);
                  }}
                  aria-current={isActive ? "true" : undefined}
                  className={`flex items-center justify-between rounded-[12px] px-4 py-2.5 text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hero-blue ${
                    isActive
                      ? "bg-hero-blue/10 text-hero-blue"
                      : "text-hero-navy hover:bg-hero-blue/8 hover:text-hero-blue"
                  }`}
                >
                  <span>{item.label}</span>
                  {isActive && <span className="h-1.5 w-1.5 rounded-full bg-hero-blue" aria-hidden="true" />}
                </Link>
              );
            })}
            <div className="pt-2 mt-1 border-t border-hero-border">
              <a
                href="/downloads/orgspace.apk"
                download="orgspace.apk"
                onClick={() => setMobileMenuOpen(false)}
                className="hero-btn-primary w-full py-2.5 text-sm"
              >
                Mulai Gratis (Unduh APK)
              </a>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
