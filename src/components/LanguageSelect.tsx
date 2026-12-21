import { useI18n, type Locale } from "../i18n";

export function LanguageSelect() {
  const { locale, messages, setLocale } = useI18n();
  return (
    <label className="language-select">
      <span>{messages.common.language}</span>
      <select aria-label={messages.common.language} value={locale} onChange={(event) => setLocale(event.target.value as Locale)}>
        <option value="en">{messages.common.english}</option>
        <option value="pt-BR">{messages.common.portuguese}</option>
      </select>
    </label>
  );
}

export default LanguageSelect;
