const speechRecognitionErrorMessages = {
  "not-allowed": "speechNotAllowed",
  "service-not-allowed": "speechServiceNotAllowed",
  "audio-capture": "speechAudioCaptureError",
  network: "speechNetworkError",
  "no-speech": "speechNoSpeech",
  "language-not-supported": "speechLanguageFallbackNote",
  unsupported: "microphoneUnavailable",
  "empty-transcript": "speechNoSpeech",
  "start-failed": "recognitionError",
  "recognition-error": "recognitionError",
};

export function getSpeechRecognitionErrorMessageKey(errorCode) {
  if (errorCode === "aborted") return null;
  return speechRecognitionErrorMessages[errorCode] ?? "recognitionError";
}

export function getSpeechRecognitionFallbackLanguage(languageCode) {
  return languageCode?.toLowerCase().startsWith("hi") ? "en-IN" : "hi-IN";
}
