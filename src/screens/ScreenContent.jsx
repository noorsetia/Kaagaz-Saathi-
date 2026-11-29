import { useEffect, useRef, useState } from "react";
import DocumentCapture from "../components/DocumentCapture.jsx";
import VoiceWelcome from "../components/VoiceWelcome.jsx";
import { supportsSpeechRecognition, useSpeechRecognition } from "../hooks/useSpeechRecognition.js";
import { speechLocales } from "../i18n/strings.js";
import { answerFollowUp } from "../lib/answers.js";
import { confirmHeardValue } from "../lib/confirm.js";
import { fraudCheck } from "../lib/fraudCheck.js";
import { matchIntent } from "../lib/intent.js";
import { recognizeDocument } from "../lib/ocr.js";
import { createReplyFormPdf, loadReplyFormFonts } from "../lib/replyFormPdf.js";
import {
  createIcsContent,
  getReminderTriggerAt,
  parseReminderLeadDays,
  reminderLeadOptions,
  scheduleReminder,
} from "../lib/reminders.js";
import { summarize } from "../lib/summarize.js";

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
          <span aria-hidden="true">🔊</span><span>{t("listen")}</span>
        </button>
      )}
    </div>
  );
}

function Welcome({ go, t, speak, showVoiceUnavailable }) {
  return (
    <>
      <VoiceWelcome go={go} speak={speak} showVoiceUnavailable={showVoiceUnavailable} />
      <section className="task-section">
        <div className="section-heading">
          <div><p className="eyebrow">{t("tasksEyebrow")}</p><h2>{t("taskPrompt")}</h2></div>
          <button className="text-button" onClick={() => speak(`${t("taskPrompt")} ${t("welcomeDescription")}`)}>
            🔊 {t("listen")}
          </button>
        </div>
        <div className="task-grid">
          <TaskCard icon="📄" title={t("capture")} detail={t("captureTaskDescription")} color="peach" onClick={() => go("Capture")} />
          <TaskCard icon="✍️" title={t("form")} detail={t("formTaskDescription")} color="mint" onClick={() => go("Form")} />
          <TaskCard icon="🔔" title={t("reminder")} detail={t("reminderTaskDescription")} color="lavender" onClick={() => go("Reminder")} />
          <TaskCard icon="🏡" title={t("panchayat")} detail={t("panchayatTaskDescription")} color="yellow" onClick={() => go("PanchayatMode")} />
        </div>
      </section>
      <div className="trust-note">
        <span aria-hidden="true">🔒</span>
        <p><strong>{t("trustTitle")}</strong><br />{t("trustText")}</p>
        <span className="trust-arrow" aria-hidden="true">→</span>
      </div>
    </>
  );
}

function TaskCard({ icon, title, detail, color, onClick }) {
  return (
    <button className="task-card" onClick={onClick}>
      <span className={`task-icon ${color}`} aria-hidden="true">{icon}</span>
      <span className="task-card-copy"><strong>{title}</strong><small>{detail}</small></span>
      <span className="card-arrow" aria-hidden="true">↗</span>
    </button>
  );
}

function Capture({ go, speak, language, t }) {
  const [query, setQuery] = useState("");
  const [voiceError, setVoiceError] = useState(null);
  const [captureError, setCaptureError] = useState(null);
  const [reading, setReading] = useState(false);
  const [progress, setProgress] = useState(0);
  const handledTranscript = useRef("");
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

  function showAnalysis(text, confidence, source) {
    go("Result", {
      kind: "analysis",
      id: `${source}-${Date.now()}`,
      text,
      confidence,
      fraud: fraudCheck(text),
      summary: summarize(text),
    });
  }

  async function processImage(image) {
    setCaptureError(null);
    setReading(true);
    setProgress(0);

    try {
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

      showAnalysis(text, confidence, "photo");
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
        reading={reading}
        progress={progress}
        onCapture={processImage}
        onSelectSample={processSample}
        t={t}
      />
      {captureError && <p className="capture-error" role="alert">{t(captureError)}</p>}
      <div className="search-box">
        <span aria-hidden="true">⌕</span>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t("searchPlaceholder")}
          aria-label={t("searchLabel")}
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
            <span className="document-icon" aria-hidden="true">{doc.icon}</span>
            <span className="document-copy"><strong>{doc.title}</strong><small>{doc.description}</small></span>
            <span className="document-tag">{doc.tag}</span>
            <span className="card-arrow" aria-hidden="true">→</span>
          </button>
        ))}
      </div>
      <p className="helper-note">{t("missingDocument")}</p>
    </>
  );
}

function AnalysisResult({ analysis, catalogDocument, go, language, speak, speakTwice, t }) {
  const { fraud, summary } = analysis;
  const reasons = fraud.reasons.map((key) => t(key));
  const valuesToSpeak = [...summary.amounts, ...summary.dates];
  const signalKey = `fraudLevel${fraud.level[0].toUpperCase()}${fraud.level.slice(1)}`;
  const summaryHeading = analysis.displayTitle ?? t(summary.whatKey);

  function speakValues(index = 0) {
    if (index >= valuesToSpeak.length) return;
    speakTwice(valuesToSpeak[index], language, {
      onEnd: () => speakValues(index + 1),
    });
  }

  function readAnalysis() {
    const safetyText = fraud.level === "green"
      ? t("fraudGreen")
      : `${t("fraudCaution")} ${reasons.join(". ")}`;
    speak(`${t(signalKey)}. ${safetyText} ${summaryHeading}. ${t(summary.actionKey)}`, language, {
      onEnd: () => speakValues(),
    });
  }

  useEffect(() => {
    readAnalysis();
  }, [analysis.id, language]);

  return (
    <>
      <section className={`fraud-signal-card signal-${fraud.level}`} aria-live="polite">
        <span className="fraud-signal-icon" aria-hidden="true">
          {fraud.level === "red" ? "⛔" : fraud.level === "yellow" ? "⚠️" : "✓"}
        </span>
        <div>
          <p className="eyebrow">{t("fraudSection")}</p>
          <h1>{t(signalKey)}</h1>
          {fraud.level !== "green" && <p className="fraud-caution">{t("fraudCaution")}</p>}
          <ul className="fraud-reasons">
            {(reasons.length ? reasons : [t("fraudGreen")]).map((reason) => <li key={reason}>{reason}</li>)}
          </ul>
        </div>
      </section>

      <PageHeading
        eyebrow={t("resultEyebrow")}
        title={t("summaryLetterType")}
        description={summaryHeading}
        t={t}
      />
      <section className="analysis-summary">
        <div>
          <h2>{t("summaryAction")}</h2>
          <p>{t(summary.actionKey)}</p>
        </div>
        {summary.amounts.length > 0 && (
          <div className="analysis-highlights">
            <h2>{t("amountsHeading")}</h2>
            <div className="analysis-highlight-grid">
              {summary.amounts.map((amount) => <strong key={amount}>{amount}</strong>)}
            </div>
          </div>
        )}
        <div className="analysis-highlights">
          <h2>{t("summaryDeadline")}</h2>
          <div className="analysis-highlight-grid">
            {(summary.dates.length ? summary.dates : [t("noDateFound")]).map((date) => (
              <strong key={date}>{date}</strong>
            ))}
          </div>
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
          <p>{catalogDocument.description}{t("sentenceSeparator")}{t("resultDescription")}</p>
          <h3>{t("resultStepsTitle")}</h3>
          <ul className="check-list">
            {t("resultStepNumbers").map((number, index) => (
              <li key={number}><span>{number}</span><span>{t(`resultStep${["One", "Two", "Three"][index]}`)}</span></li>
            ))}
          </ul>
        </section>
      )}

      <details className="extracted-text">
        <summary>{t("extractedText")}</summary>
        <p>{analysis.text}</p>
      </details>

      {!hasAiApiKey && <p className="ai-note">{t("aiKeyNotSet")}</p>}

      <div className="analysis-actions">
        <button className="icon-action-button" onClick={readAnalysis} aria-label={t("repeat")} title={t("repeat")}>
          <span aria-hidden="true">↻</span><small>{t("repeat")}</small>
        </button>
        <button className="icon-action-button" onClick={() => go("Form")} aria-label={t("next")} title={t("next")}>
          <span aria-hidden="true">→</span><small>{t("next")}</small>
        </button>
        <button className="icon-action-button" onClick={() => go("PanchayatMode")} aria-label={t("help")} title={t("help")}>
          <span aria-hidden="true">?</span><small>{t("help")}</small>
        </button>
      </div>
    </>
  );
}

function FollowUpQuestions({ analysis, language, speak, t }) {
  const [question, setQuestion] = useState("");
  const [voiceError, setVoiceError] = useState("");
  const recognition = useSpeechRecognition(speechLocales[language]);
  const speechRecognitionSupported = supportsSpeechRecognition();
  const handledTranscript = useRef("");
  const answer = question
    ? answerFollowUp(question, { summary: analysis.summary }, t)
    : "";

  function submitQuestion(value) {
    const trimmedQuestion = value.trim();
    if (!trimmedQuestion) return;
    setQuestion(trimmedQuestion);
    setVoiceError("");
    const reply = answerFollowUp(trimmedQuestion, {
      summary: analysis.summary,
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
    submitQuestion(question);
  }

  return (
    <section className="follow-up-card">
      <h2>{t("followUpTitle")}</h2>
      <p>{t("followUpPrompt")}</p>
      <div className="follow-up-questions">
        {t("followUpQuestions").map((suggestion) => (
          <button key={suggestion} className="follow-up-question" onClick={() => submitQuestion(suggestion)}>
            {suggestion}
          </button>
        ))}
      </div>
      <form className="follow-up-input" onSubmit={submitTypedQuestion}>
        <input
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder={t("followUpPlaceholder")}
          aria-label={t("followUpPlaceholder")}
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

function Result({ go, documentId, analysis, language, speak, speakTwice, t }) {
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
      speak={speak}
      speakTwice={speakTwice}
      t={t}
    />
  );
}

function Form({ speak, language, t, showVoiceUnavailable }) {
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
      speak(t("formDone"), language);
      return;
    }
    const nextStep = step + 1;
    setStep(nextStep);
    setPhase("capture");
    speak(prompts[nextStep], language);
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
          <div className="form-actions">
            <button className="button button-secondary" onClick={() => setPhase("declined")}>{t("no")}</button>
            <button className="button button-primary" onClick={startAnswering}>{t("yes")}</button>
            {speechRecognitionSupported && (
              <button className="button button-secondary" onClick={beginVoiceCapture}>
                {recognition.listening ? t("microphoneListening") : t("formVoiceButton")}
              </button>
            )}
          </div>
          {!speechRecognitionSupported && <p className="speech-feedback">{t("microphoneUnavailable")}</p>}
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
          <label htmlFor="form-answer">{prompts[step]}</label>
          <input
            id="form-answer"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={t("formPlaceholder")}
          />
          <div className="form-actions">
            <button className="button button-secondary" onClick={beginVoiceCapture}>
              {recognition.listening ? t("microphoneListening") : t("formVoiceButton")}
            </button>
            <button className="button button-primary" onClick={() => showConfirmation(draft)}>{t("next")}</button>
          </div>
          {voiceError && <p className="speech-feedback" role="status">{t(voiceError)}</p>}
          {formError && <p className="form-error" role="alert">{formError}</p>}
        </section>
      )}
      {phase === "confirm" && (
        <section className="success-card form-confirm-card">
          <h2>{t("confirmQuestion")}</h2>
          <p>{t("heardValue")}</p>
          <input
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
          />
          <div className="form-actions">
            <button className="button button-secondary" onClick={() => confirmAnswer(false)}>{t("confirmNo")}</button>
            <button className="button button-primary" onClick={() => confirmAnswer(true)}>{t("confirmYes")}</button>
            {speechRecognitionSupported && (
              <button className="button button-secondary" onClick={beginVoiceCapture}>
                {recognition.listening ? t("microphoneListening") : t("formVoiceButton")}
              </button>
            )}
          </div>
          {voiceError && <p className="speech-feedback" role="status">{t(voiceError)}</p>}
        </section>
      )}
      {phase === "complete" && (
        <section className="success-card">
          <span aria-hidden="true">✅</span>
          <h2>{t("formDone")}</h2>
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

function Reminder({ speak, language, t, showVoiceUnavailable }) {
  const [saved, setSaved] = useState(null);
  const [task, setTask] = useState("");
  const [date, setDate] = useState("");
  const [daysBefore, setDaysBefore] = useState(null);
  const [error, setError] = useState("");
  const [permissionNote, setPermissionNote] = useState("");
  const recognition = useSpeechRecognition(speechLocales[language]);
  const handledTranscript = useRef("");

  useEffect(() => {
    if (!recognition.transcript || recognition.transcript === handledTranscript.current) return;
    handledTranscript.current = recognition.transcript;
    const days = parseReminderLeadDays(recognition.transcript);
    if (days) {
      setDaysBefore(days);
      setError("");
    } else {
      setError("reminderInvalidLead");
    }
  }, [recognition.transcript, t]);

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

  async function saveReminder() {
    if (!task.trim() || !date || !daysBefore) {
      setError(!daysBefore ? "reminderInvalidLead" : "reminderRequired");
      return;
    }
    const triggerAt = getReminderTriggerAt(date, daysBefore);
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
      task: task.trim(),
      triggerAt,
      onDue: () => {
        const title = t("reminderNotificationTitle");
        const body = t("reminderNotificationBody").replace("{task}", task.trim());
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
    setSaved({ task: task.trim(), date, daysBefore, triggerAt });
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
        <section className="success-card">
          <span aria-hidden="true">🔔</span>
          <h2>{t("reminderScheduled")}</h2>
          <p>{t("reminderScheduledText")}</p>
          {permissionNote && <p className="form-error" role="status">{t(permissionNote)}</p>}
          <button className="button button-primary" onClick={downloadCalendarFile}>
            {t("reminderDownloadCalendar")}
          </button>
          <button className="button button-secondary" onClick={() => {
            setSaved(null);
            setTask("");
            setDate("");
            setDaysBefore(null);
            setPermissionNote("");
          }}>
            {t("reminderAddAnother")}
          </button>
        </section>
      ) : (
        <section className="form-card reminder-form">
          <label htmlFor="reminder-title">{t("reminderTaskLabel")}</label>
          <input
            id="reminder-title"
            value={task}
            onChange={(event) => setTask(event.target.value)}
            placeholder={t("reminderTaskPlaceholder")}
          />
          <label htmlFor="reminder-date">{t("reminderDateLabel")}</label>
          <input id="reminder-date" type="date" value={date} onChange={(event) => setDate(event.target.value)} />
          <fieldset className="reminder-days">
            <legend>{t("reminderDaysBefore")}</legend>
            <p>{t("reminderVoiceHint")}</p>
            <div className="reminder-day-options">
              {reminderLeadOptions.map((days, index) => (
                <button
                  key={days}
                  type="button"
                  className={daysBefore === days ? "reminder-day-option selected" : "reminder-day-option"}
                  aria-pressed={daysBefore === days}
                  onClick={() => { setDaysBefore(days); setError(""); }}
                >
                  {t("reminderDaysOptions")[index]}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="button button-secondary"
              onClick={() => {
                handledTranscript.current = "";
                setError("");
                recognition.start();
              }}
            >
              {recognition.listening ? t("microphoneListening") : t("followUpAskVoice")}
            </button>
            {recognition.error === "unsupported" && <p className="speech-feedback">{t("microphoneUnavailable")}</p>}
          </fieldset>
          <p className="reminder-calendar-note">{t("reminderIcsExplain")}</p>
          {error && <p className="form-error" role="alert">{t(error)}</p>}
          <button className="button button-primary full-button" onClick={saveReminder}>
            🔔 {t("reminderSave")}
          </button>
        </section>
      )}
    </>
  );
}

function PanchayatMode({ go, speak, t }) {
  const services = t("panchayatServices");
  const documents = t("documents");

  return (
    <>
      <PageHeading
        eyebrow={t("panchayatEyebrow")}
        title={t("panchayatTitle")}
        description={t("panchayatDescription")}
        onSpeak={() => speak(`${t("panchayatTitle")}. ${t("panchayatDescription")}`)}
        t={t}
      />
      <div className="service-list">
        {services.map(([title, detail], index) => (
          <button key={title} className="service-card" onClick={() => go("Result", documents[index % documents.length])}>
            <span className="service-icon" aria-hidden="true">{["🌾", "👵", "🏠", "💧"][index]}</span>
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

export default function ScreenContent({
  screen,
  go,
  t,
  language,
  speak,
  speakTwice,
  showVoiceUnavailable,
  document: documentId,
  analysis,
}) {
  switch (screen) {
    case "Capture":
      return <Capture go={go} speak={speak} language={language} t={t} />;
    case "Result":
      return (
        <Result
          go={go}
          documentId={documentId}
          analysis={analysis}
          language={language}
          speak={speak}
          speakTwice={speakTwice}
          t={t}
        />
      );
    case "Form":
      return <Form speak={speak} language={language} t={t} showVoiceUnavailable={showVoiceUnavailable} />;
    case "Reminder":
      return <Reminder speak={speak} language={language} t={t} showVoiceUnavailable={showVoiceUnavailable} />;
    case "PanchayatMode":
      return <PanchayatMode go={go} speak={speak} t={t} />;
    default:
      return <Welcome go={go} t={t} speak={speak} showVoiceUnavailable={showVoiceUnavailable} />;
  }
}
