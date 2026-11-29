import { describe, expect, it } from "vitest";
import { strings } from "../i18n/strings.js";
import { fraudCheck } from "./fraudCheck.js";
import { detectLanguage } from "./detectLanguage.js";
import { formatAmount, formatDate } from "./formatValues.js";
import { matchIntent } from "./intent.js";
import { getProcedure, getProcedureStepsForAllLanguages } from "./procedures.js";
import { summarize } from "./summarize.js";

describe("fraudCheck", () => {
  it.each([
    ["Bank asks for OTP and threatens arrest", "red", "fraudReasonCredentials"],
    ["Registry paper asks for a thumbprint", "yellow", "fraudReasonSignature"],
    ["Please visit the official bank branch", "green", null],
  ])("classifies sample: %s", (text, level, reason) => {
    const result = fraudCheck(text);
    expect(result.level).toBe(level);
    if (reason) expect(result.reasons).toContain(reason);
  });
});

describe("summarize", () => {
  it.each([
    ["Bank notice: Rs 12,500 due 05/12/2026", "bank", "05/12/2026"],
    ["भूमि अभिलेख, आख़िरी तारीख़ ५ दिसंबर २०२६, राशि ₹ २,५००", "land", "५ दिसंबर २०२६"],
    ["ਮਨਰੇਗਾ payment due 10/12/2026 Rs 4,000", "mgnrega", "10/12/2026"],
  ])("extracts a sample in its source language: %s", (text, type, deadline) => {
    const summary = summarize(text);
    expect(summary.letterType).toBe(type);
    expect(summary.deadline).toBe(deadline);
    expect(summary.recognized).toBe(true);
  });
});

describe("detectLanguage", () => {
  it.each([
    ["नमस्ते, please help", "hi"],
    ["ਸਤ ਸ੍ਰੀ ਅਕਾਲ, please help", "pa"],
    ["Please help me understand this notice", "en"],
  ])("detects the script in %s", (text, expected) => {
    expect(detectLanguage(text)).toBe(expected);
  });
});

describe("matchIntent", () => {
  it.each([
    ["गाँव का निवासी", "villager"],
    ["ਮੈਂ ਸਰਪੰਚ ਹਾਂ", "sarpanch"],
    ["I have a letter", "letter"],
    ["my pending work", "pendingWork"],
  ])("recognizes %s", (text, expected) => {
    expect(matchIntent(text).intent).toBe(expected);
  });
});

describe("localized extracted values", () => {
  it("formats rupee abbreviations and English month names", () => {
    expect(formatAmount("Rs 12,500", "hi", strings.hi.currencyRupees)).toBe("₹ 12,500");
    expect(formatAmount("12,500 rupees", "pa", strings.pa.currencyRupees)).toBe("12,500 ਰੁਪਏ");
    expect(formatDate("5 December 2026", "hi", strings.hi.monthNames)).toBe("5 दिसंबर 2026");
    expect(formatDate("5 December 2026", "pa", strings.pa.monthNames)).toBe("5 ਦਸੰਬਰ 2026");
    expect(formatDate("\u096b \u0926\u093f\u0938\u0902\u092c\u0930 \u0968\u0966\u0968\u096c", "pa", strings.pa.monthNames)).toBe("\u0a6b \u0a26\u0a38\u0a70\u0a2c\u0a30 \u0a68\u0a66\u0a68\u0a6c");
    expect(formatDate("\u0a6b \u0a26\u0a38\u0a70\u0a2c\u0a30 \u0a68\u0a66\u0a68\u0a6c", "hi", strings.hi.monthNames)).toBe("\u096b \u0926\u093f\u0938\u0902\u092c\u0930 \u0968\u0966\u0968\u096c");
  });
});

describe("Hindi and Punjabi UI copy", () => {
  it("uses localized script in UI strings and procedures", () => {
    for (const language of ["hi", "pa"]) {
      for (const [key, value] of Object.entries(strings[language])) {
        const copy = typeof value === "string" ? value : JSON.stringify(value);
        expect(copy.replace(/\.ics\b/gu, "").replace(/\{[^}]*\}/gu, ""))
          .not.toMatch(/[A-Za-z]/u, `${language}.${key}`);
      }

      const procedures = getProcedureStepsForAllLanguages("bank")[language]
        .flatMap((step) => Object.values(step))
        .join(" ");
      expect(procedures).not.toMatch(/[A-Za-z]/u);
      expect(getProcedure("bank", language).note).not.toMatch(/[A-Za-z]/u);
    }
  });
});
