import { LanguageSelect } from "./LanguageSelect";
import { ThemeSelect } from "./ThemeSelect";

export function PreferenceFields() {
  return <div className="settings-fields"><LanguageSelect /><ThemeSelect /></div>;
}
