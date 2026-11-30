import { useCallback, useEffect, useRef, useState } from "react";
import { cancelSpeech } from "../lib/speak.js";
import { getSpeechRecognitionFallbackLanguage } from "../lib/speechRecognitionErrors.js";

function getRecognitionConstructor() {
  if (typeof window === "undefined") return null;
  return window.webkitSpeechRecognition || window.SpeechRecognition || null;
}

function microphoneErrorCode(error) {
  if (error?.name === "NotAllowedError" || error?.name === "PermissionDeniedError") {
    return "not-allowed";
  }
  if (
    error?.name === "NotFoundError"
    || error?.name === "NotReadableError"
    || error?.name === "OverconstrainedError"
  ) {
    return "audio-capture";
  }
  return "recognition-error";
}

export function supportsSpeechRecognition() {
  return Boolean(getRecognitionConstructor());
}

export function useSpeechRecognition(languageCode) {
  const [transcript, setTranscript] = useState("");
  const [confidence, setConfidence] = useState(0);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState(null);
  const [interimTranscript, setInterimTranscript] = useState("");
  const [failureCount, setFailureCount] = useState(0);
  const [fallbackRequired, setFallbackRequired] = useState(false);
  const [microphonePermission, setMicrophonePermission] = useState("unknown");
  const [retryingPermission, setRetryingPermission] = useState(false);
  const [fallbackLanguage, setFallbackLanguage] = useState(null);
  const recognitionRef = useRef(null);
  const startRecognitionRef = useRef(null);
  const activeRef = useRef(false);
  const resultReceivedRef = useRef(false);
  const currentErrorRef = useRef(null);
  const intentionalStopRef = useRef(false);
  const failureCountRef = useRef(0);
  const fallbackRequiredRef = useRef(false);
  const permissionRecoveryAttemptedRef = useRef(false);
  const permissionRetryRef = useRef(null);
  const requestedLanguageRef = useRef(languageCode);
  const recognitionLanguageRef = useRef(languageCode);
  const languageFallbackAttemptedRef = useRef(false);

  const queryMicrophonePermission = useCallback(async () => {
    if (typeof navigator === "undefined" || !navigator.permissions?.query) return "unknown";
    try {
      const permission = await navigator.permissions.query({ name: "microphone" });
      setMicrophonePermission(permission.state);
      return permission.state;
    } catch (permissionError) {
      console.warn("Could not query microphone permission", permissionError);
      return "unknown";
    }
  }, []);

  const finishWithError = useCallback((errorCode) => {
    activeRef.current = false;
    setListening(false);
    setInterimTranscript("");

    if (errorCode === "aborted") {
      currentErrorRef.current = "aborted";
      setError(null);
      return;
    }

    currentErrorRef.current = errorCode;
    setError(errorCode);

    if (
      errorCode === "language-not-supported"
      && !languageFallbackAttemptedRef.current
    ) {
      languageFallbackAttemptedRef.current = true;
      const fallback = getSpeechRecognitionFallbackLanguage(requestedLanguageRef.current);
      recognitionLanguageRef.current = fallback;
      setFallbackLanguage(fallback);
    }

    failureCountRef.current += 1;
    setFailureCount(failureCountRef.current);
    if (failureCountRef.current >= 2) {
      fallbackRequiredRef.current = true;
      setFallbackRequired(true);
    }
  }, []);

  const startRecognition = useCallback((requestedLanguage) => {
    const Recognition = getRecognitionConstructor();
    if (!Recognition) {
      finishWithError("unsupported");
      return;
    }

    const recognition = new Recognition();
    recognition.lang = requestedLanguage;
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognitionRef.current = recognition;
    resultReceivedRef.current = false;
    currentErrorRef.current = null;
    intentionalStopRef.current = false;
    activeRef.current = true;
    setListening(true);

    const retryAfterPermission = async (recognitionEnded = false) => {
      if (
        permissionRecoveryAttemptedRef.current
        || typeof navigator === "undefined"
        || !navigator.mediaDevices?.getUserMedia
      ) {
        finishWithError("not-allowed");
        return;
      }

      permissionRecoveryAttemptedRef.current = true;
      activeRef.current = false;
      setListening(false);
      setRetryingPermission(true);
      const retry = {
        recognition,
        language: requestedLanguage,
        ready: false,
        ended: recognitionEnded,
        cancelled: false,
      };
      permissionRetryRef.current = retry;

      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((track) => track.stop());
        if (retry.cancelled || permissionRetryRef.current !== retry) return;
        setMicrophonePermission("granted");
        retry.ready = true;
        if (retry.ended && permissionRetryRef.current === retry) {
          permissionRetryRef.current = null;
          setRetryingPermission(false);
          startRecognitionRef.current?.(retry.language);
        }
      } catch (permissionError) {
        console.error("Microphone recovery after speech recognition failure was unsuccessful", permissionError);
        if (
          permissionError?.name === "NotAllowedError"
          || permissionError?.name === "PermissionDeniedError"
        ) {
          setMicrophonePermission("denied");
        }
        if (permissionRetryRef.current === retry) {
          permissionRetryRef.current = null;
          setRetryingPermission(false);
          finishWithError(microphoneErrorCode(permissionError));
        }
      } finally {
        stream?.getTracks().forEach((track) => track.stop());
      }
    };

    recognition.onstart = () => {
      if (recognitionRef.current === recognition) setListening(true);
    };
    recognition.onresult = (event) => {
      if (recognitionRef.current !== recognition) return;
      const result = event.results?.[event.resultIndex] ?? event.results?.[0];
      const alternative = result?.[0];
      const nextTranscript = alternative?.transcript?.trim() ?? "";
      if (!result?.isFinal) {
        setInterimTranscript(nextTranscript);
        return;
      }

      resultReceivedRef.current = true;
      setInterimTranscript("");
      if (!nextTranscript) {
        finishWithError("no-speech");
        return;
      }

      currentErrorRef.current = null;
      failureCountRef.current = 0;
      fallbackRequiredRef.current = false;
      setFailureCount(0);
      setFallbackRequired(false);
      setError(null);
      setTranscript(nextTranscript);
      setConfidence(Number.isFinite(alternative?.confidence) ? alternative.confidence : 0);
    };
    recognition.onerror = (event) => {
      if (recognitionRef.current !== recognition) return;
      const errorCode = event.error || "recognition-error";
      if (errorCode === "aborted") {
        finishWithError("aborted");
        return;
      }
      if (errorCode === "not-allowed") {
        void retryAfterPermission();
        return;
      }
      finishWithError(errorCode);
    };
    recognition.onend = () => {
      if (recognitionRef.current !== recognition) return;
      const permissionRetry = permissionRetryRef.current;
      if (permissionRetry?.recognition === recognition) {
        permissionRetry.ended = true;
        if (permissionRetry.ready) {
          permissionRetryRef.current = null;
          setRetryingPermission(false);
          startRecognitionRef.current?.(permissionRetry.language);
        }
        return;
      }

      activeRef.current = false;
      setListening(false);
      setInterimTranscript("");
      if (intentionalStopRef.current) {
        intentionalStopRef.current = false;
        return;
      }
      if (!resultReceivedRef.current && currentErrorRef.current === null) {
        finishWithError("no-speech");
      }
    };

    try {
      cancelSpeech();
      recognition.start();
    } catch (startError) {
      if (startError?.name === "NotAllowedError") {
        void retryAfterPermission(true);
      } else {
        finishWithError("start-failed");
      }
    }
  }, [finishWithError]);

  startRecognitionRef.current = startRecognition;

  const start = useCallback(() => {
    if (activeRef.current || fallbackRequiredRef.current) return;

    setTranscript("");
    setInterimTranscript("");
    setConfidence(0);
    setError(null);
    currentErrorRef.current = null;
    resultReceivedRef.current = false;
    permissionRecoveryAttemptedRef.current = false;
    permissionRetryRef.current = null;
    setRetryingPermission(false);

    const Recognition = getRecognitionConstructor();
    if (!Recognition) {
      finishWithError("unsupported");
      return;
    }

    void queryMicrophonePermission();
    startRecognitionRef.current?.(recognitionLanguageRef.current);
  }, [finishWithError, queryMicrophonePermission]);

  const stop = useCallback(() => {
    const wasActive = activeRef.current;
    activeRef.current = false;
    if (permissionRetryRef.current) {
      permissionRetryRef.current.cancelled = true;
      permissionRetryRef.current = null;
      setRetryingPermission(false);
    }
    intentionalStopRef.current = true;
    setListening(false);
    setInterimTranscript("");
    if (wasActive && recognitionRef.current) recognitionRef.current.stop();
  }, []);

  useEffect(() => {
    requestedLanguageRef.current = languageCode;
    recognitionLanguageRef.current = languageCode;
    languageFallbackAttemptedRef.current = false;
    setFallbackLanguage(null);
    failureCountRef.current = 0;
    fallbackRequiredRef.current = false;
    setFailureCount(0);
    setFallbackRequired(false);
  }, [languageCode]);

  useEffect(() => () => {
    const wasActive = activeRef.current;
    activeRef.current = false;
    permissionRetryRef.current = null;
    const recognition = recognitionRef.current;
    if (recognition) {
      recognition.onresult = null;
      recognition.onerror = null;
      recognition.onend = null;
      if (wasActive) recognition.abort();
    }
  }, []);

  return {
    transcript,
    interimTranscript,
    confidence,
    listening,
    audioLevel: 0,
    audioLevelAvailable: false,
    start,
    stop,
    error,
    failureCount,
    fallbackRequired,
    microphonePermission,
    retryingPermission,
    fallbackLanguage,
  };
}
