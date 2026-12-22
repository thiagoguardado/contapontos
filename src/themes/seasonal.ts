import { useEffect, useState } from "react";
import type { ResolvedTheme } from "../theme";

// January through December, in local calendar order.
export const monthlyThemes = [
  "summer", "carnival", "autumn", "rain", "coffee", "junina",
  "winter", "kites", "spring", "halloween", "sunset", "christmas",
] as const satisfies readonly ResolvedTheme[];

export type ThemeSeason = { id: string; theme: typeof monthlyThemes[number]; endsOn: Date };

export function getThemeSeason(date: Date): ThemeSeason {
  const month = date.getMonth();
  const year = date.getFullYear();
  const theme = monthlyThemes[month];
  // Preserve trials started before the monthly calendar was introduced.
  const id = theme === "christmas" ? `christmas:${year}:1201` : `${theme}:${year}`;
  return { theme, id, endsOn: new Date(year, month + 1, 0) };
}

export function useThemeSeason(): ThemeSeason {
  const [season, setSeason] = useState(() => getThemeSeason(new Date()));

  useEffect(() => {
    let timer: number;
    const refresh = () => {
      const now = new Date();
      const next = getThemeSeason(now);
      setSeason((current) => current.id === next.id ? current : next);
      window.clearTimeout(timer);
      const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      timer = window.setTimeout(refresh, midnight.getTime() - now.getTime());
    };
    const onVisibilityChange = () => { if (!document.hidden) refresh(); };
    document.addEventListener("visibilitychange", onVisibilityChange);
    refresh();
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  return season;
}
