import { useI18n } from "../i18n";
import { THEME_PREFERENCES, useTheme } from "../theme";

export function ThemeSelect() {
  const { messages } = useI18n();
  const { theme, setTheme, season, seasonalMode, revertSeasonalTheme } = useTheme();
  const temporaryTheme = seasonalMode ? season.theme : null;
  return (
    <>
      <label className="theme-select">
        <span>{messages.common.theme}</span>
        <select aria-label={messages.common.theme} value={seasonalMode === "trial" ? "trial" : temporaryTheme ? "seasonal" : theme} onChange={(event) => {
          if (event.target.value === "seasonal") return setTheme(null);
          const preference = THEME_PREFERENCES.find((value) => value === event.target.value);
          if (preference) setTheme(preference);
        }}>
          <option value="seasonal">{messages.seasonal.monthly}</option>
          {temporaryTheme && seasonalMode === "trial" && <option value="trial" disabled>{messages.seasonal.temporary(messages.common[temporaryTheme])}</option>}
          {THEME_PREFERENCES.map((preference) => <option key={preference} value={preference}>{messages.common[preference]}</option>)}
        </select>
      </label>
      {temporaryTheme && <button className="text-button theme-revert" onClick={revertSeasonalTheme}>
        {seasonalMode === "trial" ? messages.seasonal.trial.action : messages.seasonal.useSystem}
      </button>}
    </>
  );
}

export default ThemeSelect;
