import { useLanguage } from "../i18n/LanguageContext.jsx";

export default function Brand({ compact = false }) {
  const { t } = useLanguage();

  return (
    <a className={`brand${compact ? " brand-compact" : ""}`} href="#" aria-label={t("brandHome")}>
      <span className="brand-mark" aria-hidden="true">{t("brandMark")}</span>
      <span className="brand-name">{t("brandName")}</span>
    </a>
  );
}
