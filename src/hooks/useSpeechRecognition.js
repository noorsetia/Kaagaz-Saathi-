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
  const [interimTranscript, setInterimTranscript] = useState("");
  const [audioLevel, setAudioLevel] = useState(0);
  const [audioLevelAvailable, setAudioLevelAvailable] = useState(false);
  const recognitionRef = useRef(null);
  const activeRef = useRef(false);
  const resultReceived = useRef(false);
  const audioStreamRef = useRef(null);
  const audioContextRef = useRef(null);
  const animationFrameRef = useRef(null);
  const meterGenerationRef = useRef(0);

  const stopAudioMeter = useCallback(() => {
    meterGenerationRef.current += 1;
    if (animationFrameRef.current !== null) {
      window.cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    audioStreamRef.current?.getTracks().forEach((track) => track.stop());
    audioStreamRef.current = null;
    if (audioContextRef.current && audioContextRef.current.state !== "closed") {
      void audioContextRef.current.close();
    }
    audioContextRef.current = null;
    setAudioLevel(0);
    setAudioLevelAvailable(false);
  }, []);

  const startAudioMeter = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) return;
    const generation = ++meterGenerationRef.current;
    let stream;
    let context;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (generation !== meterGenerationRef.current || !activeRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextConstructor) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      context = new AudioContextConstructor();
      audioStreamRef.current = stream;
      audioContextRef.current = context;
      const analyser = context.createAnalyser();
      analyser.fftSize = 256;
      const source = context.createMediaStreamSource(stream);
      const silentGain = context.createGain();
      silentGain.gain.value = 0;
      source.connect(analyser);
      analyser.connect(silentGain);
      silentGain.connect(context.destination);
      setAudioLevelAvailable(true);
      if (context.state === "suspended") await context.resume();
      const samples = new Uint8Array(analyser.fftSize);

      const updateLevel = () => {
        if (generation !== meterGenerationRef.current || !activeRef.current) return;
        analyser.getByteTimeDomainData(samples);
        let total = 0;
        for (const sample of samples) {
          const value = (sample - 128) / 128;
          total += value * value;
        }
        setAudioLevel(Math.min(1, Math.sqrt(total / samples.length) * 4));
        animationFrameRef.current = window.requestAnimationFrame(updateLevel);
      };
      updateLevel();
    } catch {
      stream?.getTracks().forEach((track) => track.stop());
      if (context && context.state !== "closed") void context.close();
      audioStreamRef.current = null;
      audioContextRef.current = null;
      if (generation === meterGenerationRef.current) {
        setAudioLevelAvailable(false);
      }
    }
  }, []);

  const stop = useCallback(() => {
    const wasActive = activeRef.current;
    activeRef.current = false;
    setListening(false);
    setInterimTranscript("");
    stopAudioMeter();
    if (wasActive && recognitionRef.current) recognitionRef.current.stop();
  }, [stopAudioMeter]);

  const start = useCallback(() => {
    if (activeRef.current) return;

    const Recognition =
      typeof window !== "undefined"
        ? window.webkitSpeechRecognition || window.SpeechRecognition
        : null;

    setTranscript("");
    setInterimTranscript("");
    setConfidence(0);
    setError(null);
    setAudioLevel(0);
    setAudioLevelAvailable(false);
    resultReceived.current = false;
    if (!Recognition) {
      setError("unsupported");
      return;
    }

    const recognition = new Recognition();
    recognition.lang = languageCode;
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognition.onstart = () => {
      if (recognitionRef.current === recognition) setListening(true);
    };
    recognition.onresult = (event) => {
      if (recognitionRef.current !== recognition) return;
      const result = event.results?.[event.resultIndex] ?? event.results?.[0];
      const alternative = result?.[0];
      const nextTranscript = alternative?.transcript?.trim() ?? "";
      if (result?.isFinal) {
        resultReceived.current = true;
        setTranscript(nextTranscript);
        setInterimTranscript("");
        setConfidence(Number.isFinite(alternative?.confidence) ? alternative.confidence : 0);
        if (!nextTranscript) setError("empty-transcript");
      } else {
        setInterimTranscript(nextTranscript);
      }
    };
    recognition.onerror = (event) => {
      if (recognitionRef.current !== recognition) return;
      activeRef.current = false;
      setListening(false);
      setInterimTranscript("");
      stopAudioMeter();
      setError(event.error || "recognition-error");
    };
    recognition.onend = () => {
      if (recognitionRef.current !== recognition) return;
      activeRef.current = false;
      setListening(false);
      setInterimTranscript("");
      stopAudioMeter();
      if (!resultReceived.current) {
        setError((currentError) => currentError ?? "no-speech");
      }
    };

    recognitionRef.current = recognition;
    activeRef.current = true;
    setListening(true);
    void startAudioMeter();

    try {
      recognition.start();
    } catch (startError) {
      activeRef.current = false;
      setListening(false);
      setInterimTranscript("");
      stopAudioMeter();
      setError(startError.name === "NotAllowedError" ? "not-allowed" : "start-failed");
    }
  }, [languageCode, startAudioMeter, stopAudioMeter]);

  useEffect(() => () => {
    const wasActive = activeRef.current;
    activeRef.current = false;
    stopAudioMeter();
    const recognition = recognitionRef.current;
    if (recognition) {
      recognition.onresult = null;
      recognition.onerror = null;
      recognition.onend = null;
      if (wasActive) recognition.abort();
    }
  }, [stopAudioMeter]);

  return {
    transcript,
    interimTranscript,
    confidence,
    listening,
    audioLevel,
    audioLevelAvailable,
    start,
    stop,
    error,
  };
}
