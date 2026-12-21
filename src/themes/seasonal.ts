import { useEffect, useState } from "react";
import type { ResolvedTheme } from "../theme";

type MonthDay = readonly [month: number, day: number];
type SeasonalWindow = { theme: ResolvedTheme; from: MonthDay; through: MonthDay };

// The first matching window takes priority if two seasons overlap.
const seasonalWindows: readonly SeasonalWindow[] = [
  { theme: "christmas", from: [12, 1], through: [1, 6] },
];

export type ThemeSeason = { id: string; theme: ResolvedTheme; endsOn: Date };

function calendarDay([month, day]: MonthDay): number {
  return month * 100 + day;
}

export function getThemeSeason(date: Date): ThemeSeason | null {
  const today = calendarDay([date.getMonth() + 1, date.getDate()]);
  for (const { theme, from, through } of seasonalWindows) {
    const first = calendarDay(from);
    const last = calendarDay(through);
    const crossesNewYear = first > last;
    const inSeason = crossesNewYear ? today >= first || today <= last : today >= first && today <= last;
    if (inSeason) {
      const year = date.getFullYear() - (crossesNewYear && today <= last ? 1 : 0);
      const endYear = year + (crossesNewYear ? 1 : 0);
      return { theme, id: `${theme}:${year}:${first}`, endsOn: new Date(endYear, through[0] - 1, through[1]) };
    }
  }
  return null;
}

export function useThemeSeason(): ThemeSeason | null {
  const [season, setSeason] = useState(() => getThemeSeason(new Date()));

  useEffect(() => {
    let timer: number;
    const refresh = () => {
      const now = new Date();
      const next = getThemeSeason(now);
      setSeason((current) => current?.id === next?.id ? current : next);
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
