import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "vitest";
import { fraudCheck } from "./fraudCheck.js";
import { summarize } from "./summarize.js";
import { strings } from "../i18n/strings.js";

test("all supported locales contain the complete UI dictionary", () => {
  const englishKeys = Object.keys(strings.en).sort();
  for (const locale of Object.keys(strings)) {
    assert.deepEqual(Object.keys(strings[locale]).sort(), englishKeys, `${locale} translation keys differ`);
  }
});

test("fraud rules detect multilingual high-risk requests", () => {
  for (const text of [
    "Mortgaging the land. Sign and pay a processing fee. Arrest within 24 hours. Send OTP to a personal account.",
    "ज़मीन गिरवी है। अंगूठा लगाएँ। प्रोसेसिंग फीस दें। गिरफ्तारी होगी। ओटीपी निजी खाते में भेजें। २४ घंटे।",
    "ਜ਼ਮੀਨ ਗਿਰਵੀ ਹੈ। ਅੰਗੂਠਾ ਲਗਾਓ। ਪ੍ਰੋਸੈਸਿੰਗ ਫੀਸ ਦਿਓ। ਗ੍ਰਿਫ਼ਤਾਰ ਕਰਾਂਗੇ। ਓਟੀਪੀ ਨਿੱਜੀ ਖਾਤੇ ਵਿੱਚ ਭੇਜੋ। ੨੪ ਘੰਟੇ।",
  ]) {
    const result = fraudCheck(text);
    assert.equal(result.level, "red");
    assert.ok(result.reasons.includes("fraudReasonLand"));
    assert.ok(result.reasons.includes("fraudReasonSignature"));
    assert.ok(result.reasons.includes("fraudReasonFee"));
    assert.ok(result.reasons.includes("fraudReasonThreat"));
    assert.ok(result.reasons.includes("fraudReasonCredentials"));
    assert.ok(result.reasons.includes("fraudReasonPersonalPayment"));
    assert.ok(result.reasons.includes("fraudReasonUrgency"));
  }
});

test("fraud rules distinguish warning from no detected warning", () => {
  assert.equal(fraudCheck("Please check your official bank statement.").level, "green");
  assert.equal(fraudCheck("Registry paper; please provide a thumbprint.").level, "yellow");
});

test("summary extracts letter type, amounts, and English and Hindi dates", () => {
  assert.deepEqual(summarize("Bank notice Rs 12,500 due 05/12/2026"), {
    letterType: "bank",
    amounts: ["Rs 12,500"],
    dates: ["05/12/2026"],
    whatKey: "letterTypeBank",
    actionKey: "actionBank",
    deadline: "05/12/2026",
    recognized: true,
  });
  assert.equal(summarize("Electricity bill ₹2,450.00 due 5 December 2026").dates[0], "5 December 2026");
  assert.equal(summarize("भूमि अभिलेख अंतिम तारीख़ ५ दिसंबर २०२६").dates[0], "५ दिसंबर २०२६");
  assert.equal(summarize("Notice date 01/11/2026; due date 05/12/2026").deadline, "05/12/2026");
});

test("sample letters produce readable summaries and suspicious signals", async () => {
  const expected = [
    ["bank-letter.txt", "bank", "red"],
    ["electricity-notice.txt", "electricity", "red"],
    ["land-record.txt", "land", "yellow"],
  ];

  for (const [file, type, level] of expected) {
    const text = await readFile(new URL(`../../public/samples/${file}`, import.meta.url), "utf8");
    assert.equal(summarize(text).letterType, type);
    assert.equal(fraudCheck(text).level, level);
  }
});

test("unrecognized text gets the helpline fallback state", () => {
  const result = summarize("A plain note with no official details.");
  assert.equal(result.recognized, false);
  assert.equal(result.whatKey, "letterTypeUnknown");
  assert.equal(result.actionKey, "actionUnknown");
});
