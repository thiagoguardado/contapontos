import { useEffect, useId, useRef, useState } from "react";
import { useI18n } from "../i18n";
import { useTheme, type ResolvedTheme } from "../theme";
import type { ThemeSeason } from "../themes/seasonal";
import { Icon } from "./Icon";

const seenThisSession = new Set<ResolvedTheme>();

function noticeKey(theme: ResolvedTheme): string {
  return `score-tracker:seasonal-notice:${theme}`;
}

function wasSeen(theme: ResolvedTheme): boolean {
  if (seenThisSession.has(theme)) return true;
  try {
    return window.localStorage.getItem(noticeKey(theme)) === "seen";
  } catch {
    return false;
  }
}

function markSeen(theme: ResolvedTheme): void {
  seenThisSession.add(theme);
  try {
    window.localStorage.setItem(noticeKey(theme), "seen");
  } catch {
    // The in-memory marker covers navigation in the current session.
  }
}

type NoticeMode = "automatic" | "available" | "trial";

export function SeasonalThemeNotice({ onOpenSettings }: { onOpenSettings: () => void }) {
  const { theme, season, seasonalMode } = useTheme();
  if (!season || theme === season.theme) return null;
  return <SeasonNotice key={season.id} season={season} mode={seasonalMode ?? "available"} onOpenSettings={onOpenSettings} />;
}

function SeasonNotice({ season, mode, onOpenSettings }: {
  season: ThemeSeason;
  mode: NoticeMode;
  onOpenSettings: () => void;
}) {
  const { locale, messages } = useI18n();
  const { trySeasonalTheme, revertSeasonalTheme } = useTheme();
  const [shownAs, setShownAs] = useState<NoticeMode | null>(() => mode === "trial" || wasSeen(season.theme) ? null : mode);
  const visible = shownAs === mode;
  const notice = useRef<HTMLElement>(null);
  const titleId = useId();

  useEffect(() => {
    if (!visible || !notice.current) return;
    if (typeof IntersectionObserver !== "function") {
      markSeen(season.theme);
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.intersectionRatio >= .25)) {
        markSeen(season.theme);
        observer.disconnect();
      }
    }, { threshold: .25 });
    observer.observe(notice.current);
    return () => observer.disconnect();
  }, [season.theme, visible]);

  if (!visible) return null;

  const copy = messages.seasonal[mode];
  const endDate = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long" }).format(season.endsOn);
  const close = () => {
    markSeen(season.theme);
    setShownAs(null);
  };
  const handleAction = () => {
    markSeen(season.theme);
    if (mode === "automatic") onOpenSettings();
    else if (mode === "available") {
      trySeasonalTheme();
      setShownAs("trial");
    } else {
      revertSeasonalTheme();
      setShownAs(null);
    }
  };

  return (
    <aside className="season-notice" aria-labelledby={titleId} ref={notice}>
      <span className="season-notice-icon"><Icon name="spark" size={21} /></span>
      <div className="season-notice-copy">
        <h2 id={titleId}>{copy.title(messages.common[season.theme])}</h2>
        <p>{copy.description(endDate)}</p>
        <button className="text-button" onClick={handleAction}>{copy.action}<Icon name="arrow" size={16} /></button>
      </div>
      <button className="icon-button quiet" aria-label={messages.seasonal.dismiss} onClick={close}><Icon name="close" size={17} /></button>
    </aside>
  );
}
