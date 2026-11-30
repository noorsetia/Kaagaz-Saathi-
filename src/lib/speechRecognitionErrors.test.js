import { describe, expect, it } from "vitest";
import { speechLocales, strings } from "../i18n/strings.js";
import { createChromeIntentLink, isInAppBrowser } from "./inAppBrowser.js";
import {
  getSpeechRecognitionErrorMessageKey,
  getSpeechRecognitionFallbackLanguage,
} from "./speechRecognitionErrors.js";

describe("speech recognition errors", () => {
  it.each([
    ["not-allowed", "speechNotAllowed"],
    ["service-not-allowed", "speechServiceNotAllowed"],
    ["audio-capture", "speechAudioCaptureError"],
    ["network", "speechNetworkError"],
    ["no-speech", "speechNoSpeech"],
    ["language-not-supported", "speechLanguageFallbackNote"],
  ])("maps %s to a helpful message", (errorCode, messageKey) => {
    expect(getSpeechRecognitionErrorMessageKey(errorCode)).toBe(messageKey);
  });

  it("does not surface intentionally aborted recognition", () => {
    expect(getSpeechRecognitionErrorMessageKey("aborted")).toBeNull();
  });

  it("uses Hindi or English as the supported-language fallback", () => {
    expect(getSpeechRecognitionFallbackLanguage("hi-IN")).toBe("en-IN");
    expect(getSpeechRecognitionFallbackLanguage("mr-IN")).toBe("hi-IN");
  });

  it("uses the correct recognition locale for each supported UI language", () => {
    expect(speechLocales).toEqual({
      hi: "hi-IN",
      pa: "pa-IN",
      en: "en-IN",
      mr: "mr-IN",
      gu: "gu-IN",
      bn: "bn-IN",
      ta: "ta-IN",
    });
  });

  it("provides each recognition and in-app browser message in every locale", () => {
    const messageKeys = [
      "speechNotAllowed",
      "speechServiceNotAllowed",
      "speechAudioCaptureError",
      "speechNetworkError",
      "speechNoSpeech",
      "speechLanguageFallbackNote",
      "speechRetrying",
      "microphonePermissionGranted",
      "microphonePermissionDenied",
      "microphonePermissionPrompt",
      "speechFallbackMode",
      "speechDebugCode",
      "inAppBrowserWarning",
      "openInChrome",
      "copyCurrentLink",
      "linkCopied",
      "copyLinkError",
    ];

    for (const locale of Object.values(strings)) {
      for (const key of messageKeys) {
        expect(locale[key]).toEqual(expect.any(String));
        expect(locale[key].length).toBeGreaterThan(0);
      }
    }

    const scripts = {
      hi: /[\u0900-\u097f]/u,
      pa: /[\u0a00-\u0a7f]/u,
      mr: /[\u0900-\u097f]/u,
      gu: /[\u0a80-\u0aff]/u,
      bn: /[\u0980-\u09ff]/u,
      ta: /[\u0b80-\u0bff]/u,
    };
    for (const [language, script] of Object.entries(scripts)) {
      for (const key of messageKeys) {
        expect(strings[language][key]).toMatch(script);
      }
    }
  });
});

describe("in-app browser support", () => {
  it.each([
    ["Mozilla/5.0 WhatsApp/2.0", ""],
    ["Mozilla/5.0 Instagram 300.0", ""],
    ["Mozilla/5.0 (Linux; Android 14; wv) Chrome/120 Mobile Safari/537.36", ""],
    ["Mozilla/5.0 Chrome/120 Mobile Safari/537.36", "android-app://com.google.android.gm"],
  ])("detects embedded browser user agent or Android referrer", (userAgent, referrer) => {
    expect(isInAppBrowser(userAgent, referrer)).toBe(true);
  });

  it("constructs an Android Chrome intent with the page path and query", () => {
    expect(createChromeIntentLink("https://example.test/path?debug=1"))
      .toBe("intent://example.test/path?debug=1#Intent;scheme=https;package=com.android.chrome;end");
  });
});
