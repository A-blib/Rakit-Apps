"use client";

import { useSyncExternalStore } from "react";
import { DARK_STYLE_COOKIE } from "../theme";

type Theme = "light" | "blue" | "mono";

const THEMES: { value: Theme; label: string; description: string }[] = [
  { value: "light", label: "Terang", description: "Latar putih kebiruan" },
  { value: "blue", label: "Gelap biru", description: "Biru malam" },
  { value: "mono", label: "Gelap monokrom", description: "Hitam pekat" },
];

const CHANGE_EVENT = "orgspace_theme_change";

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(CHANGE_EVENT, callback);
  };
}

function readTheme(): Theme {
  if (!document.documentElement.classList.contains("dark")) return "light";
  return document.cookie.includes(`${DARK_STYLE_COOKIE}=mono`) ? "mono" : "blue";
}

/**
 * Terang/gelap memakai kunci localStorage yang sama dengan halaman publik. Gaya gelap (biru/monokrom) hanya milik
 * dashboard dan disimpan di cookie agar server langsung merender palet yang benar (tanpa kedip).
 */
function applyTheme(theme: Theme) {
  const mode = theme === "light" ? "light" : "dark";
  const root = document.documentElement;
  root.classList.toggle("dark", mode === "dark");
  root.classList.toggle("light", mode === "light");
  root.setAttribute("data-theme", mode);
  try {
    localStorage.setItem("orgspace_theme", mode);
  } catch {
    // Penyimpanan diblokir browser: tema tetap berganti sampai halaman dimuat ulang.
  }
  if (theme !== "light") {
    document.cookie = `${DARK_STYLE_COOKIE}=${theme}; path=/dashboard; max-age=31536000; samesite=lax`;
    document.getElementById("panel")?.setAttribute("data-dark-style", theme);
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function ThemePicker() {
  const current = useSyncExternalStore(subscribe, readTheme, () => null);

  return (
    <fieldset className="grid gap-4 sm:grid-cols-3">
      <legend className="sr-only">Pilih tema</legend>
      {THEMES.map((theme) => (
        <label
          key={theme.value}
          className="cursor-pointer rounded-2xl border-2 border-border p-3 transition-colors hover:border-border-strong has-checked:border-primary has-focus-visible:ring-2 has-focus-visible:ring-primary/40"
        >
          <ThemePreview theme={theme.value} />
          <span className="mt-3 flex items-center gap-2.5">
            <input
              type="radio"
              name="theme"
              value={theme.value}
              checked={current === theme.value}
              onChange={() => applyTheme(theme.value)}
              className="size-4 accent-primary"
            />
            <span>
              <span className="block text-sm font-semibold text-foreground">{theme.label}</span>
              <span className="block text-xs text-muted">{theme.description}</span>
            </span>
          </span>
        </label>
      ))}
    </fieldset>
  );
}

/** Miniatur dashboard dengan warna palet yang sebenarnya (kelas theme-* di panel.css). */
function ThemePreview({ theme }: { theme: Theme }) {
  return (
    <span className={`theme-${theme} flex h-28 overflow-hidden rounded-xl border border-border bg-background`} aria-hidden>
      <span className="flex w-1/4 flex-col gap-1.5 border-r border-border bg-surface p-2">
        <span className="h-2 rounded-full bg-primary" />
        <span className="h-2 rounded-full bg-surface-subtle" />
        <span className="h-2 rounded-full bg-surface-subtle" />
      </span>
      <span className="flex flex-1 flex-col gap-2 p-2.5">
        <span className="h-2 w-1/2 rounded-full bg-foreground" />
        <span className="flex flex-1 items-end gap-1.5 rounded-lg border border-border bg-surface p-2">
          {["h-1/3", "h-2/3", "h-1/2", "h-full"].map((height) => (
            <span key={height} className={`${height} flex-1 rounded-t-xs`} style={{ background: "var(--chart-1)" }} />
          ))}
        </span>
      </span>
    </span>
  );
}
