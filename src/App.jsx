import { useState } from "react";
import Brand from "./components/Brand.jsx";
import { useSpeech } from "./hooks/useSpeech.js";
import { copy } from "./i18n/translations.js";
import ScreenContent from "./screens/ScreenContent.jsx";

const navigation = [
  { screen: "Welcome", label: "होम", icon: "⌂" },
  { screen: "Capture", label: "कागज़", icon: "▤" },
  { screen: "Form", label: "फ़ॉर्म", icon: "✎" },
  { screen: "Reminder", label: "याद रखें", icon: "♧" },
  { screen: "PanchayatMode", label: "पंचायत", icon: "⌂" },
];

export default function App() {
  const [screen, setScreen] = useState("Welcome");
  const [document, setDocument] = useState(null);
  const [language, setLanguage] = useState("hi");
  const { speak, listen, listening, speechRecognitionSupported } = useSpeech();
  const t = copy[language];

  function go(nextScreen, nextDocument = null) {
    setScreen(nextScreen);
    if (nextDocument) setDocument(nextDocument);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <Brand />
        <div className="topbar-actions">
          <button className="language-toggle" onClick={() => setLanguage(language === "hi" ? "en" : "hi")} aria-label="भाषा बदलें">
            <span>◉</span> {language === "hi" ? "हिंदी" : "English"} <span className="toggle-chevron">⌄</span>
          </button>
          <button className="profile-button" aria-label="प्रोफ़ाइल">न</button>
        </div>
      </header>
      <div className="app-layout">
        <aside className="sidebar">
          <p className="sidebar-label">आपका सहायक</p>
          <nav aria-label="मुख्य नेविगेशन">
            {navigation.map((item) => <button key={item.screen} className={`nav-item${screen === item.screen ? " active" : ""}`} onClick={() => go(item.screen)}><span className="nav-icon">{item.icon}</span><span>{item.label}</span>{screen === item.screen && <span className="nav-indicator" />}</button>)}
          </nav>
          <div className="sidebar-help"><span>💬</span><strong>मदद चाहिए?</strong><small>हमसे पूछें, हम साथ हैं।</small><button onClick={() => go("PanchayatMode")}>सहायता देखें →</button></div>
          <div className="sidebar-footer">सरल भाषा · आपकी अपनी भाषा</div>
        </aside>
        <main className="main-content">
          <div className="greeting-bar"><span className="greeting-dot" /> {t.greeting}<span className="greeting-divider">·</span><span>{t.subtitle}</span></div>
          <ScreenContent screen={screen} go={go} t={t} speak={speak} listen={listen} listening={listening} speechRecognitionSupported={speechRecognitionSupported} document={document} />
          <footer className="page-footer"><Brand compact /><span>सरकारी जानकारी समझने का आसान तरीका</span></footer>
        </main>
      </div>
      <nav className="mobile-nav" aria-label="मोबाइल नेविगेशन">
        {navigation.map((item) => <button key={item.screen} className={screen === item.screen ? "active" : ""} onClick={() => go(item.screen)}><span>{item.icon}</span><small>{item.label}</small></button>)}
      </nav>
    </div>
  );
}
