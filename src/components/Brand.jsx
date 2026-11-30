import { useLanguage } from "../i18n/LanguageContext.jsx";

export default function Brand({ compact = false }) {
  const { t } = useLanguage();

  return (
    <a className={`brand${compact ? " brand-compact" : ""}`} href="#" aria-label={t("brandHome")}>
      <img
        className="brand-mark"
        src="/icons/logo-mark.svg"
        width={40}
        height={40}
        alt={t("brandLogoAlt")}
      />
      <span className="brand-name">{t("brandName")}</span>
    </a>
  );
}
