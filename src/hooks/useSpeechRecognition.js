import { useCallback, useEffect, useRef, useState } from "react";

export function supportsSpeechRecognition() {
  return typeof window !== "undefined" &&
    Boolean(window.webkitSpeechRecognition || window.SpeechRecognition);
}

export function useSpeechRecognition(languageCode) {
  const [transcript, setTranscript] = useState("");
  const [confidence, setConfidence] = useState(0);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState(null);
  const recognitionRef = useRef(null);
  const activeRef = useRef(false);
  const resultReceived = useRef(false);

  const stop = useCallback(() => {
    const wasActive = activeRef.current;
    activeRef.current = false;
    setListening(false);
    if (wasActive && recognitionRef.current) recognitionRef.current.stop();
  }, []);

  const start = useCallback(() => {
    if (activeRef.current) return;

    const Recognition =
      typeof window !== "undefined"
        ? window.webkitSpeechRecognition || window.SpeechRecognition
        : null;

    setTranscript("");
    setConfidence(0);
    setError(null);
    resultReceived.current = false;
    if (!Recognition) {
      setError("unsupported");
      return;
    }

    const recognition = new Recognition();
    recognition.lang = languageCode;
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onstart = () => {
      if (recognitionRef.current === recognition) setListening(true);
    };
    recognition.onresult = (event) => {
      if (recognitionRef.current !== recognition) return;
      const result = event.results?.[event.resultIndex] ?? event.results?.[0];
      const alternative = result?.[0];
      resultReceived.current = true;
      const nextTranscript = alternative?.transcript?.trim() ?? "";
      setTranscript(nextTranscript);
      setConfidence(Number.isFinite(alternative?.confidence) ? alternative.confidence : 0);
      if (!nextTranscript) setError("empty-transcript");
    };
    recognition.onerror = (event) => {
      if (recognitionRef.current !== recognition) return;
      activeRef.current = false;
      setListening(false);
      setError(event.error || "recognition-error");
    };
    recognition.onend = () => {
      if (recognitionRef.current !== recognition) return;
      activeRef.current = false;
      setListening(false);
      if (!resultReceived.current) {
        setError((currentError) => currentError ?? "no-speech");
      }
    };

    recognitionRef.current = recognition;
    activeRef.current = true;
    setListening(true);

    try {
      recognition.start();
    } catch (startError) {
      activeRef.current = false;
      setListening(false);
      setError(startError.name === "NotAllowedError" ? "not-allowed" : "start-failed");
    }
  }, [languageCode]);

  useEffect(() => () => {
    const wasActive = activeRef.current;
    activeRef.current = false;
    const recognition = recognitionRef.current;
    if (recognition) {
      recognition.onresult = null;
      recognition.onerror = null;
      recognition.onend = null;
      if (wasActive) recognition.abort();
    }
  }, []);

  return { transcript, confidence, listening, start, stop, error };
}
