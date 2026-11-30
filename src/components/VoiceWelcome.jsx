import { useEffect, useRef, useState } from "react";
import MicButton from "./MicButton.jsx";
import { useLanguage } from "../i18n/LanguageContext.jsx";
import { supportsSpeechRecognition, useSpeechRecognition } from "../hooks/useSpeechRecognition.js";
import { confirmHeardValue } from "../lib/confirm.js";
import { detectLanguage } from "../lib/detectLanguage.js";
import { matchIntent } from "../lib/intent.js";
import { speechLocales, strings } from "../i18n/strings.js";
import Badge from "./ui/Badge.jsx";
import Button from "./ui/Button.jsx";
import Card from "./ui/Card.jsx";
import Icon from "./ui/Icon.jsx";
import WelcomeIllustration from "./WelcomeIllustration.jsx";
import VoiceActivity from "./VoiceActivity.jsx";
import SpeechRecognitionFeedback from "./SpeechRecognitionFeedback.jsx";

export default function VoiceWelcome({ go, speak, showVoiceUnavailable, onDemo, onRoleSelect }) {
  const { language, setLanguage, t } = useLanguage();
  const recognition = useSpeechRecognition(speechLocales[language]);
  const [voiceState, setVoiceState] = useState("idle");
  const [voiceFeedback, setVoiceFeedback] = useState(null);
  const [failureCount, setFailureCount] = useState(0);
  const [showFallback, setShowFallback] = useState(false);
  const [confirmation, setConfirmation] = useState(null);
  const supported = supportsSpeechRecognition();

  const sessionActive = useRef(false);
  const hasRepeatedQuestion = useRef(false);
  const firstSentenceHandled = useRef(false);
  const handledTranscript = useRef("");
  const silenceTimer = useRef(null);
  const restartTimer = useRef(null);
  const suppressNoSpeechRestart = useRef(false);
  const sessionGeneration = useRef(0);
  const currentQuestion = useRef("");
  const currentLocale = useRef(language);
  const failureCountRef = useRef(0);

  function clearTimers() {
    window.clearTimeout(silenceTimer.current);
    window.clearTimeout(restartTimer.current);
    silenceTimer.current = null;
    restartTimer.current = null;
  }

  function beginRecognition(withSilenceTimer = true) {
    if (!sessionActive.current) return;
    handledTranscript.current = "";
    setVoiceState("listening");
    recognition.start();
    if (withSilenceTimer) {
      silenceTimer.current = window.setTimeout(() => {
        if (!sessionActive.current || hasRepeatedQuestion.current) return;
        hasRepeatedQuestion.current = true;
        suppressNoSpeechRestart.current = true;
        setVoiceState("processing");
        recognition.stop();
        const currentGeneration = sessionGeneration.current;
        speak(currentQuestion.current, currentLocale.current, {
          onEnd: () => {
            if (currentGeneration !== sessionGeneration.current || !sessionActive.current) return;
            suppressNoSpeechRestart.current = false;
            beginRecognition(false);
          },
        });
      }, 8000);
    }
  }

  function startSession(question, locale = language, {
    announce = false,
    preserveConfirmation = false,
  } = {}) {
    const currentGeneration = ++sessionGeneration.current;
    clearTimers();
    currentQuestion.current = question;
    currentLocale.current = locale;
    hasRepeatedQuestion.current = false;
    handledTranscript.current = "";
    suppressNoSpeechRestart.current = false;
    sessionActive.current = true;
    setVoiceFeedback("");
    if (!preserveConfirmation) setConfirmation(null);
    setShowFallback(false);
    if (announce) {
      setVoiceState("processing");
      speak(question, locale, {
        onEnd: () => {
          if (currentGeneration === sessionGeneration.current && sessionActive.current) beginRecognition();
        },
      });
    } else {
      beginRecognition();
    }
  }

  function stopSession() {
    sessionGeneration.current += 1;
    sessionActive.current = false;
    clearTimers();
    recognition.stop();
    setVoiceState("idle");
  }

  function handleMicrophone() {
    if (sessionActive.current) {
      stopSession();
      return;
    }
    if (recognition.fallbackRequired) {
      setShowFallback(true);
      return;
    }

    const question = confirmation ? t("confirmQuestion") : t("welcomeQuestion");
    startSession(question, language, { preserveConfirmation: Boolean(confirmation) });
  }

  function handleFailure(locale) {
    sessionGeneration.current += 1;
    sessionActive.current = false;
    clearTimers();
    recognition.stop();
    failureCountRef.current += 1;
    setFailureCount(failureCountRef.current);
    setVoiceFeedback("couldNotHearClearly");
    setVoiceState("idle");
    if (failureCountRef.current >= 2) setShowFallback(true);
    speak(strings[locale].couldNotHearClearly, locale);
  }

  function listenAfterQuestion(currentGeneration) {
    if (currentGeneration !== sessionGeneration.current || !sessionActive.current) return;
    hasRepeatedQuestion.current = false;
    suppressNoSpeechRestart.current = false;
    beginRecognition();
  }

  function askToConfirm(value, intent, locale) {
    const currentGeneration = ++sessionGeneration.current;
    const messages = strings[locale];
    setConfirmation({ value, intent });
    setVoiceFeedback({ key: "heardValue", value });
    setVoiceState("processing");
    currentQuestion.current = messages.confirmQuestion;
    currentLocale.current = locale;
    hasRepeatedQuestion.current = false;
    sessionActive.current = true;

    confirmHeardValue(value, {
      languageCode: speechLocales[locale],
      messages,
      onUnavailable: () => showVoiceUnavailable(locale),
      onEnd: () => listenAfterQuestion(currentGeneration),
    });
  }

  function acceptIntent(intent) {
    sessionGeneration.current += 1;
    sessionActive.current = false;
    clearTimers();
    recognition.stop();
    setConfirmation(null);
    setVoiceFeedback("");
    setVoiceState("idle");

    if (intent === "villager") onRoleSelect("villager");
    if (intent === "villager" || intent === "letter") go("Capture");
    if (intent === "sarpanch") {
      onRoleSelect("sarpanch");
      go("PanchayatMode");
    }
    if (intent === "pendingWork") go("PanchayatMode", { action: "pendingWork" });
  }

  function declineIntent(locale) {
    sessionGeneration.current += 1;
    sessionActive.current = false;
    clearTimers();
    recognition.stop();
    setConfirmation(null);
    setVoiceState("idle");
    setVoiceFeedback("notAccepted");
  }

  useEffect(() => {
    if (!recognition.error || !sessionActive.current) return;

    if (recognition.fallbackRequired) {
      sessionGeneration.current += 1;
      sessionActive.current = false;
      clearTimers();
      setVoiceState("idle");
      setShowFallback(true);
      return;
    }

    if (recognition.error === "no-speech") {
      if (suppressNoSpeechRestart.current) return;
      restartTimer.current = window.setTimeout(() => {
        if (sessionActive.current) beginRecognition(false);
      }, 150);
      return;
    }

    if (recognition.error === "empty-transcript") {
      handleFailure(currentLocale.current);
      return;
    }

    sessionGeneration.current += 1;
    sessionActive.current = false;
    clearTimers();
    setVoiceState("idle");
  }, [recognition.error, recognition.fallbackRequired]);

  useEffect(() => {
    if (!recognition.transcript || recognition.transcript === handledTranscript.current) return;
    handledTranscript.current = recognition.transcript;
    if (!sessionActive.current) return;

    sessionActive.current = false;
    sessionGeneration.current += 1;
    clearTimers();
    recognition.stop();
    setVoiceState("processing");

    let locale = language;
    if (!firstSentenceHandled.current) {
      locale = detectLanguage(recognition.transcript);
      firstSentenceHandled.current = true;
      setLanguage(locale);
    }

    if (recognition.confidence < 0.5) {
      handleFailure(locale);
      return;
    }

    const match = matchIntent(recognition.transcript);
    if (!match.intent) {
      handleFailure(locale);
      return;
    }

    failureCountRef.current = 0;
    setFailureCount(0);
    setShowFallback(false);

    if (confirmation) {
      if (match.intent === "yes") {
        acceptIntent(confirmation.intent);
        return;
      }
      if (match.intent === "no") {
        declineIntent(locale);
        return;
      }
      if (match.intent === "repeat") {
        currentQuestion.current = strings[locale].confirmQuestion;
        currentLocale.current = locale;
        sessionActive.current = true;
        const currentGeneration = ++sessionGeneration.current;
        setVoiceState("processing");
        speak(currentQuestion.current, locale, {
          onEnd: () => listenAfterQuestion(currentGeneration),
        });
        return;
      }
    } else if (match.intent === "repeat") {
      startSession(strings[locale].welcomeQuestion, locale, { announce: true });
      return;
    } else if (match.intent === "yes" || match.intent === "no") {
      const message = strings[locale].intentPrompt;
      setVoiceFeedback("intentPrompt");
      setVoiceState("idle");
      speak(message, locale);
      return;
    }

    askToConfirm(recognition.transcript, match.intent, locale);
  }, [recognition.transcript, recognition.confidence, language, confirmation, setLanguage]);

  useEffect(() => () => {
    sessionActive.current = false;
    clearTimers();
  }, [recognition.stop]);

  function handleFallback(choice) {
    if (choice === "yes") {
      startSession(t("welcomeQuestion"), language);
      return;
    }
    if (choice === "no") {
      sessionActive.current = false;
      sessionGeneration.current += 1;
      clearTimers();
      setShowFallback(false);
      setVoiceFeedback("notAccepted");
      return;
    }
    startSession(t("welcomeQuestion"), language, { announce: true });
  }

  return (
    <section className="welcome-hero welcome-hero-start">
      <div className="welcome-hero-layout">
        <div className="welcome-visual">
          <WelcomeIllustration />
        </div>
        <div className="hero-copy">
          <Badge variant="accent" className="welcome-eyebrow">{t("welcomeEyebrow")}</Badge>
          <h1>{t("welcomeQuestion")}</h1>
          <p>{t("welcomeDescription")}</p>
          <MicButton
            state={voiceState}
            label={voiceState === "listening" ? t("microphoneListening") : voiceState === "processing" ? t("processing") : t("microphone")}
            onClick={handleMicrophone}
            disabled={!supported || recognition.fallbackRequired}
            audioLevel={recognition.audioLevel}
            audioLevelAvailable={recognition.audioLevelAvailable}
          />
          <VoiceActivity
            listening={recognition.listening}
            level={recognition.audioLevel}
            levelAvailable={recognition.audioLevelAvailable}
            transcript={recognition.interimTranscript}
            hint={t("voiceListeningHint")}
          />
          <SpeechRecognitionFeedback
            error={recognition.error}
            fallbackRequired={recognition.fallbackRequired}
            microphonePermission={recognition.microphonePermission}
            retryingPermission={recognition.retryingPermission}
            t={t}
          />
          <div className="role-actions">
            <Card
              as="button"
              type="button"
              interactive
              className="role-card villager-role-card"
              onClick={() => {
                onRoleSelect("villager");
                go("Capture");
              }}
            >
              <span className="role-icon"><Icon name="user" size={26} /></span>
              <span className="role-card-label">{t("villager")}</span>
              <Icon name="arrowRight" size={20} className="role-arrow" />
            </Card>
            <Card
              as="button"
              type="button"
              interactive
              className="role-card sarpanch-role-card"
              onClick={() => {
                onRoleSelect("sarpanch");
                go("PanchayatMode");
              }}
            >
              <span className="role-icon"><Icon name="leader" size={26} /></span>
              <span className="role-card-label">{t("sarpanch")}</span>
              <Icon name="arrowRight" size={20} className="role-arrow" />
            </Card>
          </div>
          <Button
            variant="secondary"
            className="sample-demo-button"
            type="button"
            icon="scan"
            onClick={onDemo}
          >
            {t("demoButton")}
          </Button>
          {!supported && <p className="voice-hint" role="status">{t("microphoneUnavailable")}</p>}
          {voiceFeedback && (
            <p className="voice-feedback" role="status">
              {typeof voiceFeedback === "string"
                ? t(voiceFeedback)
                : `${t(voiceFeedback.key)} ${voiceFeedback.value}. ${t("confirmQuestion")}`}
            </p>
          )}
          {confirmation && (
            <div className="voice-confirmation">
              <p>{t("heardValue")} <strong>{confirmation.value}</strong></p>
              <p>{t("confirmQuestion")}</p>
              <div className="voice-action-buttons">
                <button className="button button-primary" onClick={() => acceptIntent(confirmation.intent)}>{t("yes")}</button>
                <button className="button button-secondary" onClick={() => declineIntent(language)}>{t("no")}</button>
                <button className="button button-secondary" onClick={() => {
                  currentQuestion.current = t("confirmQuestion");
                  currentLocale.current = language;
                  startSession(t("confirmQuestion"), language, {
                    announce: true,
                    preserveConfirmation: true,
                  });
                }}>{t("repeat")}</button>
              </div>
            </div>
          )}
          {showFallback && !recognition.fallbackRequired && (
            <div className="voice-fallback">
              <p>{t("fallbackQuestion")}</p>
              <div className="voice-action-buttons">
                <button className="button button-primary" onClick={() => handleFallback("yes")}>{t("yes")}</button>
                <button className="button button-secondary" onClick={() => handleFallback("no")}>{t("no")}</button>
                <button className="button button-secondary" onClick={() => handleFallback("repeat")}>{t("repeat")}</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
