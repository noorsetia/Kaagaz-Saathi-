import { getSpeechRecognitionErrorMessageKey } from "../lib/speechRecognitionErrors.js";

const permissionMessageKeys = {
  granted: "microphonePermissionGranted",
  denied: "microphonePermissionDenied",
  prompt: "microphonePermissionPrompt",
};

export default function SpeechRecognitionFeedback({
  error,
  fallbackRequired = false,
  microphonePermission = "unknown",
  retryingPermission = false,
  t,
}) {
  const messageKey = error ? getSpeechRecognitionErrorMessageKey(error) : null;
  if ((!messageKey && !retryingPermission && !fallbackRequired) || error === "aborted") return null;

  const debugEnabled = typeof window !== "undefined"
    && new URLSearchParams(window.location.search).get("debug") === "1";
  const permissionMessageKey = (
    error === "not-allowed"
    || error === "service-not-allowed"
    || error === "audio-capture"
  )
    ? permissionMessageKeys[microphonePermission]
    : null;

  return (
    <div className="speech-feedback" role="status">
      {retryingPermission
        ? <p>{t("speechRetrying")}</p>
        : messageKey && <p>{t(messageKey)}</p>}
      {permissionMessageKey && <p>{t(permissionMessageKey)}</p>}
      {fallbackRequired && <p>{t("speechFallbackMode")}</p>}
      {debugEnabled && error && (
        <small>{t("speechDebugCode")} <code>{error}</code></small>
      )}
    </div>
  );
}
