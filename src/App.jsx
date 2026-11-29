import { useEffect, useState } from "react";
import Brand from "./components/Brand.jsx";
import Button from "./components/ui/Button.jsx";
import Icon from "./components/ui/Icon.jsx";
import IconButton from "./components/ui/IconButton.jsx";
import { PanchayatCasesProvider } from "./contexts/PanchayatCasesContext.jsx";
import LanguageSelector from "./i18n/LanguageSelector.jsx";
import { useLanguage } from "./i18n/LanguageContext.jsx";
import { speechLocales } from "./i18n/strings.js";
import { speak as browserSpeak, speakTwice as browserSpeakTwice } from "./lib/speak.js";
import ScreenContent from "./screens/ScreenContent.jsx";

const navigation = [
  { screen: "Welcome", label: "home", icon: "home" },
  { screen: "Capture", label: "scan", icon: "scan" },
  { screen: "Form", label: "reply", icon: "reply" },
  { screen: "Reminder", label: "reminder", icon: "calendar" },
  { screen: "PanchayatMode", label: "panchayat", icon: "village" },
];

function AppContent() {
  const [screen, setScreen] = useState("Welcome");
  const [textScale, setTextScale] = useState(0);
  const [highContrast, setHighContrast] = useState(false);
  const [selectedDocumentId, setSelectedDocumentId] = useState(null);
  const [documentAnalysis, setDocumentAnalysis] = useState(null);
  const [panchayatAction, setPanchayatAction] = useState(null);
  const [voiceUnavailable, setVoiceUnavailable] = useState(false);
  const { language, t } = useLanguage();

  useEffect(() => {
    window.document.documentElement.lang = language;
    window.document.title = t("pageTitle");
    const description = window.document.querySelector('meta[name="description"]');
    if (description) description.content = t("pageDescription");
  }, [language, t]);

  function go(nextScreen, nextDocument = null) {
    setScreen(nextScreen);
    setPanchayatAction(
      nextScreen === "PanchayatMode" && nextDocument?.action === "pendingWork"
        ? "pendingWork"
        : null,
    );
    if (nextScreen === "PanchayatMode") {
      setDocumentAnalysis(null);
      setSelectedDocumentId(null);
    } else if (nextDocument?.kind === "analysis") {
      setDocumentAnalysis(nextDocument);
      setSelectedDocumentId(null);
    } else if (nextDocument) {
      setSelectedDocumentId(nextDocument.id);
      setDocumentAnalysis(null);
    } else if (nextScreen !== "Result") {
      setDocumentAnalysis(null);
    }
    window.scrollTo(0, 0);
  }

  function showVoiceUnavailable() {
    setVoiceUnavailable(true);
  }

  function getSpeechLanguage(localeKey) {
    const languageKey = localeKey.split("-")[0];
    return speechLocales[languageKey] ? languageKey : language;
  }

  function speakWith(text, localeKey, options, speakFunction) {
    const selectedLocale = getSpeechLanguage(localeKey);
    const result = speakFunction(text, speechLocales[selectedLocale], {
      ...options,
      onUnavailable: () => {
        showVoiceUnavailable();
        options.onUnavailable?.();
      },
    });
    if (result.spoken) setVoiceUnavailable(false);
    return result;
  }

  function speak(text, localeKey = language, options = {}) {
    return speakWith(text, localeKey, options, browserSpeak);
  }

  function speakTwice(text, localeKey = language, options = {}) {
    return speakWith(text, localeKey, options, browserSpeakTwice);
  }

  return (
    <div
      className="app-shell"
      data-text-scale={textScale}
      data-contrast={highContrast ? "high" : "normal"}
    >
      <header className="topbar">
        <Brand />
        <div className="topbar-actions">
          <LanguageSelector />
          <div className="text-size-controls" role="group" aria-label={t("textSizeControls")}>
            <Button
              variant="secondary"
              size="utility"
              className="text-size-button"
              type="button"
              aria-label={t("decreaseTextSize")}
              onClick={() => setTextScale((value) => Math.max(-1, value - 1))}
              disabled={textScale <= -1}
            >
              A−
            </Button>
            <Button
              variant="secondary"
              size="utility"
              className="text-size-button"
              type="button"
              aria-label={t("increaseTextSize")}
              onClick={() => setTextScale((value) => Math.min(2, value + 1))}
              disabled={textScale >= 2}
            >
              A+
            </Button>
          </div>
          <IconButton
            icon="contrast"
            size="large"
            className="contrast-toggle"
            label={t("highContrast")}
            aria-pressed={highContrast}
            onClick={() => setHighContrast((value) => !value)}
          />
        </div>
      </header>
      <div className="app-layout">
        <aside className="sidebar">
          <p className="sidebar-label">{t("sidebarLabel")}</p>
          <nav aria-label={t("navigationLabel")}>
            {navigation.map((item) => (
              <button
                key={item.screen}
                className={`nav-item${screen === item.screen ? " active" : ""}`}
                onClick={() => go(item.screen)}
              >
                <span className="nav-icon"><Icon name={item.icon} size={20} /></span>
                <span>{t(item.label)}</span>
                {screen === item.screen && <span className="nav-indicator" />}
              </button>
            ))}
          </nav>
          <div className="sidebar-help">
            <Icon name="chat" size={24} />
            <strong>{t("sidebarHelpTitle")}</strong>
            <small>{t("sidebarHelpText")}</small>
            <button onClick={() => go("PanchayatMode")}>
              {t("sidebarHelpAction")} <Icon name="arrowRight" size={18} />
            </button>
          </div>
          <div className="sidebar-footer">{t("sidebarFooter")}</div>
        </aside>
        <main className="main-content">
          <div className="greeting-bar">
            <span className="greeting-dot" aria-hidden="true" />
            {t("greeting")}
            <span className="greeting-divider" aria-hidden="true">·</span>
            <span>{t("subtitle")}</span>
          </div>
          <ScreenContent
            screen={screen}
            go={go}
            t={t}
            language={language}
            speak={speak}
            speakTwice={speakTwice}
            showVoiceUnavailable={showVoiceUnavailable}
            document={selectedDocumentId}
            analysis={documentAnalysis}
            panchayatAction={panchayatAction}
          />
          {voiceUnavailable && <p className="speech-feedback" role="status">{t("voiceUnavailable")}</p>}
          <footer className="page-footer">
            <Brand compact />
            <span>{t("footerText")}</span>
          </footer>
        </main>
      </div>
      <nav className="mobile-nav" aria-label={t("mobileNavigationLabel")}>
        {navigation.map((item) => (
          <button
            key={item.screen}
            className={screen === item.screen ? "active" : ""}
            onClick={() => go(item.screen)}
          >
            <Icon name={item.icon} size={22} />
            <small>{t(item.label)}</small>
          </button>
        ))}
      </nav>
    </div>
  );
}

export default function App() {
  return (
    <PanchayatCasesProvider>
      <AppContent />
    </PanchayatCasesProvider>
  );
}
