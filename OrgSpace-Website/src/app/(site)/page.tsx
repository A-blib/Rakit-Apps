import { getLandingTemplates, getLatestUpdates } from "@/lib/api/public";

import { ProblemSection } from "@/components/ProblemSection";
import { OriginalPhoneShowcase } from "@/components/OriginalPhoneShowcase";
import { SectionThreeShowcase } from "@/components/SectionThreeShowcase";
import { FeaturedTemplates } from "@/components/FeaturedTemplates";
import { TestimonialsSection } from "@/components/TestimonialsSection";
import { LatestUpdates } from "@/components/LatestUpdates";
import { CtaSection } from "@/components/CtaSection";
import { NightAtmosphere } from "@/components/NightAtmosphere";

export default async function LandingPage() {
  const [featuredTemplates, latestUpdates] = await Promise.all([getLandingTemplates(), getLatestUpdates()]);

  return (
    <div className="relative overflow-x-clip bg-white dark:bg-[#050F1D] text-foreground dark:text-[#F2F6FF] w-full transition-colors duration-[400ms]">
      {/* Lapisan atmosfer global khusus mode gelap (grid, partikel, spotlight, scroll bar) */}
      <NightAtmosphere />

      {/* =========================================================================
          1. SHOWCASE MOCKUP SMARTPHONE BERPUTAR & INTERAKTIF (HERO UTAMA)
         ========================================================================= */}
      <SectionThreeShowcase templates={featuredTemplates} />

      {/* =========================================================================
          2. MASIH RIBET KELOLA WEBSITE SENDIRI? (STORY STAGE + 6 KARTU)
         ========================================================================= */}
      <ProblemSection />

      {/* =========================================================================
          3. SHOWCASE HP BERPUTAR & INTERAKTIF (TARGET: #fitur)
         ========================================================================= */}
      <OriginalPhoneShowcase />

      {/* =========================================================================
          4. TEMPLATE UNGGULAN PILIHAN
         ========================================================================= */}
      <FeaturedTemplates templates={featuredTemplates} />

      {/* =========================================================================
          5. TESTIMONI PENGURUS ORGANISASI (TARGET: #testimoni)
         ========================================================================= */}
      <TestimonialsSection />

      {/* =========================================================================
          7. BERITA TERBARU DARI KAMI
         ========================================================================= */}
      <LatestUpdates updates={latestUpdates} />

      {/* =========================================================================
          8. CTA BANNER PENUTUP (TARGET: #akses-awal)
         ========================================================================= */}
      <CtaSection />
    </div>
  );
}
