import { useState, useEffect } from "react";

export type AccentColor = "violet" | "blue" | "green" | "rose" | "orange" | "teal";
export type ThemeMode = "dark" | "light";

export interface UserPreferences {
  mode: ThemeMode;
  accent: AccentColor;
  signature: string;
}

const STORAGE_KEY = "dejoiy_prefs";

const defaults: UserPreferences = {
  mode: "dark",
  accent: "violet",
  signature: "",
};

export const ACCENT_COLORS: { id: AccentColor; label: string; hsl: string; hex: string }[] = [
  { id: "violet", label: "Violet", hsl: "250 80% 65%", hex: "#7c5df9" },
  { id: "blue",   label: "Blue",   hsl: "213 94% 60%", hex: "#3b82f6" },
  { id: "green",  label: "Green",  hsl: "142 71% 45%", hex: "#22c55e" },
  { id: "rose",   label: "Rose",   hsl: "345 82% 62%", hex: "#f43f5e" },
  { id: "orange", label: "Orange", hsl: "25 95% 58%",  hex: "#f97316" },
  { id: "teal",   label: "Teal",   hsl: "178 68% 48%", hex: "#14b8a6" },
];

function loadPrefs(): UserPreferences {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return { ...defaults, ...JSON.parse(raw) };
  } catch {}
  return defaults;
}

function applyPrefs(prefs: UserPreferences) {
  const root = document.documentElement;
  if (prefs.mode === "light") {
    root.classList.add("light");
    root.classList.remove("dark");
  } else {
    root.classList.remove("light");
    root.classList.add("dark");
  }
  const accent = ACCENT_COLORS.find(a => a.id === prefs.accent) ?? ACCENT_COLORS[0];
  root.style.setProperty("--primary", accent.hsl);
  root.style.setProperty("--ring", accent.hsl);
}

export function useTheme() {
  const [prefs, setPrefsState] = useState<UserPreferences>(loadPrefs);

  useEffect(() => {
    applyPrefs(prefs);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  }, [prefs]);

  const setPrefs = (updates: Partial<UserPreferences>) => {
    setPrefsState(prev => ({ ...prev, ...updates }));
  };

  return { prefs, setPrefs };
}

export function initTheme() {
  applyPrefs(loadPrefs());
}
