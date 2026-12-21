import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useState, type ReactNode } from "react";
import { ChristmasSnow } from "./themes/ChristmasSnow";
import { useThemeSeason, type ThemeSeason } from "./themes/seasonal";

const themes = {
  light: { colorScheme: "light", themeColor: "#f7f7ed", Decoration: null },
  dark: { colorScheme: "dark", themeColor: "#15201b", Decoration: null },
  christmas: { colorScheme: "dark", themeColor: "#11182f", Decoration: ChristmasSnow },
} as const;

export type ResolvedTheme = keyof typeof themes;
export type ThemePreference = "system" | ResolvedTheme;

export const THEME_STORAGE_KEY = "score-tracker:theme";
const SEASONAL_TRIAL_KEY = "score-tracker:seasonal-theme-trial";
export const THEME_PREFERENCES: readonly ThemePreference[] = ["system", ...Object.keys(themes) as ResolvedTheme[]];

function readStoredValue(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function storeValue(key: string, value: string | null): void {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // The selection still applies for the current session.
  }
}

export function readThemePreference(): ThemePreference | null {
  const stored = readStoredValue(THEME_STORAGE_KEY);
  return THEME_PREFERENCES.find((preference) => preference === stored) ?? null;
}

export function resolveTheme(preference: ThemePreference, media = window.matchMedia?.("(prefers-color-scheme: dark)")): ResolvedTheme {
  if (preference !== "system") return preference;
  return media?.matches ? "dark" : "light";
}

type ThemeValue = {
  theme: ThemePreference;
  resolvedTheme: ResolvedTheme;
  setTheme: (theme: ThemePreference) => void;
  season: ThemeSeason | null;
  seasonalMode: "automatic" | "trial" | null;
  trySeasonalTheme: () => void;
  revertSeasonalTheme: () => void;
};

const ThemeContext = createContext<ThemeValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setPreference] = useState(readThemePreference);
  const [trial, setTrial] = useState(() => readStoredValue(SEASONAL_TRIAL_KEY));
  const season = useThemeSeason();
  const theme = preference ?? "system";
  const seasonalMode: ThemeValue["seasonalMode"] = !season ? null : preference === null ? "automatic"
    : trial === season.id && preference !== season.theme ? "trial" : null;
  const effectiveTheme = season && seasonalMode ? season.theme : theme;
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>(() => resolveTheme(effectiveTheme));

  const setTheme = useCallback((nextTheme: ThemePreference) => {
    setPreference(nextTheme);
    setTrial(null);
    storeValue(THEME_STORAGE_KEY, nextTheme);
    storeValue(SEASONAL_TRIAL_KEY, null);
  }, []);

  const trySeasonalTheme = useCallback(() => {
    if (!season || preference === null || preference === season.theme) return;
    setTrial(season.id);
    storeValue(SEASONAL_TRIAL_KEY, season.id);
  }, [preference, season]);

  const revertSeasonalTheme = useCallback(() => {
    if (seasonalMode === "automatic") setTheme("system");
    if (seasonalMode === "trial") {
      setTrial(null);
      storeValue(SEASONAL_TRIAL_KEY, null);
    }
  }, [seasonalMode, setTheme]);

  useLayoutEffect(() => {
    const media = window.matchMedia?.("(prefers-color-scheme: dark)");
    const apply = () => {
      const nextResolved = resolveTheme(effectiveTheme, media);
      const { colorScheme, themeColor } = themes[nextResolved];
      setResolvedTheme(nextResolved);
      document.documentElement.dataset.theme = nextResolved;
      document.documentElement.style.colorScheme = colorScheme;
      document.querySelector('meta[name="theme-color"]')?.setAttribute("content", themeColor);
    };

    apply();
    if (effectiveTheme === "system") media?.addEventListener?.("change", apply);
    return () => media?.removeEventListener?.("change", apply);
  }, [effectiveTheme]);

  const value = useMemo(() => ({ theme, resolvedTheme, setTheme, season, seasonalMode, trySeasonalTheme, revertSeasonalTheme }),
    [theme, resolvedTheme, setTheme, season, seasonalMode, trySeasonalTheme, revertSeasonalTheme]);
  const { Decoration } = themes[resolvedTheme];
  return (
    <ThemeContext.Provider value={value}>
      {Decoration && <Decoration />}
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeValue {
  const value = useContext(ThemeContext);
  if (!value) throw new Error("useTheme must be used within ThemeProvider");
  return value;
}
