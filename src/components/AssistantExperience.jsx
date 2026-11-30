import { useEffect, useRef, useState } from "react";
import { supportsSpeechRecognition, useSpeechRecognition } from "../hooks/useSpeechRecognition.js";
import { speechLocales } from "../i18n/strings.js";
import { matchIntent } from "../lib/intent.js";
import ActionCards from "./ActionCards.jsx";
import BottomSheet from "./ui/BottomSheet.jsx";
import Icon from "./ui/Icon.jsx";
import VoiceActivity from "./VoiceActivity.jsx";
import SpeechRecognitionFeedback from "./SpeechRecognitionFeedback.jsx";

const commandConfidenceThreshold = 0.72;
const supportedCommands = new Set(["scan", "letter", "form", "reminder", "pendingWork", "help", "villager", "sarpanch"]);

export function FirstVisitGuide({ open, step, onSkip, onNext, t }) {
  const steps = t("introSteps");
  const currentStep = steps[step];
  const icons = ["mic", "scan", "shield"];

  return (
    <BottomSheet
      open={open}
      title={t("introTitle")}
      closeLabel={t("introSkip")}
      onClose={onSkip}
    >
      <div className="intro-step-dots" aria-hidden="true">
        {steps.map((item, index) => (
          <span key={item.title} className={index === step ? "active" : index < step ? "complete" : ""} />
        ))}
      </div>
      <article className="intro-step" key={step} aria-live="polite">
        <span className="intro-step-icon"><Icon name={icons[step]} size={32} /></span>
        <h3>{currentStep.title}</h3>
        <p>{currentStep.description}</p>
      </article>
      <div className="intro-step-actions">
        <button type="button" className="button button-secondary" onClick={onSkip}>
          {t("introSkip")}
        </button>
        <button type="button" className="button button-primary" onClick={onNext}>
          {step === steps.length - 1 ? t("introFinish") : t("introNext")}
        </button>
      </div>
    </BottomSheet>
  );
}

export function HelpSheet({ open, onClose, speak, language, t }) {
  const questions = t("helpQuestions");
  const contacts = t("helpContacts");

  return (
    <BottomSheet
      open={open}
      title={t("sidebarHelpTitle")}
      closeLabel={t("toastDismiss")}
      onClose={onClose}
    >
      <section className="help-voice-guide">
        <h3>{t("helpVoiceTitle")}</h3>
        <p>{t("helpVoiceText")}</p>
        <button
          type="button"
          className="button button-secondary"
          onClick={() => speak(t("helpVoiceText"), language)}
        >
          <Icon name="volume" size={19} /> {t("listen")}
        </button>
      </section>
      <section className="help-questions">
        <h3>{t("helpQuestionsTitle")}</h3>
        {questions.map(([question, answer]) => (
          <details key={question}>
            <summary>{question}</summary>
            <p>{answer}</p>
          </details>
        ))}
      </section>
      <section className="help-contacts">
        <h3>{t("helpContactsTitle")}</h3>
        {contacts.map(([title, detail]) => (
          <article key={title}>
            <strong>{title}</strong>
            <p>{detail}</p>
          </article>
        ))}
      </section>
    </BottomSheet>
  );
}

export default function VoiceCommandAssistant({ language, t, onCommand }) {
  const recognition = useSpeechRecognition(speechLocales[language]);
  const supported = supportsSpeechRecognition();
  const [open, setOpen] = useState(false);
  const [showChoices, setShowChoices] = useState(!supported);
  const [messageKey, setMessageKey] = useState(supported ? "" : "microphoneUnavailable");
  const handledTranscript = useRef("");

  function startListening() {
    if (!supported || recognition.fallbackRequired) {
      setShowChoices(true);
      return;
    }
    handledTranscript.current = "";
    setShowChoices(false);
    setMessageKey("");
    recognition.start();
  }

  function closeAssistant() {
    recognition.stop();
    setOpen(false);
  }

  function runCommand(intent) {
    recognition.stop();
    setOpen(false);
    onCommand(intent);
  }

  function openAssistant() {
    setOpen(true);
    if (supported && !recognition.fallbackRequired) startListening();
    else {
      setShowChoices(true);
      if (!supported) setMessageKey("microphoneUnavailable");
    }
  }

  useEffect(() => {
    if (!open || !recognition.transcript || handledTranscript.current === recognition.transcript) return;
    handledTranscript.current = recognition.transcript;
    const match = matchIntent(recognition.transcript);
    if (
      recognition.confidence < 0.5
      || !supportedCommands.has(match.intent)
      || match.confidence < commandConfidenceThreshold
    ) {
      setMessageKey("voiceCommandUnclear");
      setShowChoices(true);
      return;
    }
    runCommand(match.intent);
  }, [open, recognition.transcript, recognition.confidence]);

  useEffect(() => {
    if (!open || !recognition.error) return;
    setShowChoices(true);
    setMessageKey(recognition.error === "unsupported" ? "microphoneUnavailable" : "");
  }, [open, recognition.error]);

  return (
    <>
      <button
        type="button"
        className="floating-voice-button"
        onClick={openAssistant}
        aria-label={t("voiceCommandTitle")}
      >
        <Icon name="mic" size={28} />
        <span>{t("voiceCommandTitle")}</span>
      </button>
      <BottomSheet
        open={open}
        title={t("voiceCommandTitle")}
        closeLabel={t("toastDismiss")}
        onClose={closeAssistant}
      >
        <p className="voice-command-prompt">{t("voiceCommandPrompt")}</p>
        <p className="voice-command-examples">{t("voiceCommandExamples")}</p>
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
        {messageKey && <p className="speech-feedback" role="status">{t(messageKey)}</p>}
        <button
          type="button"
          className="voice-command-retry"
          onClick={startListening}
          disabled={!supported || recognition.listening || recognition.fallbackRequired}
        >
          <Icon name="mic" size={20} />
          {recognition.listening ? t("microphoneListening") : t("voiceCommandStart")}
        </button>
        {showChoices && (
          <section className="voice-command-fallback">
            <h3>{t("voiceCommandFallbackTitle")}</h3>
            <p>{t("voiceCommandFallbackHint")}</p>
            <ActionCards
              t={t}
              onChoose={runCommand}
              className="voice-command-action-grid"
            />
          </section>
        )}
      </BottomSheet>
    </>
  );
}
