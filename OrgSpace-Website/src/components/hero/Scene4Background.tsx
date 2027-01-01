/**
 * Latar belakang Scene 4:
 * - Light mode: /hero/workspace.webp + kabut putih tipis + kurva biru bold + fade bawah 200px ke #DAE8F7.
 * - Dark mode ("OrgSpace Night"): /hero/workspace.webp brightness .35 di bawah kabut navy #050F1D,
 *   kurva neon transparan (#1677FF / #38E1FF / #7C6CFF), pendar neon di belakang perangkat,
 *   dan fade bawah 200px mulus ke #050F1D tanpa tepi garis.
 */
export function Scene4Background() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden bg-white dark:bg-[#050F1D] transition-colors duration-[400ms]"
    >
      {/* 1. Foto latar ruang kerja penuh */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/hero/workspace.webp"
        alt=""
        className="night-workspace-img h-full w-full object-cover object-center scale-[1.02] transition-[filter] duration-[400ms]"
      />

      {/* 2. Kabut putih tipis kiri→kanan (LIGHT MODE ONLY) */}
      <div
        className="absolute inset-0 dark:hidden"
        style={{
          background:
            "linear-gradient(90deg, rgba(255, 255, 255, 0.84) 0%, rgba(255, 255, 255, 0.80) 30%, rgba(255, 255, 255, 0.58) 56%, rgba(255, 255, 255, 0.36) 100%)",
        }}
      />

      {/* 2 (DARK MODE ONLY). Kabut navy #050F1D (tanpa kabut putih) */}
      <div
        className="absolute inset-0 hidden dark:block"
        style={{
          background:
            "linear-gradient(90deg, rgba(5, 15, 29, 0.94) 0%, rgba(5, 15, 29, 0.86) 34%, rgba(5, 15, 29, 0.68) 60%, rgba(5, 15, 29, 0.52) 100%)",
        }}
      />

      {/* 3. Kurva biru bold (LIGHT MODE — identik dengan sebelumnya) */}
      <svg
        viewBox="0 0 1344 756"
        preserveAspectRatio="xMidYMid slice"
        className="dark:hidden absolute inset-0 h-full w-full opacity-55 lg:opacity-100"
        fill="none"
      >
        <defs>
          <linearGradient id="s4-bold-top-soft" x1="100%" y1="0%" x2="25%" y2="100%">
            <stop offset="0%" stopColor="#8CC2FF" stopOpacity="0.92" />
            <stop offset="65%" stopColor="#5AA8FF" stopOpacity="0.62" />
            <stop offset="100%" stopColor="#1677FF" stopOpacity="0.34" />
          </linearGradient>
          <linearGradient id="s4-bold-top" x1="100%" y1="0%" x2="35%" y2="95%">
            <stop offset="0%" stopColor="#1677FF" stopOpacity="0.92" />
            <stop offset="65%" stopColor="#0B5ED7" stopOpacity="0.80" />
            <stop offset="100%" stopColor="#4A9BFF" stopOpacity="0.58" />
          </linearGradient>
          <linearGradient id="s4-bold-wave" x1="100%" y1="30%" x2="25%" y2="100%">
            <stop offset="0%" stopColor="#0B5ED7" stopOpacity="0.96" />
            <stop offset="52%" stopColor="#1677FF" stopOpacity="0.86" />
            <stop offset="100%" stopColor="#6BB2FF" stopOpacity="0.64" />
          </linearGradient>
          <linearGradient id="s4-bold-orb" x1="20%" y1="15%" x2="85%" y2="90%">
            <stop offset="0%" stopColor="#6BB2FF" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#1677FF" stopOpacity="0.82" />
          </linearGradient>
        </defs>

        <circle cx="1145" cy="145" r="270" fill="url(#s4-bold-top-soft)" opacity="0.82" />
        <circle cx="1295" cy="85" r="205" fill="url(#s4-bold-top)" opacity="0.90" />
        <circle cx="1265" cy="495" r="250" fill="url(#s4-bold-orb)" opacity="0.85" />
        <path
          d="M1380 285C1215 305 1105 425 1035 555C968 680 830 725 650 765H1380V285Z"
          fill="url(#s4-bold-wave)"
          opacity="0.90"
        />
      </svg>

      {/* 3 (DARK MODE ONLY). Kurva neon transparan dengan garis tepi bercahaya */}
      <svg
        viewBox="0 0 1344 756"
        preserveAspectRatio="xMidYMid slice"
        className="hidden dark:block absolute inset-0 h-full w-full opacity-75 lg:opacity-100"
        fill="none"
      >
        <defs>
          <linearGradient id="s4-night-top-soft" x1="100%" y1="0%" x2="25%" y2="100%">
            <stop offset="0%" stopColor="#7C6CFF" stopOpacity="0.28" />
            <stop offset="55%" stopColor="#1677FF" stopOpacity="0.20" />
            <stop offset="100%" stopColor="#38E1FF" stopOpacity="0.04" />
          </linearGradient>
          <linearGradient id="s4-night-top" x1="100%" y1="0%" x2="35%" y2="95%">
            <stop offset="0%" stopColor="#38E1FF" stopOpacity="0.24" />
            <stop offset="60%" stopColor="#1677FF" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#7C6CFF" stopOpacity="0.06" />
          </linearGradient>
          <linearGradient id="s4-night-wave" x1="100%" y1="25%" x2="20%" y2="100%">
            <stop offset="0%" stopColor="#1677FF" stopOpacity="0.30" />
            <stop offset="55%" stopColor="#7C6CFF" stopOpacity="0.20" />
            <stop offset="100%" stopColor="#38E1FF" stopOpacity="0.08" />
          </linearGradient>
          <linearGradient id="s4-night-stroke" x1="100%" y1="25%" x2="20%" y2="100%">
            <stop offset="0%" stopColor="#38E1FF" stopOpacity="0.72" />
            <stop offset="55%" stopColor="#7C6CFF" stopOpacity="0.46" />
            <stop offset="100%" stopColor="#1677FF" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="s4-night-orb" x1="20%" y1="15%" x2="85%" y2="90%">
            <stop offset="0%" stopColor="#38E1FF" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#1677FF" stopOpacity="0.22" />
          </linearGradient>
        </defs>

        <circle cx="1145" cy="145" r="270" fill="url(#s4-night-top-soft)" stroke="#7C6CFF" strokeOpacity="0.24" strokeWidth="1.5" />
        <circle cx="1295" cy="85" r="205" fill="url(#s4-night-top)" stroke="#38E1FF" strokeOpacity="0.32" strokeWidth="1.5" />
        <circle cx="1265" cy="495" r="250" fill="url(#s4-night-orb)" stroke="#1677FF" strokeOpacity="0.28" strokeWidth="1.5" />
        <path
          d="M1380 285C1215 305 1105 425 1035 555C968 680 830 725 650 765H1380V285Z"
          fill="url(#s4-night-wave)"
        />
        <path
          d="M1380 285C1215 305 1105 425 1035 555C968 680 830 725 650 765"
          stroke="url(#s4-night-stroke)"
          strokeWidth="2"
        />
      </svg>

      {/* 4. Soft glow lembut di belakang perangkat */}
      <div
        className="dark:hidden absolute right-[7%] top-[20%] h-[420px] w-[500px] sm:h-[500px] sm:w-[620px] rounded-full opacity-55 blur-3xl"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(255, 255, 255, 0.78) 0%, rgba(255, 255, 255, 0.34) 44%, rgba(255, 255, 255, 0) 74%)",
        }}
      />
      <div
        className="hidden dark:block absolute right-[6%] top-[18%] h-[440px] w-[540px] sm:h-[520px] sm:w-[660px] rounded-full opacity-80 blur-3xl"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(56, 225, 255, 0.22) 0%, rgba(22, 119, 255, 0.20) 38%, rgba(124, 108, 255, 0.12) 60%, transparent 78%)",
        }}
      />

      {/* 5. (A) Fade bawah 200px (di atas foto & kurva) menyatu mulus ke Section 2 — tanpa tepi garis */}
      <div
        className="dark:hidden absolute inset-x-0 bottom-0 h-[200px]"
        style={{
          background:
            "linear-gradient(to bottom, rgba(218, 232, 247, 0) 0%, rgba(218, 232, 247, 0.18) 32%, rgba(218, 232, 247, 0.56) 64%, rgba(218, 232, 247, 0.88) 86%, rgba(218, 232, 247, 1) 100%)",
        }}
      />
      <div
        className="hidden dark:block absolute inset-x-0 bottom-0 h-[200px]"
        style={{
          background:
            "linear-gradient(to bottom, rgba(5, 15, 29, 0) 0%, rgba(5, 15, 29, 0.20) 32%, rgba(5, 15, 29, 0.60) 64%, rgba(5, 15, 29, 0.90) 86%, rgba(5, 15, 29, 1) 100%)",
        }}
      />
    </div>
  );
}
