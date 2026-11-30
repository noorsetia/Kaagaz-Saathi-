import { lazy, Suspense, useEffect, useRef, useState } from "react";
import Brand from "./components/Brand.jsx";
import InAppBrowserBanner from "./components/InAppBrowserBanner.jsx";
import Button from "./components/ui/Button.jsx";
import Icon from "./components/ui/Icon.jsx";
import IconButton from "./components/ui/IconButton.jsx";
import Stepper from "./components/ui/Stepper.jsx";
import Toast from "./components/ui/Toast.jsx";
import SpeakingIndicator from "./components/SpeakingIndicator.jsx";
import VoiceCommandAssistant, {
  FirstVisitGuide,
  HelpSheet,
} from "./components/AssistantExperience.jsx";
import { PanchayatCasesProvider } from "./contexts/PanchayatCasesContext.jsx";
import LanguageSelector from "./i18n/LanguageSelector.jsx";
import { useLanguage } from "./i18n/LanguageContext.jsx";
import { speechLocales } from "./i18n/strings.js";
import { cancelSpeech, speak as browserSpeak, speakTwice as browserSpeakTwice } from "./lib/speak.js";
import { fraudCheck } from "./lib/fraudCheck.js";
import { summarize } from "./lib/summarize.js";

const navigation = [
  { screen: "Welcome", label: "home", icon: "home" },
  { screen: "Capture", label: "scan", icon: "scan" },
  { screen: "Form", label: "reply", icon: "reply" },
  { screen: "Reminder", label: "reminder", icon: "calendar" },
  { screen: "PanchayatMode", label: "panchayat", icon: "village" },
];

function screenLoader(exportName) {
  return () => import("./screens/ScreenContent.jsx")
    .then((module) => ({ default: module[exportName] }));
}

const screenLoaders = {
  Welcome: screenLoader("WelcomeScreen"),
  Capture: screenLoader("CaptureScreen"),
  Result: screenLoader("ResultScreen"),
  Form: screenLoader("FormScreen"),
  Reminder: screenLoader("ReminderScreen"),
  PanchayatMode: screenLoader("PanchayatModeScreen"),
};
const screenComponents = Object.fromEntries(
  Object.entries(screenLoaders).map(([name, load]) => [name, lazy(load)]),
);
const nextScreenByScreen = {
  Welcome: "Capture",
  Capture: "Result",
  Result: "Form",
  Form: "Reminder",
  Reminder: "PanchayatMode",
};

function getSessionHighContrast() {
  try {
    return typeof window !== "undefined"
      && window.sessionStorage.getItem("kaagaz-saathi-high-contrast") === "true";
  } catch (error) {
    console.error("Could not read the high-contrast session setting", error);
    return false;
  }
}

function AppContent() {
  const [screen, setScreen] = useState("Welcome");
  const [textScale, setTextScale] = useState(0);
  const [highContrast, setHighContrast] = useState(getSessionHighContrast);
  const [selectedDocumentId, setSelectedDocumentId] = useState(null);
  const [documentAnalysis, setDocumentAnalysis] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [captureFlow, setCaptureFlow] = useState({
    saveAsCase: false,
    initialImage: null,
    initialSampleFile: null,
  });
  const [panchayatAction, setPanchayatAction] = useState(null);
  const [voiceUnavailable, setVoiceUnavailable] = useState(false);
  const [activeSpeech, setActiveSpeech] = useState(null);
  const [toast, setToast] = useState(null);
  const [demoStage, setDemoStage] = useState(null);
  const [offline, setOffline] = useState(() => !navigator.onLine);
  const [installPrompt, setInstallPrompt] = useState(null);
  const [recentActivity, setRecentActivity] = useState([]);
  const [guideOpen, setGuideOpen] = useState(true);
  const [guideStep, setGuideStep] = useState(0);
  const [helpOpen, setHelpOpen] = useState(false);
  const [currentHour, setCurrentHour] = useState(() => new Date().getHours());
  const { language, t } = useLanguage();
  const speechIdRef = useRef(0);
  const demoRunRef = useRef({ active: false, id: 0 });
  const demoTimerRef = useRef(null);
  const toastTimerRef = useRef(null);
  const guideSpeechStartedRef = useRef(false);

  useEffect(() => {
    window.document.documentElement.lang = language;
    window.document.title = t("pageTitle");
    const description = window.document.querySelector('meta[name="description"]');
    if (description) description.content = t("pageDescription");
  }, [language, t]);

  useEffect(() => {
    const updateNetworkState = () => setOffline(!navigator.onLine);
    window.addEventListener("online", updateNetworkState);
    window.addEventListener("offline", updateNetworkState);
    return () => {
      window.removeEventListener("online", updateNetworkState);
      window.removeEventListener("offline", updateNetworkState);
    };
  }, []);

  useEffect(() => {
    const timerId = window.setInterval(() => setCurrentHour(new Date().getHours()), 60_000);
    return () => window.clearInterval(timerId);
  }, []);

  useEffect(() => {
    try {
      window.sessionStorage.setItem("kaagaz-saathi-high-contrast", String(highContrast));
    } catch (error) {
      console.error("Could not save the high-contrast session setting", error);
    }
  }, [highContrast]);

  useEffect(() => {
    const handleInstallPrompt = (event) => {
      event.preventDefault();
      setInstallPrompt(event);
    };
    const handleInstalled = () => setInstallPrompt(null);
    window.addEventListener("beforeinstallprompt", handleInstallPrompt);
    window.addEventListener("appinstalled", handleInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleInstallPrompt);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  useEffect(() => {
    const nextScreen = nextScreenByScreen[screen];
    if (!nextScreen) return undefined;
    const timeoutId = window.setTimeout(() => {
      screenLoaders[nextScreen]().catch((error) => {
        console.error(`Could not preload the ${nextScreen} screen`, error);
      });
    }, 1400);
    return () => window.clearTimeout(timeoutId);
  }, [screen]);

  function showToast(messageKey, kind = "success") {
    window.clearTimeout(toastTimerRef.current);
    setToast({ messageKey, kind });
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }

  function stopSpeaking() {
    speechIdRef.current += 1;
    cancelSpeech();
    setActiveSpeech(null);
  }

  function cancelDemo() {
    demoRunRef.current = { active: false, id: demoRunRef.current.id + 1 };
    window.clearTimeout(demoTimerRef.current);
    setDemoStage(null);
    stopSpeaking();
  }

  function rememberResult(nextDocument) {
    if (!nextDocument) return;
    const text = nextDocument.text
      ?? `${nextDocument.title ?? ""}\n${nextDocument.description ?? ""}`.trim();
    const baseAnalysis = nextDocument.kind === "analysis"
      ? nextDocument
      : {
        id: `catalog-${nextDocument.id}`,
        kind: "analysis",
        text,
        displayTitle: nextDocument.title,
      };
    const analysis = {
      ...baseAnalysis,
      summary: baseAnalysis.summary ?? summarize(text),
      fraud: baseAnalysis.fraud ?? fraudCheck(text),
      imageUrl: null,
    };
    setRecentActivity((current) => [
      { id: analysis.id, analysis },
      ...current.filter((item) => item.id !== analysis.id),
    ].slice(0, 4));
  }

  function go(nextScreen, nextDocument = null, {
    keepDemo = false,
    saveAsCase = false,
    initialImage = null,
    initialSampleFile = null,
  } = {}) {
    if (demoRunRef.current.active && !keepDemo) cancelDemo();
    if (nextScreen === "Result" && nextDocument) rememberResult(nextDocument);
    setCaptureFlow(nextScreen === "Capture"
      ? { saveAsCase, initialImage, initialSampleFile }
      : { saveAsCase: false, initialImage: null, initialSampleFile: null });
    if (
      documentAnalysis?.imageUrl
      && documentAnalysis.imageUrl !== nextDocument?.imageUrl
      && documentAnalysis.imageUrl.startsWith("blob:")
    ) {
      URL.revokeObjectURL(documentAnalysis.imageUrl);
    }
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

  function runAction(intent) {
    if (intent === "help") {
      setHelpOpen(true);
      return;
    }
    if (intent === "pendingWork") {
      go("PanchayatMode", { action: "pendingWork" });
      return;
    }
    if (intent === "sarpanch") {
      setUserRole("sarpanch");
      go("PanchayatMode");
      return;
    }
    if (intent === "villager") setUserRole("villager");
    if (intent === "letter" || intent === "villager" || intent === "scan") {
      go("Capture");
    } else if (intent === "form") {
      go("Form");
    } else if (intent === "reminder") {
      go("Reminder");
    }
  }

  function showVoiceUnavailable() {
    setVoiceUnavailable(true);
  }

  async function installApp() {
    if (!installPrompt) return;
    const promptEvent = installPrompt;
    setInstallPrompt(null);
    try {
      await promptEvent.prompt();
      const { outcome } = await promptEvent.userChoice;
      if (outcome === "accepted") showToast("installSuccess");
    } catch (error) {
      console.error("App installation prompt failed", error);
      showToast("installError", "error");
    }
  }

  function getSpeechLanguage(localeKey) {
    const languageKey = localeKey.split("-")[0];
    return speechLocales[languageKey] ? languageKey : language;
  }

  function speakWith(text, localeKey, options, speakFunction) {
    const selectedLocale = getSpeechLanguage(localeKey);
    const speechId = ++speechIdRef.current;
    const isCurrentSpeech = () => speechId === speechIdRef.current;
    const result = speakFunction(text, speechLocales[selectedLocale], {
      ...options,
      onStart: (event) => {
        if (isCurrentSpeech()) setActiveSpeech({ text, characterIndex: 0 });
        options.onStart?.(event);
      },
      onBoundary: (event) => {
        if (isCurrentSpeech()) {
          setActiveSpeech({ text, characterIndex: Number.isFinite(event.charIndex) ? event.charIndex : 0 });
        }
        options.onBoundary?.(event);
      },
      onEnd: (event) => {
        if (isCurrentSpeech()) setActiveSpeech(null);
        options.onEnd?.(event);
      },
      onError: (event) => {
        if (isCurrentSpeech()) setActiveSpeech(null);
        options.onError?.(event);
      },
      onUnavailable: () => {
        if (isCurrentSpeech()) setActiveSpeech(null);
        showVoiceUnavailable();
        options.onUnavailable?.();
      },
    });
    if (result.spoken) {
      setVoiceUnavailable(false);
      setActiveSpeech({ text, characterIndex: 0 });
    } else {
      setActiveSpeech(null);
    }
    return result;
  }

  function speak(text, localeKey = language, options = {}) {
    return speakWith(text, localeKey, options, browserSpeak);
  }

  function speakTwice(text, localeKey = language, options = {}) {
    return speakWith(text, localeKey, options, browserSpeakTwice);
  }

  function completeStep(onEnd, messageKey = "stepDone") {
    showToast(messageKey);
    speak(t("done"), language, { onEnd });
  }

  function skipGuide() {
    stopSpeaking();
    setGuideOpen(false);
  }

  function advanceGuide() {
    const nextStep = guideStep + 1;
    if (nextStep >= t("introSteps").length) {
      completeStep(() => setGuideOpen(false));
      return;
    }
    setGuideStep(nextStep);
    completeStep(() => {
      const step = t("introSteps")[nextStep];
      speak(`${step.title}. ${step.description}`, language);
    });
  }

  useEffect(() => {
    if (!guideOpen || guideSpeechStartedRef.current) return;
    guideSpeechStartedRef.current = true;
    const step = t("introSteps")[0];
    speak(`${step.title}. ${step.description}`, language);
  }, [guideOpen]);

  function startSampleDemo() {
    cancelDemo();
    const runId = demoRunRef.current.id + 1;
    setDemoStage("demoScanStage");
    go("Capture");
    demoRunRef.current = { active: true, id: runId };
    speak(t("demoScanNarration"), language);
    const samplePromise = fetch(`${import.meta.env.BASE_URL}samples/bank-letter.txt`)
      .then((response) => {
        if (!response.ok) throw new Error(`Sample letter request failed: ${response.status}`);
        return response.text();
      });

    demoTimerRef.current = window.setTimeout(async () => {
      try {
        const text = await samplePromise;
        if (!demoRunRef.current.active || demoRunRef.current.id !== runId) return;
        const analysis = {
          kind: "analysis",
          id: `demo-${Date.now()}`,
          text,
          confidence: 1,
          fraud: fraudCheck(text),
          summary: summarize(text),
        };
        setDemoStage("demoCheckStage");
        go("Result", analysis, { keepDemo: true });

        demoTimerRef.current = window.setTimeout(() => {
          if (!demoRunRef.current.active || demoRunRef.current.id !== runId) return;
          setDemoStage("demoReplyStage");
          go("Form", null, { keepDemo: true });
          speak(t("demoReplyNarration"), language);

          demoTimerRef.current = window.setTimeout(() => {
            if (!demoRunRef.current.active || demoRunRef.current.id !== runId) return;
            setDemoStage("demoReminderStage");
            go("Reminder", null, { keepDemo: true });
            speak(t("demoReminderNarration"), language);

            demoTimerRef.current = window.setTimeout(() => {
              if (!demoRunRef.current.active || demoRunRef.current.id !== runId) return;
              demoRunRef.current.active = false;
              setDemoStage(null);
              go("Result", analysis, { keepDemo: true });
              showToast("demoFinished", "info");
            }, 6500);
          }, 7000);
        }, 9500);
      } catch (error) {
        console.error("Sample letter demo failed", error);
        if (!demoRunRef.current.active || demoRunRef.current.id !== runId) return;
        demoRunRef.current.active = false;
        setDemoStage(null);
        go("Capture", null, { keepDemo: true });
        showToast("demoError", "error");
      }
    }, 3500);
  }

  useEffect(() => () => {
    window.clearTimeout(demoTimerRef.current);
    window.clearTimeout(toastTimerRef.current);
    if (documentAnalysis?.imageUrl?.startsWith("blob:")) URL.revokeObjectURL(documentAnalysis.imageUrl);
    cancelSpeech();
  }, [documentAnalysis]);

  const activeStepByScreen = {
    Capture: 0,
    Result: 2,
    Form: 3,
    Reminder: 4,
  };
  const ActiveScreen = screenComponents[screen] ?? screenComponents.Welcome;

  return (
    <div
      className="app-shell"
      data-screen={screen}
      data-text-scale={textScale}
      data-contrast={highContrast ? "high" : "normal"}
      data-speaking={activeSpeech ? "true" : "false"}
    >
      <header className="topbar">
        <Brand />
        <div className="topbar-actions">
          <LanguageSelector />
          {installPrompt && (
            <Button
              variant="secondary"
              size="utility"
              className="install-app-button"
              icon="install"
              onClick={installApp}
            >
              {t("installApp")}
            </Button>
          )}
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
      <InAppBrowserBanner t={t} />
      <div className="app-layout">
        <aside className="sidebar">
          <Brand compact />
          <p className="sidebar-label">{t("sidebarLabel")}</p>
          <nav aria-label={t("navigationLabel")}>
            {navigation.map((item) => (
              <button
                key={item.screen}
                className={`nav-item${screen === item.screen ? " active" : ""}`}
                onClick={() => go(item.screen)}
                aria-current={screen === item.screen ? "page" : undefined}
              >
                <span className="nav-icon"><Icon name={item.icon} size={20} /></span>
                <span>{t(item.label)}</span>
                {screen === item.screen && <span className="nav-indicator" />}
              </button>
            ))}
          </nav>
          <button type="button" className="sidebar-help sidebar-help-button" onClick={() => setHelpOpen(true)}>
            <Icon name="chat" size={24} />
            <strong>{t("sidebarHelpTitle")}</strong>
            <small>{t("sidebarHelpText")}</small>
            <span className="sidebar-help-action">
              {t("sidebarHelpAction")} <Icon name="arrowRight" size={18} />
            </span>
          </button>
          <div className="sidebar-footer">{t("sidebarFooter")}</div>
        </aside>
        <main className="main-content">
          <div className="greeting-bar">
            <span className="greeting-dot" aria-hidden="true" />
            {t(screen === "Welcome"
              ? currentHour < 12
                ? "homeGreetingMorning"
                : currentHour < 17
                  ? "homeGreetingAfternoon"
                  : "homeGreetingEvening"
              : "greeting")}
            <span className="greeting-divider" aria-hidden="true">·</span>
            <span>{t("subtitle")}</span>
          </div>
          {offline && <div className="offline-banner" role="status">{t("offlineBanner")}</div>}
          {screen !== "Welcome" && screen !== "PanchayatMode" && (
            <Stepper
              className="journey-stepper"
              steps={t("journeySteps")}
              currentStep={activeStepByScreen[screen] ?? 0}
              label={t("journeyStepperLabel")}
            />
          )}
          <div className="screen-transition" key={screen}>
            <Suspense fallback={<p className="route-loading" role="status" aria-live="polite">{t("screenLoading")}</p>}>
              <ActiveScreen
                go={go}
                t={t}
                language={language}
                speak={speak}
                speakTwice={speakTwice}
                showVoiceUnavailable={showVoiceUnavailable}
                showToast={showToast}
                onDemo={startSampleDemo}
                demoStage={demoStage}
                document={selectedDocumentId}
                analysis={documentAnalysis}
                panchayatAction={panchayatAction}
                onRoleSelect={setUserRole}
                userRole={userRole}
                saveAsCaseFlow={captureFlow.saveAsCase}
                initialImage={captureFlow.initialImage}
                initialSampleFile={captureFlow.initialSampleFile}
                onStepComplete={completeStep}
                onRunAction={runAction}
                onHelp={() => setHelpOpen(true)}
                recentActivity={recentActivity}
              />
            </Suspense>
          </div>
          {voiceUnavailable && <p className="speech-feedback" role="status">{t("voiceUnavailable")}</p>}
          <footer className="page-footer">
            <Brand compact />
            <span>{t("footerText")}</span>
          </footer>
        </main>
      </div>
      <SpeakingIndicator
        text={activeSpeech?.text}
        characterIndex={activeSpeech?.characterIndex}
        aboveActionBar={screen === "Result"}
        stopLabel={t("stopSpeaking")}
        speakingLabel={t("speakingNow")}
        onStop={stopSpeaking}
      />
      <Toast
        message={t(demoStage ?? toast?.messageKey ?? "")}
        kind={demoStage ? "info" : toast?.kind}
        closeLabel={t("toastDismiss")}
        onDismiss={() => {
          if (demoStage) cancelDemo();
          setToast(null);
        }}
      />
      <FirstVisitGuide
        open={guideOpen}
        step={guideStep}
        onSkip={skipGuide}
        onNext={advanceGuide}
        t={t}
      />
      <HelpSheet
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        speak={speak}
        language={language}
        t={t}
      />
      <VoiceCommandAssistant
        language={language}
        t={t}
        onCommand={runAction}
      />
      <nav className="mobile-nav" aria-label={t("mobileNavigationLabel")}>
        {navigation.map((item) => (
          <button
            key={item.screen}
            className={screen === item.screen ? "active" : ""}
            onClick={() => go(item.screen)}
            aria-current={screen === item.screen ? "page" : undefined}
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
