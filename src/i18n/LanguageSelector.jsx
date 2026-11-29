import { useLanguage } from "./LanguageContext.jsx";

export default function LanguageSelector() {
  const { language, setLanguage, t } = useLanguage();

  return (
    <label className="language-select">
      <span className="language-select-icon" aria-hidden="true">◉</span>
      <span className="visually-hidden">{t("languageSelector")}</span>
      <select value={language} onChange={(event) => setLanguage(event.target.value)} aria-label={t("languageSelector")}>
        <option value="hi">{t("languageHindi")}</option>
        <option value="pa">{t("languagePunjabi")}</option>
        <option value="en">{t("languageEnglish")}</option>
      </select>
      <span className="language-select-chevron" aria-hidden="true">⌄</span>
    </label>
  );
}
