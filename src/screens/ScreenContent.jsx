import { useEffect, useId, useRef, useState } from "react";
import ActionCards from "../components/ActionCards.jsx";
import DocumentCapture from "../components/DocumentCapture.jsx";
import { usePanchayatCases } from "../contexts/PanchayatCasesContext.jsx";
import { supportsSpeechRecognition, useSpeechRecognition } from "../hooks/useSpeechRecognition.js";
import { speechLocales } from "../i18n/strings.js";
import { answerFollowUp } from "../lib/answers.js";
import { createDemoCases, createManualCase, sortCasesByDeadline } from "../lib/cases.js";
import { confirmHeardValue } from "../lib/confirm.js";
import { explainOfficialTerms } from "../lib/glossary.js";
import { fraudCheck, orderFraudReasons } from "../lib/fraudCheck.js";
import { formatAmount, formatDate, getDaysUntilDate } from "../lib/formatValues.js";
import { matchIntent } from "../lib/intent.js";
import { joinSentences } from "../lib/sentences.js";
import { getProcedure, getProcedureStepsForAllLanguages } from "../lib/procedures.js";
import {
  createIcsContent,
  getReminderTriggerAt,
  parseReminderLeadDays,
  reminderLeadOptions,
  scheduleReminder,
} from "../lib/reminders.js";
import { summarize } from "../lib/summarize.js";
import Icon from "../components/ui/Icon.jsx";
import Badge from "../components/ui/Badge.jsx";
import Button from "../components/ui/Button.jsx";
import MicButton from "../components/MicButton.jsx";
import VoiceActivity from "../components/VoiceActivity.jsx";

const hasAiApiKey = Boolean(import.meta.env?.VITE_AI_API_KEY);

function PageHeading({ eyebrow, title, description, onSpeak, t }) {
  return (
    <div className="page-heading">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        {description && <p className="page-description">{description}</p>}
      </div>
      {onSpeak && (
        <button className="listen-button" onClick={onSpeak} aria-label={t("listenPage")}>
          <Icon name="volume" size={20} /><span>{t("listen")}</span>
        </button>
      )}
    </div>
  );
}

function Welcome({
  go,
  t,
  speak,
  language,
  onDemo,
  onRunAction,
  onHelp,
  recentActivity,
  onRoleSelect,
}) {
  const [tipIndex, setTipIndex] = useState(0);
  const safetyTips = t("safetyTips");

  useEffect(() => {
    const timerId = window.setInterval(() => {
      setTipIndex((current) => (current + 1) % safetyTips.length);
    }, 9000);
    return () => window.clearInterval(timerId);
  }, [safetyTips.length]);

  return (
    <>
      <section className="home-actions-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">{t("welcomeEyebrow")}</p>
            <h1>{t("homeActionPrompt")}</h1>
          </div>
          <button
            type="button"
            className="text-button"
            onClick={() => speak(t("homeActionPrompt"), language)}
            aria-label={t("listenPage")}
          >
            <Icon name="volume" size={20} /> {t("listen")}
          </button>
        </div>
        <ActionCards t={t} onChoose={onRunAction} />
      </section>
      <section className="home-quick-actions" aria-label={t("navigationLabel")}>
        <button type="button" onClick={() => {
          onRoleSelect("sarpanch");
          go("PanchayatMode");
        }}>
          <Icon name="village" size={20} />
          <span>{t("panchayat")}</span>
        </button>
        <button type="button" onClick={onDemo}>
          <Icon name="scan" size={20} />
          <span>{t("demoButton")}</span>
        </button>
        <a
          href={`https://wa.me/?text=${encodeURIComponent(`${t("shareInviteMessage")} ${window.location.origin}`)}`}
          target="_blank"
          rel="noreferrer"
        >
          <Icon name="share" size={20} />
          <span>{t("shareApp")}</span>
        </a>
      </section>
      <section className="recent-activity-section" aria-labelledby="recent-activity-title">
        <div className="section-heading">
          <h2 id="recent-activity-title">{t("recentActivityTitle")}</h2>
        </div>
        {recentActivity.length ? (
          <div className="recent-activity-strip">
            {recentActivity.map((item) => {
              const { analysis } = item;
              const title = analysis.displayTitle ?? t(analysis.summary.whatKey);
              const amount = analysis.summary.amounts?.[0]
                ? formatAmount(analysis.summary.amounts[0], language, t("currencyRupees"))
                : t("recentActivityMissing");
              const deadline = analysis.summary.deadline
                ? formatDate(analysis.summary.deadline, language, t("monthNames"))
                : t("recentActivityMissing");
              return (
                <button
                  type="button"
                  className="recent-activity-card"
                  key={item.id}
                  onClick={() => go("Result", analysis)}
                  aria-label={`${t("recentActivityOpen")}: ${title}. ${t(`fraudLevel${analysis.fraud.level[0].toUpperCase()}${analysis.fraud.level.slice(1)}`)}. ${t("recentActivityAmount")}: ${amount}. ${t("recentActivityDeadline")}: ${deadline}.`}
                >
                  <span className={`recent-safety-dot level-${analysis.fraud.level}`} aria-hidden="true" />
                  <strong>{title}</strong>
                  <span>{t("recentActivityAmount")}: {amount}</span>
                  <span>{t("recentActivityDeadline")}: {deadline}</span>
                </button>
              );
            })}
          </div>
        ) : (
          <p className="recent-activity-empty">{t("recentActivityEmpty")}</p>
        )}
      </section>
      <section className="safety-tips-card" aria-live="polite">
        <div>
          <p className="eyebrow">{t("safetyTipsTitle")}</p>
          <p>{safetyTips[tipIndex]}</p>
        </div>
        <button
          type="button"
          className="text-button"
          onClick={() => speak(safetyTips[tipIndex], language)}
        >
          <Icon name="volume" size={20} /> {t("listen")}
        </button>
      </section>
      <section className="home-help-card">
        <Icon name="chat" size={24} />
        <div>
          <strong>{t("sidebarHelpTitle")}</strong>
          <p>{t("sidebarHelpText")}</p>
        </div>
        <button type="button" onClick={onHelp}>{t("sidebarHelpAction")}</button>
      </section>
      <div className="trust-note">
        <Icon name="shield" size={24} />
        <p><strong>{t("trustTitle")}</strong><br />{t("trustText")}</p>
        <Icon name="arrowRight" size={20} className="trust-arrow" />
      </div>
    </>
  );
}

function Capture({
  go,
  speak,
  language,
  t,
  demoStage,
  saveAsCaseFlow = false,
  initialImage = null,
  initialSampleFile = null,
  onStepComplete,
}) {
  const searchInputId = useId();
  const [query, setQuery] = useState("");
  const [voiceError, setVoiceError] = useState(null);
  const [captureError, setCaptureError] = useState(null);
  const [reading, setReading] = useState(false);
  const [progress, setProgress] = useState(0);
  const handledTranscript = useRef("");
  const initialCaptureStarted = useRef(false);
  const recognition = useSpeechRecognition(speechLocales[language]);
  const speechRecognitionSupported = supportsSpeechRecognition();
  const documents = t("documents");
  const filtered = documents.filter((doc) =>
    `${doc.title} ${doc.description}`.toLowerCase().includes(query.toLowerCase()),
  );

  useEffect(() => {
    if (recognition.transcript && recognition.transcript !== handledTranscript.current) {
      handledTranscript.current = recognition.transcript;
      setQuery(recognition.transcript);
      setVoiceError(null);
    }
  }, [recognition.transcript]);

  useEffect(() => {
    if (!recognition.error) return;
    setVoiceError(
      recognition.error === "not-allowed" || recognition.error === "service-not-allowed"
        ? "speechPermissionError"
        : "couldNotHearClearly",
    );
  }, [recognition.error, t]);

  function showAnalysis(text, confidence, source, imageUrl = null) {
    onStepComplete();
    go("Result", {
      kind: "analysis",
      id: `${source}-${Date.now()}`,
      text,
      confidence,
      imageUrl,
      fraud: fraudCheck(text),
      summary: summarize(text),
      saveAsCase: saveAsCaseFlow,
    });
  }

  async function processImage(image) {
    setCaptureError(null);
    setReading(true);
    setProgress(0);

    try {
      const { recognizeDocument } = await import("../lib/ocr.js");
      const { text, confidence } = await recognizeDocument(image, {
        onProgress: (message) => {
          if (Number.isFinite(message.progress)) setProgress(message.progress);
        },
      });

      if (!text.trim() || confidence < 0.5) {
        setCaptureError("photoBlurry");
        speak(t("photoBlurry"), language);
        return;
      }

      showAnalysis(text, confidence, "photo", URL.createObjectURL(image));
    } catch (error) {
      console.error("Document OCR failed", error);
      setCaptureError(error.code === "offline" ? "ocrOfflineError" : "ocrError");
    } finally {
      setReading(false);
    }
  }

  async function processSample(file) {
    setCaptureError(null);
    setReading(true);
    setProgress(1);

    try {
      const response = await fetch(`${import.meta.env.BASE_URL}samples/${file}`);
      if (!response.ok) throw new Error(`Sample letter request failed: ${response.status}`);
      const text = await response.text();
      showAnalysis(text, 1, "sample");
    } catch (error) {
      console.error("Sample letter could not be loaded", error);
      setCaptureError("ocrError");
    } finally {
      setReading(false);
    }
  }

  useEffect(() => {
    if (initialCaptureStarted.current) return;
    if (initialImage) {
      initialCaptureStarted.current = true;
      void processImage(initialImage);
    } else if (initialSampleFile) {
      initialCaptureStarted.current = true;
      void processSample(initialSampleFile);
    }
  }, [initialImage, initialSampleFile]);

  return (
    <>
      <PageHeading
        eyebrow={t("captureEyebrow")}
        title={t("captureTitle")}
        description={t("captureDescription")}
        onSpeak={() => speak(`${t("captureTitle")} ${t("captureDescription")}`)}
        t={t}
      />
      <DocumentCapture
        reading={reading || demoStage === "demoScanStage"}
        progress={demoStage === "demoScanStage" ? 0.72 : progress}
        onCapture={processImage}
        onSelectSample={processSample}
        demoMode={demoStage === "demoScanStage" || Boolean(initialSampleFile)}
        cameraEnabled={!initialImage && !initialSampleFile}
        t={t}
      />
      {captureError && <p className="capture-error" role="alert">{t(captureError)}</p>}
      <div className="search-box">
        <span aria-hidden="true">⌕</span>
        <input
          id={searchInputId}
          name="documentSearch"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t("searchPlaceholder")}
          aria-label={t("searchLabel")}
          autoComplete="off"
        />
        {speechRecognitionSupported && (
          <button
            className={recognition.listening ? "mic-button is-listening" : "mic-button"}
            onClick={() => recognition.listening ? recognition.stop() : recognition.start()}
            aria-label={recognition.listening ? t("microphoneListening") : t("speakSearch")}
            aria-pressed={recognition.listening}
          >
            {recognition.listening ? "◉" : "🎙️"}
          </button>
        )}
      </div>
      {voiceError && <p className="speech-feedback" role="status">{t(voiceError)}</p>}
      <p className="list-label">{t("commonDocuments")}</p>
      <div className="document-list">
        {filtered.map((doc) => (
          <button key={doc.id} className="document-card" onClick={() => go("Result", doc)}>
            <span className="document-icon" aria-hidden="true"><Icon name={doc.icon} size={24} /></span>
            <span className="document-copy"><strong>{doc.title}</strong><small>{doc.description}</small></span>
            <span className="document-tag">{doc.tag}</span>
            <span className="card-arrow" aria-hidden="true">→</span>
          </button>
        ))}
      </div>
      {filtered.length === 0 && <p className="empty-cases-note" role="status">{t("screenEmpty")}</p>}
      <p className="helper-note">{t("missingDocument")}</p>
    </>
  );
}

function getSpokenSentence(text, characterIndex) {
  const sentences = [...text.matchAll(/[^.!?।]+[.!?।]*/gu)];
  const sentence = sentences.find((match) => {
    const start = match.index ?? 0;
    return characterIndex >= start && characterIndex < start + match[0].length;
  }) ?? sentences[0];
  return sentence?.[0]?.trim() ?? text;
}

function getAmountParts(amount) {
  const digitStarts = [0x0966, 0x0a66, 0x09e6, 0x0ae6, 0x0be6];
  const asciiAmount = amount.replace(/[०-९੦-੯০-৯૦-૯௦-௯]/gu, (digit) => {
    const codePoint = digit.codePointAt(0);
    const start = digitStarts.find((digitStart) => codePoint >= digitStart && codePoint <= digitStart + 9);
    return start === undefined ? digit : String(codePoint - start);
  });
  const match = asciiAmount.match(/\d[\d,]*(?:\.\d+)?/u);
  if (!match) return null;
  const value = Number(match[0].replaceAll(",", ""));
  if (!Number.isFinite(value)) return null;
  const index = match.index ?? 0;
  return {
    value,
    fractionDigits: match[0].split(".")[1]?.length ?? 0,
    prefix: amount.slice(0, index),
    suffix: amount.slice(index + match[0].length),
  };
}

function CountUp({ value, language, fractionDigits = 0 }) {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setDisplayValue(value);
      return undefined;
    }

    let startTime;
    let frameId;
    const duration = 620;
    const animate = (now) => {
      startTime ??= now;
      const progress = Math.min((now - startTime) / duration, 1);
      setDisplayValue(value * (1 - (1 - progress) ** 3));
      if (progress < 1) frameId = window.requestAnimationFrame(animate);
    };
    frameId = window.requestAnimationFrame(animate);
    return () => window.cancelAnimationFrame(frameId);
  }, [value]);

  return new Intl.NumberFormat(`${language}-IN`, {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(displayValue);
}

function AnalysisResult({ analysis, catalogDocument, go, language, userRole, speak, speakTwice, t, showToast }) {
  const { addCase } = usePanchayatCases();
  const [caseSaved, setCaseSaved] = useState(false);
  const [slowSpeech, setSlowSpeech] = useState(false);
  const [showAllReasons, setShowAllReasons] = useState(false);
  const [reasonsOpen, setReasonsOpen] = useState(false);
  const [activeSentence, setActiveSentence] = useState("");
  const { fraud, summary } = analysis;
  const reasonKeys = orderFraudReasons(fraud.reasons);
  const reasons = reasonKeys.map((key) => explainOfficialTerms(t(key), language));
  const spokenReasons = reasons.slice(0, 3);
  const canSaveAsCase = userRole === "sarpanch" || analysis.saveAsCase === true;
  const localizedAmounts = summary.amounts.map((amount) =>
    formatAmount(amount, language, t("currencyRupees")));
  const localizedDates = summary.dates.map((date) =>
    formatDate(date, language, t("monthNames")));
  const valuesToSpeak = [...localizedAmounts, ...localizedDates];
  const signalKey = `fraudLevel${fraud.level[0].toUpperCase()}${fraud.level.slice(1)}`;
  const summaryHeading = analysis.displayTitle ?? t(summary.whatKey);
  const explainedSummaryHeading = explainOfficialTerms(summaryHeading, language);
  const screenReaderSummary = joinSentences([
    `${t("screenReaderSummary")}: ${t(signalKey)}`,
    summaryHeading,
    `${t("summaryAction")}: ${explainOfficialTerms(t(summary.actionKey), language)}`,
    localizedAmounts.length ? `${t("amountsHeading")}: ${localizedAmounts.join(", ")}` : "",
    `${t("summaryDeadline")}: ${localizedDates.length ? localizedDates.join(", ") : t("noDateFound")}`,
  ], t("sentenceSeparator"));
  const daysUntilDeadline = getDaysUntilDate(summary.deadline);
  const localizedDayCount = new Intl.NumberFormat(language === "pa" ? "pa-IN" : `${language}-IN`)
    .format(Math.abs(daysUntilDeadline ?? 0));
  const urgency = daysUntilDeadline === null
    ? null
    : daysUntilDeadline < 0 ? "danger" : daysUntilDeadline <= 3 ? "warning" : "success";
  const countdownLabel = daysUntilDeadline === null
    ? ""
    : daysUntilDeadline === 0
      ? t("countdownDueToday")
      : daysUntilDeadline === 1
        ? t("countdownDayLeft")
        : daysUntilDeadline > 1
          ? t("countdownDaysLeft").replace("{count}", localizedDayCount)
          : daysUntilDeadline === -1
            ? t("countdownDayOverdue")
            : t("countdownDaysOverdue").replace("{count}", localizedDayCount);

  function isSpeaking(text) {
    const visibleSentence = activeSentence.replace(/[.!?।]+$/u, "");
    return Boolean(visibleSentence && text.includes(visibleSentence));
  }

  function saveAsCase() {
    if (caseSaved) return;
    addCase({
      title: t(summary.whatKey),
      titleKey: summary.whatKey,
      documentType: summary.letterType ?? "unknown",
      summary: { ...summary },
      deadline: summary.deadline,
      procedureSteps: getProcedureStepsForAllLanguages(summary.letterType),
    });
    setCaseSaved(true);
    showToast("caseSaved");
    go("PanchayatMode");
  }

  function speakValues(index = 0, rate = slowSpeech ? 0.68 : 0.85) {
    if (index >= valuesToSpeak.length) return;
    speakTwice(valuesToSpeak[index], language, {
      rate,
      onBoundary: (event) => {
        setActiveSentence(getSpokenSentence(valuesToSpeak[index], event.charIndex ?? 0));
      },
      onEnd: () => {
        setActiveSentence("");
        speakValues(index + 1, rate);
      },
      onUnavailable: () => setActiveSentence(""),
    });
  }

  function readAnalysis(rate = slowSpeech ? 0.68 : 0.85, expandReasons = false) {
    if (expandReasons && reasons.length) setReasonsOpen(true);
    const verdictAndReasons = fraud.level === "green"
      ? [t(signalKey), t("fraudGreen")]
      : [
        t(signalKey),
        t("fraudCaution"),
        ...spokenReasons,
        t("seeFullListOnScreen"),
      ];
    const spokenSummaryAction = explainOfficialTerms(t(summary.actionKey), language);
    const analysisText = joinSentences([
      ...verdictAndReasons,
      explainedSummaryHeading,
      spokenSummaryAction,
    ], t("sentenceSeparator"));
    setActiveSentence("");
    speak(analysisText, language, {
      rate,
      onBoundary: (event) => {
        setActiveSentence(getSpokenSentence(analysisText, event.charIndex ?? 0));
      },
      onEnd: () => {
        setActiveSentence("");
        speakValues(0, rate);
      },
      onUnavailable: () => setActiveSentence(""),
    });
  }

  useEffect(() => {
    setShowAllReasons(false);
    setReasonsOpen(false);
    setActiveSentence("");
  }, [analysis.id]);

  useEffect(() => {
    readAnalysis();
  }, [analysis.id, language]);

  useEffect(() => {
    if (fraud.level === "green" || typeof navigator.vibrate !== "function") return;
    navigator.vibrate(fraud.level === "red" ? [100, 50, 100] : 100);
  }, [analysis.id, fraud.level]);

  async function copySummary() {
    const text = [
      explainedSummaryHeading,
      explainOfficialTerms(t(summary.actionKey), language),
      ...localizedAmounts,
      ...localizedDates,
    ].filter(Boolean).join("\n");
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard is unavailable");
      await navigator.clipboard.writeText(text);
      showToast("toastCopied");
    } catch (error) {
      console.error("Summary could not be copied", error);
      showToast("toastCopyError", "error");
    }
  }

  return (
    <>
      {analysis.imageUrl && (
        <figure className="result-photo-card">
          <img src={analysis.imageUrl} alt={t("scannedPhotoAlt")} />
          <figcaption>{t("scannedPhotoCaption")}</figcaption>
        </figure>
      )}
      <section className={`fraud-signal-card signal-${fraud.level}`} aria-live="polite">
        <span className="fraud-signal-icon" aria-hidden="true">
          <Icon name={fraud.level === "red" || fraud.level === "yellow" ? "shield" : "check"} size={42} />
        </span>
        <div>
          <p className="eyebrow">{t("fraudSection")}</p>
          <h1 className={isSpeaking(t(signalKey)) ? "is-speaking" : ""}>{t(signalKey)}</h1>
          <p className={`fraud-verdict${isSpeaking(t(fraud.level === "green" ? "fraudGreen" : "fraudCaution")) ? " is-speaking" : ""}`}>
            {t(fraud.level === "green" ? "fraudGreen" : "fraudCaution")}
          </p>
          {reasons.length > 0 && (
            <details
              className="fraud-reasons-disclosure"
              open={reasonsOpen}
              onToggle={(event) => setReasonsOpen(event.currentTarget.open)}
            >
              <summary>{t("resultWhy")}</summary>
              <ul className="fraud-reasons">
                {(showAllReasons ? reasons : reasons.slice(0, 3)).map((reason) => (
                  <li key={reason}>
                    <button
                      type="button"
                      className={`fraud-reason-button${isSpeaking(reason) ? " is-speaking" : ""}`}
                      onClick={() => speak(reason, language)}
                    >
                      {reason}
                    </button>
                  </li>
                ))}
              </ul>
              {reasons.length > 3 && (
                <button
                  type="button"
                  className="show-reasons-button"
                  onClick={() => setShowAllReasons((current) => !current)}
                >
                  {t(showAllReasons ? "resultShowFewer" : "resultShowAll")}
                </button>
              )}
            </details>
          )}
        </div>
      </section>

      <PageHeading
        eyebrow={t("resultEyebrow")}
        title={t("summaryLetterType")}
        description={explainedSummaryHeading}
        t={t}
      />
      <section className="analysis-summary">
        <p className="visually-hidden" role="status" aria-live="polite" aria-atomic="true">
          {screenReaderSummary}
        </p>
        <div className="analysis-action-summary">
          <h2>{t("summaryAction")}</h2>
          <p className={isSpeaking(explainOfficialTerms(t(summary.actionKey), language)) ? "is-speaking" : ""}>
            {explainOfficialTerms(t(summary.actionKey), language)}
          </p>
        </div>
        <div className="summary-metrics">
          <div className="analysis-highlights summary-metric-card">
            <h2>{t("amountsHeading")}</h2>
            <div className="analysis-highlight-grid">
              {localizedAmounts.length
                ? localizedAmounts.map((amount) => {
                  const parts = getAmountParts(amount);
                  return (
                    <strong className={isSpeaking(amount) ? "is-speaking" : ""} key={amount}>
                      {parts
                        ? <>
                          {parts.prefix}
                          <CountUp value={parts.value} language={language} fractionDigits={parts.fractionDigits} />
                          {parts.suffix}
                        </>
                        : amount}
                    </strong>
                  );
                })
                : <strong>—</strong>}
            </div>
          </div>
          <div className="analysis-highlights summary-metric-card">
            <h2>{t("summaryDeadline")}</h2>
            <div className="analysis-highlight-grid">
              {(localizedDates.length ? localizedDates : [t("noDateFound")]).map((date) => (
                <strong className={isSpeaking(date) ? "is-speaking" : ""} key={date}>{date}</strong>
              ))}
            </div>
          </div>
          <div className={`analysis-highlights summary-metric-card summary-days-card${urgency ? ` urgency-${urgency}` : ""}`}>
            <h2>{t("daysLeftStat")}</h2>
            <strong className="summary-days-value">
              {daysUntilDeadline === null
                ? "—"
                : <CountUp value={Math.abs(daysUntilDeadline)} language={language} />}
            </strong>
            {countdownLabel
              ? <Badge variant={urgency} className="deadline-countdown">{countdownLabel}</Badge>
              : <span className="summary-days-empty">{t("noDateFound")}</span>}
          </div>
        </div>
        <div className="analysis-listen-controls">
          <Button type="button" variant="secondary" icon="volume" onClick={() => readAnalysis(undefined, true)}>
            {t("listen")}
          </Button>
          <Button
            type="button"
            variant="secondary"
            aria-pressed={slowSpeech}
            onClick={() => {
              const nextValue = !slowSpeech;
              setSlowSpeech(nextValue);
              showToast(nextValue ? "slowSpeedOn" : "slowSpeedOff");
            }}
          >
            {t("slowSpeech")}
          </Button>
        </div>
        {!summary.recognized && (
          <div className="unknown-letter-help">
            <p>{t("unknownLetterHelp")}</p>
          </div>
        )}
      </section>

      <FollowUpQuestions analysis={analysis} language={language} speak={speak} t={t} />

      {catalogDocument && (
        <section className="explanation-card catalog-explanation">
          <div className="explanation-title">
            <span className="big-emoji" aria-hidden="true">{catalogDocument.icon}</span>
            <div><h2>{t("resultWhat")}</h2></div>
          </div>
          <p>{joinSentences([
            explainOfficialTerms(catalogDocument.description, language),
            t("resultDescription"),
          ], t("sentenceSeparator"))}</p>
          <h3>{t("resultStepsTitle")}</h3>
          <ul className="check-list">
            {t("resultStepNumbers").map((number, index) => (
              <li key={number}><span>{number}</span><span>{explainOfficialTerms(t(`resultStep${["One", "Two", "Three"][index]}`), language)}</span></li>
            ))}
          </ul>
        </section>
      )}

      <details className="extracted-text">
        <summary>{t("whatLetterSays")}</summary>
        <p>{explainOfficialTerms(analysis.text, language)}</p>
      </details>

      {!hasAiApiKey && <p className="ai-note">{t("aiKeyNotSet")}</p>}

      <div
        className={`result-action-bar${canSaveAsCase ? " has-case-save" : ""}`}
        role="group"
        aria-label={t("resultActions")}
      >
        <button type="button" onClick={() => go("Form")}>
          <Icon name="reply" size={19} /><span>{t("actionReplyForm")}</span>
        </button>
        <button type="button" onClick={() => go("Reminder")}>
          <Icon name="calendar" size={19} /><span>{t("actionRemind")}</span>
        </button>
        {canSaveAsCase && (
          <button type="button" onClick={saveAsCase} disabled={caseSaved}>
            <Icon name="village" size={19} /><span>{caseSaved ? t("caseSaved") : t("saveAsCase")}</span>
          </button>
        )}
        <a
          href={`https://wa.me/?text=${encodeURIComponent([
            explainedSummaryHeading,
            explainOfficialTerms(t(summary.actionKey), language),
            ...localizedAmounts,
            ...localizedDates,
          ].filter(Boolean).join("\n"))}`}
          target="_blank"
          rel="noreferrer"
        >
          <Icon name="share" size={19} /><span>{t("actionShare")}</span>
        </a>
      </div>
      <button className="text-button result-copy-button" onClick={copySummary}>
        <Icon name="copy" size={18} />{t("copySummary")}
      </button>
    </>
  );
}

function FollowUpQuestions({ analysis, language, speak, t }) {
  const questionInputId = useId();
  const [question, setQuestion] = useState("");
  const [selectedSuggestion, setSelectedSuggestion] = useState(null);
  const [voiceError, setVoiceError] = useState("");
  const recognition = useSpeechRecognition(speechLocales[language]);
  const speechRecognitionSupported = supportsSpeechRecognition();
  const handledTranscript = useRef("");
  const currentQuestion = selectedSuggestion !== null
    ? t("followUpQuestions")[selectedSuggestion]
    : question;
  const answer = currentQuestion
    ? answerFollowUp(currentQuestion, { summary: analysis.summary, language }, t)
    : "";

  function submitQuestion(value, suggestionIndex = null) {
    const trimmedQuestion = value.trim();
    if (!trimmedQuestion) return;
    setQuestion(trimmedQuestion);
    setSelectedSuggestion(suggestionIndex);
    setVoiceError("");
    const reply = answerFollowUp(trimmedQuestion, {
      summary: analysis.summary,
      language,
    }, t);
    speak(reply, language);
  }

  function startListening() {
    handledTranscript.current = "";
    setVoiceError("");
    recognition.start();
  }

  useEffect(() => {
    if (!recognition.transcript || recognition.transcript === handledTranscript.current) return;
    handledTranscript.current = recognition.transcript;
    setQuestion(recognition.transcript);
    submitQuestion(recognition.transcript);
  }, [recognition.transcript]);

  useEffect(() => {
    if (!recognition.error) return;
    setVoiceError(
      recognition.error === "unsupported"
        ? "followUpVoiceUnsupported"
        : "couldNotHearClearly",
    );
  }, [recognition.error]);

  function submitTypedQuestion(event) {
    event.preventDefault();
    submitQuestion(currentQuestion);
  }

  return (
    <section className="follow-up-card">
      <h2>{t("followUpTitle")}</h2>
      <p>{t("followUpPrompt")}</p>
      <div className="follow-up-questions">
        {t("followUpQuestions").map((suggestion, index) => (
          <button key={suggestion} className="follow-up-question" onClick={() => submitQuestion(suggestion, index)}>
            {suggestion}
          </button>
        ))}
      </div>
      <form className="follow-up-input" onSubmit={submitTypedQuestion}>
        <input
          id={questionInputId}
          name="followUpQuestion"
          value={currentQuestion}
          onChange={(event) => {
            setQuestion(event.target.value);
            setSelectedSuggestion(null);
          }}
          placeholder={t("followUpPlaceholder")}
          aria-label={t("followUpPlaceholder")}
          autoComplete="off"
        />
        <button className="button button-primary" type="submit">{t("followUpAsk")}</button>
        {speechRecognitionSupported && (
          <button
            className="button button-secondary"
            type="button"
            onClick={() => recognition.listening ? recognition.stop() : startListening()}
            aria-pressed={recognition.listening}
          >
            {recognition.listening ? t("microphoneListening") : t("followUpAskVoice")}
          </button>
        )}
      </form>
      {!speechRecognitionSupported && <p className="speech-feedback">{t("followUpVoiceUnsupported")}</p>}
      {voiceError && <p className="speech-feedback" role="status">{t(voiceError)}</p>}
      {answer && <div className="follow-up-answer" role="status"><strong>{t("followUpAnswerLabel")}</strong><p>{answer}</p></div>}
    </section>
  );
}

function Result({ go, documentId, analysis, language, userRole, speak, speakTwice, t, showToast }) {
  const doc = t("documents").find((item) => item.id === documentId) ?? t("documents")[0];
  const documentText = `${doc.title}\n${doc.description}`;
  const displayedAnalysis = analysis ?? {
    id: `catalog-${doc.id}`,
    text: documentText,
    displayTitle: doc.title,
    fraud: fraudCheck(documentText),
    summary: {
      ...summarize(documentText),
      recognized: true,
    },
  };
  return (
    <AnalysisResult
      analysis={displayedAnalysis}
      catalogDocument={analysis ? null : doc}
      go={go}
      language={language}
      userRole={userRole}
      speak={speak}
      speakTwice={speakTwice}
      t={t}
      showToast={showToast}
    />
  );
}

function Form({ speak, language, t, showVoiceUnavailable, showToast, onStepComplete }) {
  const answerInputId = useId();
  const confirmationInputId = useId();
  const [phase, setPhase] = useState("start");
  const [step, setStep] = useState(0);
  const [values, setValues] = useState({ name: "", village: "", amount: "" });
  const [draft, setDraft] = useState("");
  const [voiceError, setVoiceError] = useState("");
  const [formError, setFormError] = useState("");
  const [pdfLoading, setPdfLoading] = useState(false);
  const recognition = useSpeechRecognition(speechLocales[language]);
  const speechRecognitionSupported = supportsSpeechRecognition();
  const handledTranscript = useRef("");
  const prompts = t("formPrompts");
  const valueKeys = ["name", "village", "amount"];
  const fieldKey = valueKeys[step];

  function startAnswering() {
    setPhase("capture");
    setFormError("");
    speak(prompts[0], language);
  }

  function showConfirmation(value) {
    const trimmedValue = value.trim();
    if (!trimmedValue) {
      setFormError(t("formAnswerRequired"));
      return;
    }
    setDraft(trimmedValue);
    setFormError("");
    setPhase("confirm");
    confirmHeardValue(trimmedValue, {
      languageCode: speechLocales[language],
      messages: {
        heardValue: t("heardValue"),
        confirmQuestion: t("confirmQuestion"),
      },
      onUnavailable: showVoiceUnavailable,
    });
  }

  function confirmAnswer(isCorrect) {
    if (!isCorrect) {
      setDraft("");
      setPhase("capture");
      speak(prompts[step], language);
      return;
    }
    const nextValues = { ...values, [fieldKey]: draft };
    setValues(nextValues);
    setDraft("");
    if (step === valueKeys.length - 1) {
      setPhase("complete");
      onStepComplete(() => speak(t("formDone"), language));
      return;
    }
    const nextStep = step + 1;
    setStep(nextStep);
    setPhase("capture");
    onStepComplete(() => speak(prompts[nextStep], language));
  }

  useEffect(() => {
    if (!recognition.transcript || recognition.transcript === handledTranscript.current) return;
    handledTranscript.current = recognition.transcript;
    if (phase === "start") {
      const { intent } = matchIntent(recognition.transcript);
      if (intent === "yes") startAnswering();
      else if (intent === "no") setPhase("declined");
      else setVoiceError("couldNotHearClearly");
      return;
    }
    if (phase === "capture") {
      showConfirmation(recognition.transcript);
      return;
    }
    if (phase === "confirm") {
      const { intent } = matchIntent(recognition.transcript);
      if (intent === "yes") confirmAnswer(true);
      else if (intent === "no") confirmAnswer(false);
      else setVoiceError("couldNotHearClearly");
    }
  }, [recognition.transcript, phase]);

  useEffect(() => {
    if (!recognition.error) return;
    if (recognition.error === "unsupported") {
      setVoiceError("microphoneUnavailable");
      return;
    }
    setVoiceError(
      recognition.error === "not-allowed" || recognition.error === "service-not-allowed"
        ? "speechPermissionError"
        : "couldNotHearClearly",
    );
  }, [recognition.error]);

  function beginVoiceCapture() {
    handledTranscript.current = "";
    setVoiceError("");
    recognition.start();
  }

  async function downloadPdf() {
    setPdfLoading(true);
    setFormError("");
    try {
      const { createReplyFormPdf, loadReplyFormFonts } = await import("../lib/replyFormPdf.js");
      const fonts = await loadReplyFormFonts();
      const pdf = await createReplyFormPdf({
        values,
        language,
        fonts,
        labels: {
          title: t("pdfTitle"),
          name: t("pdfNameLabel"),
          village: t("pdfVillageLabel"),
          amount: t("pdfAmountLabel"),
          reviewNote: t("pdfReviewNote"),
        },
      });
      pdf.save("kaagaz-saathi-reply-form.pdf");
      showToast("toastDownloaded");
    } catch (error) {
      console.error("Reply form PDF generation failed", error);
      setFormError(t("formPdfError"));
    } finally {
      setPdfLoading(false);
    }
  }

  const whatsappText = [
    t("whatsappSummaryTitle"),
    `${t("pdfNameLabel")}: ${values.name}`,
    `${t("pdfVillageLabel")}: ${values.village}`,
    `${t("pdfAmountLabel")}: ${values.amount}`,
  ].join("\n");
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(whatsappText)}`;

  return (
    <>
      <PageHeading
        eyebrow={t("formEyebrow")}
        title={t("fillFormQuestion")}
        description={phase === "start" ? t("formStartHint") : t("formDescription")}
        onSpeak={() => speak(phase === "capture" ? prompts[step] : t("fillFormQuestion"), language)}
        t={t}
      />
      {phase === "start" && (
        <section className="success-card form-start-card">
          <p>{t("formStartHint")}</p>
          <MicButton
            state={recognition.listening ? "listening" : "idle"}
            label={recognition.listening ? t("microphoneListening") : t("formVoiceButton")}
            onClick={() => recognition.listening ? recognition.stop() : beginVoiceCapture()}
            disabled={!speechRecognitionSupported}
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
          {!speechRecognitionSupported && <p className="speech-feedback">{t("microphoneUnavailable")}</p>}
          <div className="form-actions">
            <button className="button button-secondary" onClick={() => setPhase("declined")}>{t("no")}</button>
            <button className="button button-primary" onClick={startAnswering}>{t("yes")}</button>
          </div>
          {voiceError && <p className="speech-feedback" role="status">{t(voiceError)}</p>}
        </section>
      )}
      {phase === "declined" && (
        <section className="success-card">
          <p>{t("formDeclined")}</p>
          <button className="button button-primary" onClick={() => setPhase("start")}>{t("restart")}</button>
        </section>
      )}
      {phase === "capture" && (
        <section className="form-card">
          <div className="step-count">{t("stepCount").replace("{step}", String(step + 1))}</div>
          <div className="progress-track"><span style={{ width: `${((step + 1) / valueKeys.length) * 100}%` }} /></div>
          <p>{t("formManualHint")}</p>
          <label htmlFor={answerInputId}>{prompts[step]}</label>
          <input
            id={answerInputId}
            name={`reply-${fieldKey}`}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={t("formPlaceholder")}
            autoComplete="off"
          />
          <MicButton
            state={recognition.listening ? "listening" : "idle"}
            label={recognition.listening ? t("microphoneListening") : t("formVoiceButton")}
            onClick={() => recognition.listening ? recognition.stop() : beginVoiceCapture()}
            disabled={!speechRecognitionSupported}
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
          {!speechRecognitionSupported && <p className="speech-feedback">{t("microphoneUnavailable")}</p>}
          <div className="form-actions">
            <button className="button button-primary" onClick={() => showConfirmation(draft)}>{t("next")}</button>
          </div>
          {voiceError && <p className="speech-feedback" role="status">{t(voiceError)}</p>}
          {formError && <p className="form-error" role="alert">{formError}</p>}
        </section>
      )}
      {phase === "confirm" && (
        <section className="success-card form-confirm-card">
          <p className="eyebrow">{prompts[step]}</p>
          <h2>{t("confirmQuestion")}</h2>
          <p>{t("heardValue")}</p>
          <input
            id={confirmationInputId}
            name={`reply-confirmation-${fieldKey}`}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onBlur={(event) => {
              if (!event.target.value.trim()) return;
              confirmHeardValue(event.target.value.trim(), {
                languageCode: speechLocales[language],
                messages: {
                  heardValue: t("heardValue"),
                  confirmQuestion: t("confirmQuestion"),
                },
                onUnavailable: showVoiceUnavailable,
              });
            }}
            aria-label={prompts[step]}
            autoComplete="off"
          />
          <div className="form-actions">
            <button className="button button-secondary" onClick={() => confirmAnswer(false)}>{t("confirmNo")}</button>
            <button className="button button-primary" onClick={() => confirmAnswer(true)}>{t("confirmYes")}</button>
          </div>
          <MicButton
            state={recognition.listening ? "listening" : "idle"}
            label={recognition.listening ? t("microphoneListening") : t("formVoiceButton")}
            onClick={() => recognition.listening ? recognition.stop() : beginVoiceCapture()}
            disabled={!speechRecognitionSupported}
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
          {!speechRecognitionSupported && <p className="speech-feedback">{t("microphoneUnavailable")}</p>}
          {voiceError && <p className="speech-feedback" role="status">{t(voiceError)}</p>}
        </section>
      )}
      {phase === "complete" && (
        <section className="success-card reply-pdf-preview">
          <span className="success-tick" aria-hidden="true"><Icon name="check" size={36} strokeWidth={3} /></span>
          <h2>{t("formDone")}</h2>
          <div className="pdf-preview-heading">
            <Icon name="reply" size={24} />
            <strong>{t("pdfPreviewTitle")}</strong>
          </div>
          <dl className="reply-values">
            {valueKeys.map((key, index) => (
              <div key={key}><dt>{t(`pdf${["Name", "Village", "Amount"][index]}Label`)}</dt><dd>{values[key]}</dd></div>
            ))}
          </dl>
          <div className="reply-export-actions">
            <button className="button button-primary" onClick={downloadPdf} disabled={pdfLoading}>
              {pdfLoading ? t("formPdfLoading") : t("formDownloadPdf")}
            </button>
            <a className="button button-secondary" href={whatsappUrl} target="_blank" rel="noreferrer">
              {t("formShareWhatsApp")}
            </a>
          </div>
          <p>{t("formPrivateNote")}</p>
          <button className="button button-secondary" onClick={() => {
            setValues({ name: "", village: "", amount: "" });
            setStep(0);
            setPhase("start");
          }}>{t("restart")}</button>
          {formError && <p className="form-error" role="alert">{formError}</p>}
        </section>
      )}
    </>
  );
}

function Reminder({ speak, language, t, showVoiceUnavailable, showToast, onStepComplete }) {
  const reminderInputId = useId();
  const reminderConfirmationInputId = useId();
  const [saved, setSaved] = useState(null);
  const [task, setTask] = useState("");
  const [date, setDate] = useState("");
  const [daysBefore, setDaysBefore] = useState(null);
  const [step, setStep] = useState("task");
  const [phase, setPhase] = useState("input");
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [permissionNote, setPermissionNote] = useState("");
  const recognition = useSpeechRecognition(speechLocales[language]);
  const handledTranscript = useRef("");

  useEffect(() => {
    if (!recognition.transcript || recognition.transcript === handledTranscript.current) return;
    handledTranscript.current = recognition.transcript;
    if (phase === "confirm") {
      const { intent } = matchIntent(recognition.transcript);
      if (intent === "yes") confirmStep(true);
      else if (intent === "no") confirmStep(false);
      else setError("couldNotHearClearly");
      return;
    }
    showConfirmation(recognition.transcript);
  }, [recognition.transcript, step, phase]);

  useEffect(() => {
    if (!recognition.error) return;
    setError(
      recognition.error === "unsupported"
        ? "microphoneUnavailable"
        : recognition.error === "not-allowed" || recognition.error === "service-not-allowed"
          ? "speechPermissionError"
          : "couldNotHearClearly",
    );
  }, [recognition.error]);

  function normalizeDate(value) {
    const digitStarts = [0x0966, 0x0a66, 0x09e6, 0x0ae6, 0x0be6];
    const normalizedText = value.normalize("NFC").replace(/[०-९੦-੯০-৯૦-૯௦-௯]/gu, (digit) => {
      const codePoint = digit.codePointAt(0);
      const start = digitStarts.find((candidate) => codePoint >= candidate && codePoint <= candidate + 9);
      return start === undefined ? digit : String(codePoint - start);
    }).trim();
    const isoDate = normalizedText.match(/^(\d{4})-(\d{2})-(\d{2})$/u);
    const numericDate = normalizedText.match(/(?:^|\D)(\d{1,2})[/-](\d{1,2})[/-](\d{4})(?!\d)/u);
    let normalized = normalizedText;
    if (numericDate) {
      const [, day, month, year] = numericDate;
      normalized = `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
    } else if (!isoDate) {
      const dayFirst = normalizedText.match(/(\d{1,2})\s+([\p{L}\p{M}]+)\s+(\d{4})/u);
      const monthFirst = normalizedText.match(/([\p{L}\p{M}]+)\s+(\d{1,2}),?\s+(\d{4})/u);
      const monthNames = [
        ...t("monthNames"),
        "January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December",
      ];
      const dateParts = dayFirst
        ? { day: dayFirst[1], monthName: dayFirst[2] }
        : monthFirst
          ? { day: monthFirst[2], monthName: monthFirst[1] }
          : null;
      if (dateParts) {
        const month = monthNames.findIndex((monthName) =>
          monthName.normalize("NFC").toLocaleLowerCase() === dateParts.monthName.toLocaleLowerCase());
        if (month >= 0) {
          normalized = `${dayFirst?.[3] ?? monthFirst[3]}-${String(month + 1).padStart(2, "0")}-${dateParts.day.padStart(2, "0")}`;
        } else {
          const parsed = new Date(normalizedText);
          if (Number.isNaN(parsed.getTime())) return null;
          normalized = `${parsed.getUTCFullYear()}-${String(parsed.getUTCMonth() + 1).padStart(2, "0")}-${String(parsed.getUTCDate()).padStart(2, "0")}`;
        }
      } else {
        const parsed = new Date(normalizedText);
        if (Number.isNaN(parsed.getTime())) return null;
        normalized = `${parsed.getUTCFullYear()}-${String(parsed.getUTCMonth() + 1).padStart(2, "0")}-${String(parsed.getUTCDate()).padStart(2, "0")}`;
      }
    }
    const match = normalized.match(/^(\d{4})-(\d{2})-(\d{2})$/u);
    if (!match) return null;
    const [, year, month, day] = match;
    const parsedDate = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
    return parsedDate.getUTCFullYear() === Number(year)
      && parsedDate.getUTCMonth() === Number(month) - 1
      && parsedDate.getUTCDate() === Number(day)
      ? normalized
      : null;
  }

  function showConfirmation(value) {
    const cleanValue = value.trim();
    if (!cleanValue) {
      setError(step === "days" ? "reminderInvalidLead" : "reminderRequired");
      return;
    }
    if (step === "date") {
      const normalized = normalizeDate(cleanValue);
      if (!normalized) {
        setError("reminderDateVoiceHint");
        return;
      }
      setDraft(normalized);
    } else if (step === "days") {
      const days = parseReminderLeadDays(cleanValue);
      if (!days) {
        setError("reminderInvalidLead");
        return;
      }
      setDraft(String(days));
    } else {
      setDraft(cleanValue);
    }
    setError("");
    setPhase("confirm");
  }

  async function saveReminder(nextTask = task, nextDate = date, nextDaysBefore = daysBefore) {
    if (!nextTask.trim() || !nextDate || !nextDaysBefore) {
      setError(!nextDaysBefore ? "reminderInvalidLead" : "reminderRequired");
      return;
    }
    const triggerAt = getReminderTriggerAt(nextDate, nextDaysBefore);
    if (triggerAt.getTime() <= Date.now()) {
      setError("reminderLeadPast");
      return;
    }
    setError("");
    const notificationSupported = "Notification" in window;
    let permission = "unsupported";
    if (notificationSupported) {
      try {
        permission = Notification.permission === "default"
          ? await Notification.requestPermission()
          : Notification.permission;
      } catch (requestError) {
        console.error("Notification permission request failed", requestError);
        permission = "denied";
      }
    }
    setPermissionNote(permission === "granted"
      ? ""
      : notificationSupported ? "reminderPermissionError" : "reminderNotificationUnavailable");
    const reminder = {
      task: nextTask.trim(),
      triggerAt,
      onDue: () => {
        const title = t("reminderNotificationTitle");
        const body = t("reminderNotificationBody").replace("{task}", nextTask.trim());
        if ("Notification" in window && Notification.permission === "granted") {
          try {
            new Notification(title, { body });
          } catch (notificationError) {
            console.error("Reminder notification could not be shown", notificationError);
          }
        }
        speak(`${title}. ${body}`, language, { onUnavailable: showVoiceUnavailable });
      },
    };
    scheduleReminder(reminder);
    setSaved({ task: nextTask.trim(), date: nextDate, daysBefore: nextDaysBefore, triggerAt });
    onStepComplete(undefined, "reminderSaved");
  }

  async function confirmStep(isCorrect) {
    if (!isCorrect) {
      setDraft("");
      setPhase("input");
      setError("");
      return;
    }
    if (step === "task") {
      setTask(draft);
      setStep("date");
      setDraft("");
      setPhase("input");
      onStepComplete(() => speak(t("reminderDateLabel"), language));
      return;
    }
    if (step === "date") {
      setDate(draft);
      setStep("days");
      setDraft("");
      setPhase("input");
      onStepComplete(() => speak(t("reminderDaysBefore"), language));
      return;
    }
    const parsedDays = parseReminderLeadDays(draft);
    setDaysBefore(parsedDays);
    await saveReminder(task, date, parsedDays);
  }

  function startVoiceCapture() {
    if (!supportsSpeechRecognition()) {
      setError("microphoneUnavailable");
      return;
    }
    handledTranscript.current = "";
    setError("");
    recognition.start();
  }

  function downloadCalendarFile() {
    if (!saved) return;
    const content = createIcsContent({
      task: saved.task,
      triggerAt: saved.triggerAt,
      dueDate: saved.date,
      daysBefore: saved.daysBefore,
      calendarTitle: t("reminderCalendarEvent"),
      description: t("reminderCalendarDescription").replace("{task}", saved.task),
    });
    const url = URL.createObjectURL(new Blob([content], { type: "text/calendar;charset=utf-8" }));
    const link = window.document.createElement("a");
    link.href = url;
    link.download = "kaagaz-saathi-reminder.ics";
    window.document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast("toastDownloaded");
  }

  return (
    <>
      <PageHeading
        eyebrow={t("reminderEyebrow")}
        title={t("reminderTitle")}
        description={t("reminderDescription")}
        onSpeak={() => speak(t("reminderDaysBefore"), language)}
        t={t}
      />
      {saved ? (
        <section className="success-card reminder-preview-card">
          <span aria-hidden="true">🔔</span>
          <h2>{t("reminderScheduled")}</h2>
          <p>{t("reminderScheduledText")}</p>
          <div className="pdf-preview-heading">
            <Icon name="calendar" size={24} />
            <strong>{t("reminderPreviewTitle")}</strong>
          </div>
          <dl className="reply-values">
            <div><dt>{t("reminderTaskLabel")}</dt><dd>{saved.task}</dd></div>
            <div><dt>{t("reminderDateLabel")}</dt><dd>{saved.date}</dd></div>
            <div><dt>{t("reminderDaysBefore")}</dt><dd>{saved.daysBefore}</dd></div>
          </dl>
          {permissionNote && <p className="form-error" role="status">{t(permissionNote)}</p>}
          <button className="button button-primary" onClick={downloadCalendarFile}>
            {t("reminderDownloadCalendar")}
          </button>
          <a
            className="button button-secondary"
            href={`https://wa.me/?text=${encodeURIComponent(`${t("reminderShareText")} ${saved.task} — ${saved.date}`)}`}
            target="_blank"
            rel="noreferrer"
          >
            {t("reminderShareWhatsApp")}
          </a>
          <button className="button button-secondary" onClick={() => {
            setSaved(null);
            setTask("");
            setDate("");
            setDaysBefore(null);
            setStep("task");
            setDraft("");
            setPhase("input");
            setPermissionNote("");
          }}>
            {t("reminderAddAnother")}
          </button>
        </section>
      ) : (
        <section className="form-card reminder-form">
          <div className="step-count">{t("reminderStepCount").replace("{step}", String(["task", "date", "days"].indexOf(step) + 1))}</div>
          <div className="progress-track"><span style={{ width: `${(["task", "date", "days"].indexOf(step) + 1) / 3 * 100}%` }} /></div>
          <label htmlFor={phase === "input" ? reminderInputId : reminderConfirmationInputId}>
            {t(step === "task" ? "reminderTaskLabel" : step === "date" ? "reminderDateLabel" : "reminderDaysBefore")}
          </label>
          {phase === "input" && (
            <>
              <input
                id={reminderInputId}
                name={`reminder-${step}`}
                type={step === "date" ? "date" : step === "days" ? "number" : "text"}
                min={step === "days" ? "1" : undefined}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder={step === "task" ? t("reminderTaskPlaceholder") : step === "date" ? t("reminderDateVoiceHint") : t("reminderDaysPlaceholder")}
                autoComplete="off"
              />
              {step === "days" && (
                <div className="reminder-day-options">
                  {reminderLeadOptions.map((days, index) => (
                    <button
                      key={days}
                      type="button"
                      className="reminder-day-option"
                      onClick={() => showConfirmation(String(days))}
                    >
                      {t("reminderDaysOptions")[index]}
                    </button>
                  ))}
                </div>
              )}
              <MicButton
                state={recognition.listening ? "listening" : "idle"}
                label={recognition.listening ? t("microphoneListening") : t("reminderVoiceButton")}
                onClick={() => recognition.listening ? recognition.stop() : startVoiceCapture()}
                disabled={!supportsSpeechRecognition()}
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
              <button className="button button-primary full-button" onClick={() => showConfirmation(draft)}>
                {t("next")}
              </button>
            </>
          )}
          {phase === "confirm" && (
            <div className="success-card reminder-confirm-card">
              <h2>{t("confirmQuestion")}</h2>
              <input
                id={reminderConfirmationInputId}
                name={`reminder-confirmation-${step}`}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                type={step === "date" ? "date" : "text"}
                autoComplete="off"
              />
              <MicButton
                state={recognition.listening ? "listening" : "idle"}
                label={recognition.listening ? t("microphoneListening") : t("reminderVoiceButton")}
                onClick={() => recognition.listening ? recognition.stop() : startVoiceCapture()}
                disabled={!supportsSpeechRecognition()}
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
              {!supportsSpeechRecognition() && <p className="speech-feedback">{t("microphoneUnavailable")}</p>}
              <div className="form-actions">
                <button className="button button-secondary" onClick={() => confirmStep(false)}>{t("confirmNo")}</button>
                <button className="button button-primary" onClick={() => confirmStep(true)}>{t("confirmYes")}</button>
              </div>
            </div>
          )}
          {step === "date" && phase === "input" && <p className="helper-note">{t("reminderVoiceHint")}</p>}
          {error && <p className="form-error" role="alert">{t(error)}</p>}
          <p className="reminder-calendar-note">{t("reminderIcsExplain")}</p>
        </section>
      )}
    </>
  );
}

function ApplicationDraft({
  language,
  speak,
  showVoiceUnavailable,
  t,
  onStepComplete,
  initialIssue = "",
  prefillToken = 0,
}) {
  const villagerNameInputId = useId();
  const issueInputId = useId();
  const [villagerName, setVillagerName] = useState("");
  const [issue, setIssue] = useState("");
  const [activeField, setActiveField] = useState(null);
  const [voiceError, setVoiceError] = useState("");
  const [formError, setFormError] = useState("");
  const [pdfLoading, setPdfLoading] = useState(false);
  const recognition = useSpeechRecognition(speechLocales[language]);
  const speechRecognitionSupported = supportsSpeechRecognition();
  const handledTranscript = useRef("");

  useEffect(() => {
    if (!prefillToken) return;
    setIssue(initialIssue);
    setFormError("");
  }, [initialIssue, prefillToken]);

  useEffect(() => {
    if (!recognition.transcript || recognition.transcript === handledTranscript.current) return;
    handledTranscript.current = recognition.transcript;
    if (activeField === "name") setVillagerName(recognition.transcript);
    if (activeField === "issue") setIssue(recognition.transcript);
    setActiveField(null);
  }, [recognition.transcript, activeField]);

  useEffect(() => {
    if (!recognition.error) return;
    setActiveField(null);
    setVoiceError(
      recognition.error === "unsupported"
        ? "microphoneUnavailable"
        : recognition.error === "not-allowed" || recognition.error === "service-not-allowed"
          ? "speechPermissionError"
          : "couldNotHearClearly",
    );
  }, [recognition.error]);

  function startVoiceCapture(field) {
    if (!speechRecognitionSupported) {
      setVoiceError("microphoneUnavailable");
      return;
    }
    handledTranscript.current = "";
    setVoiceError("");
    setActiveField(field);
    const prompt = t(field === "name" ? "applicationVillagerName" : "applicationIssue");
    speak(prompt, language, { onEnd: () => recognition.start() });
  }

  async function downloadApplication() {
    if (!villagerName.trim() || !issue.trim()) {
      setFormError(t("applicationRequired"));
      return;
    }
    setFormError("");
    setPdfLoading(true);
    try {
      const { createApplicationPdf, loadReplyFormFonts } = await import("../lib/replyFormPdf.js");
      const fonts = await loadReplyFormFonts();
      const pdf = await createApplicationPdf({
        values: { villagerName: villagerName.trim(), issue: issue.trim() },
        language,
        fonts,
        labels: {
          title: t("applicationPdfTitle"),
          name: t("applicationPdfName"),
          issue: t("applicationPdfIssue"),
          reviewNote: t("applicationPdfNote"),
        },
      });
      pdf.save("kaagaz-saathi-villager-application.pdf");
      onStepComplete(undefined, "toastDownloaded");
    } catch (error) {
      console.error("Panchayat application PDF generation failed", error);
      setFormError(t("applicationPdfError"));
    } finally {
      setPdfLoading(false);
    }
  }

  const explainedIssue = explainOfficialTerms(issue, language);

  return (
    <section className="application-draft-card">
      <h2>{t("applicationTitle")}</h2>
      <p>{t("applicationDescription")}</p>
      <label htmlFor={villagerNameInputId}>{t("applicationVillagerName")}</label>
      <div className="application-field-row">
        <input
          id={villagerNameInputId}
          name="villagerName"
          value={villagerName}
          onChange={(event) => setVillagerName(event.target.value)}
          autoComplete="off"
        />
        <button
          className="button button-secondary"
          onClick={() => startVoiceCapture("name")}
          disabled={!speechRecognitionSupported}
        >
          {activeField === "name" ? t("microphoneListening") : t("applicationSpeakName")}
        </button>
      </div>
      <label htmlFor={issueInputId}>{t("applicationIssue")}</label>
      <div className="application-field-row">
        <textarea
          id={issueInputId}
          name="applicationIssue"
          rows="4"
          value={issue}
          onChange={(event) => setIssue(event.target.value)}
          autoComplete="off"
        />
        <button
          className="button button-secondary"
          onClick={() => startVoiceCapture("issue")}
          disabled={!speechRecognitionSupported}
        >
          {activeField === "issue" ? t("microphoneListening") : t("applicationSpeakIssue")}
        </button>
      </div>
      {issue && explainedIssue !== issue && (
        <p className="glossary-explanation">{explainedIssue}</p>
      )}
      {!speechRecognitionSupported && <p className="speech-feedback">{t("microphoneUnavailable")}</p>}
      {voiceError && <p className="speech-feedback" role="status">{t(voiceError)}</p>}
      {formError && <p className="form-error" role="alert">{formError}</p>}
      <button className="button button-primary full-button" onClick={downloadApplication} disabled={pdfLoading}>
        {pdfLoading ? t("applicationPdfLoading") : t("applicationCreatePdf")}
      </button>
    </section>
  );
}

function PanchayatMode({ go, speak, language, t, action, showVoiceUnavailable, showToast, onStepComplete }) {
  const formIdPrefix = useId();
  const serviceIcons = ["grain", "leader", "home", "water"];
  const services = t("panchayatServices");
  const documents = t("documents");
  const { cases, addCase, removeCase, setCaseStatus, setProcedureStep } = usePanchayatCases();
  const [manualTitle, setManualTitle] = useState("");
  const [manualType, setManualType] = useState("");
  const [manualDeadline, setManualDeadline] = useState("");
  const [manualNotes, setManualNotes] = useState("");
  const [manualError, setManualError] = useState("");
  const [manualVoiceError, setManualVoiceError] = useState("");
  const [expandedCaseIds, setExpandedCaseIds] = useState(() => new Set());
  const [removeConfirmationId, setRemoveConfirmationId] = useState(null);
  const [applicationPrefill, setApplicationPrefill] = useState({ issue: "", token: 0 });
  const uploadInputRef = useRef(null);
  const handledManualTranscript = useRef("");
  const manualRecognition = useSpeechRecognition(speechLocales[language]);
  const speechRecognitionSupported = supportsSpeechRecognition();
  const sortedCases = sortCasesByDeadline(cases);
  const pendingCases = sortedCases.filter((caseItem) => caseItem.status === "pending");
  const doneCases = sortedCases.filter((caseItem) => caseItem.status === "done");
  const dueSoonCases = pendingCases.filter((caseItem) => {
    const daysLeft = getDaysUntilDate(caseItem.deadline);
    return daysLeft !== null && daysLeft >= 0 && daysLeft <= 3;
  });

  useEffect(() => {
    if (!manualRecognition.transcript || manualRecognition.transcript === handledManualTranscript.current) return;
    handledManualTranscript.current = manualRecognition.transcript;
    setManualTitle(manualRecognition.transcript);
    setManualVoiceError("");
  }, [manualRecognition.transcript]);

  useEffect(() => {
    if (!manualRecognition.error) return;
    setManualVoiceError(
      manualRecognition.error === "not-allowed" || manualRecognition.error === "service-not-allowed"
        ? "speechPermissionError"
        : "couldNotHearClearly",
    );
  }, [manualRecognition.error]);

  function readPendingWork() {
    if (!pendingCases.length) {
      speak(t("noPendingCases"), language, { onUnavailable: showVoiceUnavailable });
      return;
    }
    const spokenCases = pendingCases.map((caseItem) => {
      const deadline = caseItem.deadline
        ? `${t("caseDeadlineLabel")} ${formatDate(caseItem.deadline, language, t("monthNames"))}`
        : t("noDateFound");
      return t("pendingCaseSpeech")
        .replace("{title}", explainOfficialTerms(t(caseItem.titleKey ?? caseItem.title), language))
        .replace("{deadline}", deadline);
    });
    speak(spokenCases.join(". "), language, { onUnavailable: showVoiceUnavailable });
  }

  useEffect(() => {
    if (action === "pendingWork") readPendingWork();
  }, [action]);

  function submitManualCase(event) {
    event.preventDefault();
    setManualError("");
    if (!manualTitle.trim()) {
      setManualError("manualCaseTitleRequired");
      return;
    }
    if (!manualType) {
      setManualError("manualCaseTypeRequired");
      return;
    }
    if (!manualDeadline) {
      setManualError("manualCaseDeadlineRequired");
      return;
    }

    try {
      addCase(createManualCase({
        title: manualTitle,
        documentType: manualType,
        deadline: manualDeadline,
        notes: manualNotes,
      }));
      setManualTitle("");
      setManualType("");
      setManualDeadline("");
      setManualNotes("");
      onStepComplete(undefined, "caseSaved");
    } catch (error) {
      const validationKeys = {
        "title-required": "manualCaseTitleRequired",
        "document-type-required": "manualCaseTypeRequired",
        "deadline-required": "manualCaseDeadlineRequired",
        "deadline-invalid": "manualCaseDeadlineInvalid",
      };
      if (!validationKeys[error.code]) throw error;
      setManualError(validationKeys[error.code]);
    }
  }

  function loadDemoCases() {
    const demos = createDemoCases({
      titles: {
        land: t("demoLandCaseTitle"),
        mgnrega: t("demoMgnregaCaseTitle"),
        scheme: t("demoSchemeCaseTitle"),
      },
    });
    demos.forEach(addCase);
    showToast("demoCasesLoaded");
  }

  function startManualTitleVoice() {
    if (!speechRecognitionSupported) {
      setManualVoiceError("microphoneUnavailable");
      return;
    }
    handledManualTranscript.current = "";
    setManualVoiceError("");
    manualRecognition.start();
  }

  function startDraftForCase(caseItem) {
    const issue = explainOfficialTerms(t(caseItem.titleKey ?? caseItem.title), language);
    setApplicationPrefill((current) => ({ issue, token: current.token + 1 }));
    window.requestAnimationFrame(() => {
      window.document.getElementById("application-draft")?.scrollIntoView({ block: "start" });
    });
  }

  function caseTypeLabel(documentType) {
    const keys = {
      land: "letterTypeLand",
      mgnrega: "letterTypeMgnrega",
      scheme: "letterTypeScheme",
      certificate: "letterTypeCertificate",
      bank: "letterTypeBank",
      electricity: "letterTypeElectricity",
      insurance: "letterTypeInsurance",
      court: "letterTypeCourt",
      unknown: "letterTypeUnknown",
      other: "manualCaseOther",
    };
    return t(keys[documentType] ?? "manualCaseOther");
  }

  return (
    <>
      <PageHeading
        eyebrow={t("panchayatEyebrow")}
        title={t("panchayatTitle")}
        description={t("panchayatDescription")}
        onSpeak={() => speak(`${t("panchayatTitle")}. ${t("panchayatDescription")}`)}
        t={t}
      />

      <section className="panchayat-add-document-card">
        <h2>{t("panchayatAddDocument")}</h2>
        <div className="panchayat-add-document-actions">
          <button
            type="button"
            className="button button-primary"
            onClick={() => go("Capture", null, { saveAsCase: true })}
          >
            {t("scanWithCamera")}
          </button>
          <button
            type="button"
            className="button button-secondary"
            onClick={() => uploadInputRef.current?.click()}
          >
            {t("uploadPhoto")}
          </button>
          <input
            id={`${formIdPrefix}-case-upload`}
            name="caseDocument"
            ref={uploadInputRef}
            className="panchayat-upload-input"
            type="file"
            accept="image/*"
            aria-label={t("uploadPhoto")}
            onChange={(event) => {
              const image = event.currentTarget.files?.[0];
              if (image) go("Capture", null, { saveAsCase: true, initialImage: image });
              event.currentTarget.value = "";
            }}
          />
          <button
            type="button"
            className="button button-secondary"
            onClick={() => go("Capture", null, {
              saveAsCase: true,
              initialSampleFile: "land-record.txt",
            })}
          >
            {t("trySampleLandRecord")}
          </button>
        </div>
      </section>

      <section className="manual-case-card">
        <h2>{t("manualCaseHeading")}</h2>
        <form className="manual-case-form" onSubmit={submitManualCase}>
          <label htmlFor={`${formIdPrefix}-manual-case-title`}>{t("manualCaseTitleLabel")}</label>
          <div className="manual-case-title-row">
            <input
              id={`${formIdPrefix}-manual-case-title`}
              name="caseTitle"
              value={manualTitle}
              onChange={(event) => setManualTitle(event.target.value)}
              placeholder={t("manualCaseTitlePlaceholder")}
              autoComplete="off"
            />
            <button
              type="button"
              className="button button-secondary"
              onClick={startManualTitleVoice}
              disabled={!speechRecognitionSupported}
              aria-pressed={manualRecognition.listening}
            >
              {manualRecognition.listening ? t("microphoneListening") : t("manualCaseVoiceTitle")}
            </button>
          </div>
          <label htmlFor={`${formIdPrefix}-manual-case-type`}>{t("manualCaseTypeLabel")}</label>
          <select
            id={`${formIdPrefix}-manual-case-type`}
            name="caseType"
            value={manualType}
            onChange={(event) => setManualType(event.target.value)}
            autoComplete="off"
          >
            <option value="">{t("manualCaseTypePlaceholder")}</option>
            <option value="land">{t("letterTypeLand")}</option>
            <option value="mgnrega">{t("letterTypeMgnrega")}</option>
            <option value="scheme">{t("letterTypeScheme")}</option>
            <option value="certificate">{t("letterTypeCertificate")}</option>
            <option value="bank">{t("letterTypeBank")}</option>
            <option value="other">{t("manualCaseOther")}</option>
          </select>
          <label htmlFor={`${formIdPrefix}-manual-case-deadline`}>{t("manualCaseDeadlineLabel")}</label>
          <input
            id={`${formIdPrefix}-manual-case-deadline`}
            name="caseDeadline"
            type="date"
            value={manualDeadline}
            onChange={(event) => setManualDeadline(event.target.value)}
            autoComplete="off"
          />
          <label htmlFor={`${formIdPrefix}-manual-case-notes`}>{t("manualCaseNotesLabel")}</label>
          <textarea
            id={`${formIdPrefix}-manual-case-notes`}
            name="caseNotes"
            rows="3"
            value={manualNotes}
            onChange={(event) => setManualNotes(event.target.value)}
            placeholder={t("manualCaseNotesPlaceholder")}
            autoComplete="off"
          />
          {!speechRecognitionSupported && <p className="speech-feedback">{t("microphoneUnavailable")}</p>}
          {manualVoiceError && <p className="speech-feedback" role="status">{t(manualVoiceError)}</p>}
          {manualError && <p className="form-error" role="alert">{t(manualError)}</p>}
          <button type="submit" className="button button-primary">{t("manualCaseSave")}</button>
        </form>
      </section>

      <section className="panchayat-cases-section">
        <div className="section-heading">
          <div><p className="eyebrow">{t("casesTitle")}</p><h2>{t("pendingWork")}</h2></div>
          <button className="button button-secondary" onClick={readPendingWork}>{t("readPendingWork")}</button>
        </div>
        <div className="case-count-chips" aria-label={t("caseCounts")}>
          <div className="case-count-chip pending"><span>{t("caseStatusPending")}</span><strong>{pendingCases.length}</strong></div>
          <div className="case-count-chip due"><span>{t("caseDueSoon")}</span><strong>{dueSoonCases.length}</strong></div>
          <div className="case-count-chip done"><span>{t("caseStatusDone")}</span><strong>{doneCases.length}</strong></div>
        </div>
        {!sortedCases.length ? (
          <div className="empty-cases-state">
            <svg viewBox="0 0 180 130" role="img" aria-label={t("emptyCasesIllustration")}>
              <path d="M25 105h130M42 102V48l48-28 48 28v54" fill="none" stroke="currentColor" strokeWidth="5" strokeLinejoin="round" />
              <path d="M71 102V70h38v32M56 57h18m32 0h18" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
              <circle cx="90" cy="47" r="8" fill="currentColor" />
              <path d="M90 55v20m-12-10h24m-12 10-10 15m10-15 10 15" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
            </svg>
            <h3>{t("noCases")}</h3>
            <p>{t("emptyCasesHint")}</p>
            <button type="button" className="text-button demo-cases-link" onClick={loadDemoCases}>
              {t("loadDemoCases")}
            </button>
          </div>
        ) : (
          <div className="panchayat-case-list">
            {sortedCases.map((caseItem, caseIndex) => {
              const procedure = getProcedure(caseItem.documentType, language);
              const procedureSteps = caseItem.procedureSteps?.[language] ?? procedure.steps;
              const caseDaysLeft = getDaysUntilDate(caseItem.deadline);
              const completedCount = (caseItem.completedProcedureSteps ?? [])
                .filter((index) => index < procedureSteps.length).length;
              const procedureProgress = procedureSteps.length
                ? Math.round((completedCount / procedureSteps.length) * 100)
                : 0;
              const localizedCompletedCount = new Intl.NumberFormat(`${language}-IN`).format(completedCount);
              const localizedProcedureCount = new Intl.NumberFormat(`${language}-IN`).format(procedureSteps.length);
              const procedureProgressLabel = t("caseProcedureProgress")
                .replace("{done}", localizedCompletedCount)
                .replace("{total}", localizedProcedureCount);
              const urgencyClass = caseItem.status === "done"
                ? "done"
                : caseDaysLeft === null
                  ? "undated"
                  : caseDaysLeft < 0
                    ? "overdue"
                    : caseDaysLeft <= 3 ? "soon" : "later";
              const stepsOpen = expandedCaseIds.has(caseItem.id);
              return (
                <article
                  className={`panchayat-case-card case-urgency-${urgencyClass}${caseItem.status === "done" ? " case-celebrated" : ""}`}
                  key={caseItem.id}
                >
                  <div className="case-card-heading">
                    <div>
                      <p className="eyebrow">{caseTypeLabel(caseItem.documentType)}</p>
                      <h3>{explainOfficialTerms(t(caseItem.titleKey ?? caseItem.title), language)}</h3>
                    </div>
                    <div className="case-card-badges">
                      {caseItem.demo && <Badge variant="neutral">{t("demoBadge")}</Badge>}
                      {caseItem.status === "done" && (
                        <span className="case-done-burst" aria-hidden="true"><Icon name="check" size={18} /></span>
                      )}
                      <span className={`case-status-badge case-status-${caseItem.status}`}>
                        {t(caseItem.status === "pending" ? "caseStatusPending" : "caseStatusDone")}
                      </span>
                    </div>
                  </div>
                  <p className="case-summary-line">
                    <strong>{t("caseSummaryLabel")}:</strong>{" "}
                    {explainOfficialTerms(t(caseItem.summary.actionKey), language)}
                  </p>
                  {caseItem.notes && <p className="case-notes">{caseItem.notes}</p>}
                  <p className="case-deadline-line">
                    <strong>{t("caseDeadlineLabel")}:</strong>{" "}
                    {caseItem.deadline
                      ? formatDate(caseItem.deadline, language, t("monthNames"))
                      : t("noDateFound")}
                  </p>
                  {caseItem.status === "pending" && caseDaysLeft !== null && (
                    <Badge
                      variant={caseDaysLeft < 0 ? "danger" : caseDaysLeft <= 3 ? "warning" : "success"}
                      className="case-countdown"
                    >
                      {caseDaysLeft < 0
                        ? t("caseOverdue")
                        : caseDaysLeft === 0
                          ? t("countdownDueToday")
                          : t("countdownDaysLeft").replace(
                            "{count}",
                            new Intl.NumberFormat(`${language}-IN`).format(caseDaysLeft),
                          )}
                    </Badge>
                  )}
                  {procedureSteps.length > 0 && (
                    <div className="case-procedure-progress">
                      <span>
                        {procedureProgressLabel}
                      </span>
                      <div
                        role="progressbar"
                        aria-label={procedureProgressLabel}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={procedureProgress}
                      >
                        <span style={{ width: `${procedureProgress}%` }} />
                      </div>
                    </div>
                  )}
                  <div className="case-card-actions">
                    <button
                      type="button"
                      className="button button-secondary"
                      aria-expanded={stepsOpen}
                      onClick={() => setExpandedCaseIds((current) => {
                        const next = new Set(current);
                        if (next.has(caseItem.id)) next.delete(caseItem.id);
                        else next.add(caseItem.id);
                        return next;
                      })}
                    >
                      {t(stepsOpen ? "caseHideSteps" : "caseViewSteps")}
                    </button>
                    <button
                      type="button"
                      className="button button-secondary"
                      onClick={() => startDraftForCase(caseItem)}
                    >
                      {t("caseDraftApplication")}
                    </button>
                    <button
                      type="button"
                      className="button button-secondary case-status-action"
                      onClick={() => setCaseStatus(
                        caseItem.id,
                        caseItem.status === "pending" ? "done" : "pending",
                      )}
                    >
                      {t(caseItem.status === "pending" ? "caseMarkDone" : "caseMarkPending")}
                    </button>
                    <button
                      type="button"
                      className="button button-danger"
                      onClick={() => {
                        setRemoveConfirmationId(caseItem.id);
                      }}
                    >
                      {t("removeCase")}
                    </button>
                  </div>
                  {removeConfirmationId === caseItem.id && (
                    <div className="case-remove-confirm" role="group" aria-label={t("removeCaseConfirm")}>
                      <p>{t("removeCaseConfirm")}</p>
                      <div className="case-card-actions">
                        <button
                          type="button"
                          className="button button-danger"
                          onClick={() => {
                            removeCase(caseItem.id);
                            setRemoveConfirmationId(null);
                            showToast("caseRemoved");
                          }}
                        >
                          {t("removeCaseConfirmYes")}
                        </button>
                        <button
                          type="button"
                          className="button button-secondary"
                          onClick={() => setRemoveConfirmationId(null)}
                        >
                          {t("removeCaseCancel")}
                        </button>
                      </div>
                    </div>
                  )}
                  {stepsOpen && (
                    <div className="case-procedure-details" id={`${formIdPrefix}-case-steps-${caseIndex}`}>
                      <h4>{t("caseProcedureTitle")}</h4>
                      {procedureSteps.length ? (
                        <ol>
                          {procedureSteps.map((step, index) => (
                            <li key={`${caseItem.id}-${index}`}>
                              <label className="procedure-check-row">
                                <input
                                  id={`${formIdPrefix}-procedure-${caseIndex}-${index}`}
                                  name={`procedureStep-${caseIndex}-${index}`}
                                  type="checkbox"
                                  checked={(caseItem.completedProcedureSteps ?? []).includes(index)}
                                  onChange={(event) => {
                                    setProcedureStep(caseItem.id, index, event.target.checked);
                                    if (event.target.checked) onStepComplete();
                                  }}
                                />
                                <span>{t("procedureStepDone").replace("{step}", String(index + 1))}</span>
                              </label>
                              <p><strong>{t("procedureOffice")}:</strong> {explainOfficialTerms(step.office, language)}</p>
                              <p><strong>{t("procedureDocuments")}:</strong> {explainOfficialTerms(step.documents, language)}</p>
                              <p><strong>{t("procedureTimeline")}:</strong> {explainOfficialTerms(step.timeline, language)}</p>
                            </li>
                          ))}
                        </ol>
                      ) : (
                        <p>{t("procedureNotAvailable")}</p>
                      )}
                      <p className="procedure-guidance-note">{procedure.note}</p>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
      <ApplicationDraft
        language={language}
        speak={speak}
        showVoiceUnavailable={showVoiceUnavailable}
        t={t}
        onStepComplete={onStepComplete}
        initialIssue={applicationPrefill.issue}
        prefillToken={applicationPrefill.token}
      />
      <div className="service-list">
        {services.map(([title, detail], index) => (
          <button key={title} className="service-card" onClick={() => go("Result", documents[index % documents.length])}>
            <span className="service-icon" aria-hidden="true">
              <Icon name={serviceIcons[index] ?? "reply"} size={24} />
            </span>
            <span className="document-copy"><strong>{title}</strong><small>{detail}</small></span>
            <span className="card-arrow" aria-hidden="true">→</span>
          </button>
        ))}
      </div>
      <div className="notice-box">
        <span aria-hidden="true">🤝</span>
        <p><strong>{t("panchayatAskTitle")}</strong><br />{t("panchayatAskText")}</p>
      </div>
    </>
  );
}

export function WelcomeScreen({
  go,
  t,
  speak,
  language,
  onDemo,
  onRunAction,
  onHelp,
  recentActivity,
  onRoleSelect,
}) {
  return (
    <Welcome
      go={go}
      t={t}
      speak={speak}
      language={language}
      onDemo={onDemo}
      onRunAction={onRunAction}
      onHelp={onHelp}
      recentActivity={recentActivity}
      onRoleSelect={onRoleSelect}
    />
  );
}

export function CaptureScreen({
  go,
  speak,
  language,
  t,
  demoStage,
  saveAsCaseFlow,
  initialImage,
  initialSampleFile,
  onStepComplete,
}) {
  return (
    <Capture
      go={go}
      speak={speak}
      language={language}
      t={t}
      demoStage={demoStage}
      saveAsCaseFlow={saveAsCaseFlow}
      initialImage={initialImage}
      initialSampleFile={initialSampleFile}
      onStepComplete={onStepComplete}
    />
  );
}

export function ResultScreen({
  go,
  document: documentId,
  analysis,
  language,
  userRole,
  speak,
  speakTwice,
  t,
  showToast,
}) {
  return (
    <Result
      go={go}
      documentId={documentId}
      analysis={analysis}
      language={language}
      userRole={userRole}
      speak={speak}
      speakTwice={speakTwice}
      t={t}
      showToast={showToast}
    />
  );
}

export function FormScreen({ speak, language, t, showVoiceUnavailable, showToast, onStepComplete }) {
  return (
    <Form
      speak={speak}
      language={language}
      t={t}
      showVoiceUnavailable={showVoiceUnavailable}
      showToast={showToast}
      onStepComplete={onStepComplete}
    />
  );
}

export function ReminderScreen({ speak, language, t, showVoiceUnavailable, showToast, onStepComplete }) {
  return (
    <Reminder
      speak={speak}
      language={language}
      t={t}
      showVoiceUnavailable={showVoiceUnavailable}
      showToast={showToast}
      onStepComplete={onStepComplete}
    />
  );
}

export function PanchayatModeScreen({
  go,
  speak,
  language,
  t,
  panchayatAction,
  showVoiceUnavailable,
  showToast,
  onStepComplete,
}) {
  return (
    <PanchayatMode
      go={go}
      speak={speak}
      language={language}
      t={t}
      action={panchayatAction}
      showVoiceUnavailable={showVoiceUnavailable}
      showToast={showToast}
      onStepComplete={onStepComplete}
    />
  );
}
