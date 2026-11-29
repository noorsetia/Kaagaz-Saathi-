let activeSpeechId = 0;

function findVoice(languageCode) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;

  const language = languageCode.toLowerCase();
  const languagePrefix = language.split("-")[0];
  const matchingVoices = window.speechSynthesis.getVoices()
    .filter((voice) => voice.lang.toLowerCase().startsWith(languagePrefix));

  return matchingVoices.find((voice) => voice.lang.toLowerCase() === language)
    ?? matchingVoices.find((voice) => voice.localService)
    ?? matchingVoices[0]
    ?? null;
}

function speakWithVoice(text, voice, languageCode, options = {}) {
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = languageCode;
  utterance.rate = options.rate ?? 0.85;
  utterance.pitch = 1;
  utterance.voice = voice;
  utterance.onstart = options.onStart;
  utterance.onboundary = options.onBoundary;
  utterance.onend = options.onEnd;
  utterance.onerror = options.onError;
  window.speechSynthesis.speak(utterance);
}

function unavailable(options) {
  options.onUnavailable?.();
  options.onEnd?.();
  return { spoken: false, error: "voice-unavailable" };
}

export function speak(text, languageCode = "hi-IN", options = {}) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return unavailable(options);
  }

  const voice = findVoice(languageCode);
  if (!voice) return unavailable(options);

  const speechId = ++activeSpeechId;
  window.speechSynthesis.cancel();
  speakWithVoice(text, voice, languageCode, {
    ...options,
    onEnd: (event) => {
      if (speechId === activeSpeechId) options.onEnd?.(event);
    },
  });
  return { spoken: true, error: null };
}

export function speakTwice(text, languageCode = "hi-IN", options = {}) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return unavailable(options);
  }

  const voice = findVoice(languageCode);
  if (!voice) return unavailable(options);

  const speechId = ++activeSpeechId;
  window.speechSynthesis.cancel();
  speakWithVoice(text, voice, languageCode, {
    onError: options.onError,
    onStart: options.onStart,
    onBoundary: options.onBoundary,
    onEnd: () => {
      if (speechId === activeSpeechId) {
        speakWithVoice(text, voice, languageCode, {
          ...options,
          onEnd: (event) => {
            if (speechId === activeSpeechId) options.onEnd?.(event);
          },
        });
      }
    },
  });
  return { spoken: true, error: null };
}

export function cancelSpeech() {
  activeSpeechId += 1;
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}
