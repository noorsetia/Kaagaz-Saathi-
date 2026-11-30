import { useId } from "react";
import { useLanguage } from "./LanguageContext.jsx";
import Icon from "../components/ui/Icon.jsx";

export default function LanguageSelector() {
  const { language, setLanguage, t } = useLanguage();
  const languageSelectId = useId();

  return (
    <label className="language-select">
      <Icon name="language" size={18} className="language-select-icon" />
      <span className="visually-hidden">{t("languageSelector")}</span>
      <select
        id={languageSelectId}
        name="language"
        value={language}
        onChange={(event) => setLanguage(event.target.value)}
        aria-label={t("languageSelector")}
      >
        <option value="hi">{t("languageHindi")}</option>
        <option value="pa">{t("languagePunjabi")}</option>
        <option value="en">{t("languageEnglish")}</option>
        <option value="mr">{t("languageMarathi")}</option>
        <option value="gu">{t("languageGujarati")}</option>
        <option value="bn">{t("languageBengali")}</option>
        <option value="ta">{t("languageTamil")}</option>
        <option disabled>{t("moreLanguagesComing")}</option>
      </select>
      <Icon name="chevronDown" size={16} className="language-select-chevron" />
    </label>
  );
}
