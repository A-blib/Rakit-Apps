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
 * - Diam di atas hero section saat di halaman utama (tidak ikut turun saat scroll).
 * - Muncul kembali ketika kursor diarahkan ke tepi atas layar, sedang di-hover, atau difokus lewat keyboard.
 * - Menu aktif ditandai garis biru halus (IntersectionObserver pada halaman utama).
 * - Berubah menjadi menu hamburger aksesibel di layar HP.
 */
export function SiteHeader() {
  const pathname = usePathname();
  const [isScrolled, setIsScrolled] = useState(false);
  const [pastHeroTop, setPastHeroTop] = useState(false);
  const [cursorNearTop, setCursorNearTop] = useState(false);
  const [hasFocus, setHasFocus] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string>("");

  // Deteksi scroll untuk membuat navbar makin solid & menyembunyikannya setelah meninggalkan atas hero
  useEffect(() => {
    function handleScroll() {
      const y = window.scrollY;
      setIsScrolled(y > 24);
      setPastHeroTop(y > 120);
    }

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Munculkan kembali navbar di landing page saat kursor digerakkan ke tepi atas layar
  useEffect(() => {
    if (pathname !== "/") return;

    function handleMouseMove(e: MouseEvent) {
      if (e.clientY <= 72) {
        setCursorNearTop((prev) => (prev ? prev : true));
      } else if (e.clientY > 110) {
        setCursorNearTop((prev) => (prev ? false : prev));
      }
    }

    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, [pathname]);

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

  const skipHeroAnimation = () => {
    window.dispatchEvent(new Event("orgspace:hero-skip"));
  };

  const isHidden =
    pathname === "/" && pastHeroTop && !cursorNearTop && !hasFocus && !mobileMenuOpen;

  return (
    <header className="sticky top-0 z-40 w-full pointer-events-none px-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] sm:px-6 pt-[max(0.75rem,env(safe-area-inset-top))] sm:pt-4">
      <div
        onFocusCapture={() => setHasFocus(true)}
        onBlurCapture={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setHasFocus(false);
          }
        }}
        className={`nav-slide-wrap mx-auto w-full max-w-[1200px] ${
          isHidden ? "nav-slide-hidden pointer-events-none" : "nav-slide-visible pointer-events-auto"
        }`}
      >
        <nav
          aria-label="Navigasi utama"
          className={`nav-glass flex h-14 sm:h-16 w-full items-center justify-between rounded-[18px] px-4 sm:px-6 ${
            isScrolled ? "nav-glass-scrolled" : ""
          }`}
        >
          {/* Logo Emblem OrgSpace */}
          <Link
            href="/"
            onClick={skipHeroAnimation}
            className="flex min-h-[44px] md:min-h-0 items-center gap-2 sm:gap-2.5 group shrink-0 rounded-[10px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-hero-blue"
          >
            <div className="relative flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center transition-transform duration-300 group-hover:scale-105 shrink-0">
              <Image
                src="/images/orgspace-emblem.png"
                alt="Logo OrgSpace"
                width={32}
                height={34}
                className="h-7 w-auto sm:h-8.5 object-contain select-none"
                priority
              />
            </div>
            <span className="nav-glass-text text-lg sm:text-[21px] font-extrabold tracking-tight text-hero-navy transition-colors group-hover:text-hero-blue">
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
                  onClick={() => {
                    skipHeroAnimation();
                    setActiveSection(item.sectionId);
                  }}
                  aria-current={isActive ? "true" : undefined}
                  className={`nav-link-underline relative py-1.5 transition-colors duration-200 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-hero-blue after:content-[''] after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[2px] after:rounded-full after:bg-hero-blue after:origin-left after:transition-transform after:duration-250 ${
                    isActive
                      ? "nav-glass-active text-hero-blue after:scale-x-100"
                      : "nav-glass-text text-hero-navy hover:text-hero-blue after:scale-x-0 hover:after:scale-x-100"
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
              onClick={skipHeroAnimation}
              className="hidden sm:inline-flex hero-btn-primary night-btn-glow night-btn-orange h-10 px-4.5 sm:px-5 text-xs sm:text-sm whitespace-nowrap"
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
              className="nav-glass-hamburger flex md:hidden size-11 items-center justify-center rounded-[12px] border border-hero-border-strong bg-hero-surface text-hero-navy hover:border-hero-blue hover:text-hero-blue transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hero-blue cursor-pointer"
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
                    skipHeroAnimation();
                    setActiveSection(item.sectionId);
                    setMobileMenuOpen(false);
                  }}
                  aria-current={isActive ? "true" : undefined}
                  className={`flex min-h-[44px] items-center justify-between rounded-[12px] px-4 py-2.5 text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hero-blue ${
                    isActive
                      ? "nav-glass-active bg-hero-blue/10 text-hero-blue"
                      : "nav-glass-text text-hero-navy hover:bg-hero-blue/8 hover:text-hero-blue"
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
                className="hero-btn-primary night-btn-glow night-btn-orange min-h-[44px] w-full py-2.5 text-sm"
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
