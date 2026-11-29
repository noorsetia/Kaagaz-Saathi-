import { levenshtein } from "./intent.js";
import { formatAmount, formatDate } from "./formatValues.js";

const questionPhrases = {
  money: [
    "what if i don't have the money", "what if i do not have the money", "can't pay",
    "cannot pay", "no money", "पैसे नहीं हैं", "पैसा नहीं है", "रकम नहीं है",
    "पैसे न हों तो क्या करें", "ਮੇਰੇ ਕੋਲ ਪੈਸੇ ਨਹੀਂ", "ਪੈਸੇ ਨਹੀਂ ਹਨ", "ਰਕਮ ਨਹੀਂ ਹੈ",
    "ਪੈਸੇ ਨਾ ਹੋਣ ਤਾਂ ਕੀ ਕਰਾਂ",
  ],
  where: [
    "where do i go", "where should i go", "which office", "where to go",
    "कहाँ जाऊँ", "कहां जाऊं", "किस दफ़्तर", "किस कार्यालय", "मुझे कहाँ जाना है",
    "ਮੈਂ ਕਿੱਥੇ ਜਾਵਾਂ", "ਕਿੱਥੇ ਜਾਣਾ", "ਕਿਹੜੇ ਦਫ਼ਤਰ", "ਮੈਨੂੰ ਕਿੱਥੇ ਜਾਣਾ ਚਾਹੀਦਾ ਹੈ",
  ],
  documents: [
    "what documents", "which documents", "what papers", "which papers",
    "कौन से दस्तावेज़", "कौन से कागज़", "क्या कागज़ चाहिए", "कौन से कागजात",
    "ਕਿਹੜੇ ਦਸਤਾਵੇਜ਼", "ਕਿਹੜੇ ਕਾਗਜ਼", "ਕਿਹੜੇ ਕਾਗਜ਼ ਚਾਹੀਦੇ",
  ],
  deadline: [
    "what is the last date", "when is the last date", "what is the deadline",
    "last date", "due date", "आख़िरी तारीख़ क्या है", "अंतिम तारीख क्या है",
    "आखिरी तारीख", "ਆਖ਼ਰੀ ਤਾਰੀਖ਼ ਕੀ ਹੈ", "ਅੰਤਿਮ ਤਾਰੀਖ ਕੀ ਹੈ", "ਆਖ਼ਰੀ ਤਾਰੀਖ",
  ],
};

function normalize(text) {
  return text
    .normalize("NFC")
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function findIntent(question) {
  const normalized = normalize(question);
  if (!normalized) return null;

  for (const [intent, phrases] of Object.entries(questionPhrases)) {
    if (phrases.some((phrase) => normalized.includes(normalize(phrase)))) return intent;
  }

  const inputWords = normalized.split(" ");
  let closest = { intent: null, confidence: 0 };
  for (const [intent, phrases] of Object.entries(questionPhrases)) {
    for (const phrase of phrases) {
      const words = normalize(phrase).split(" ");
      if (inputWords.length < words.length) continue;
      const windowSize = words.length;
      for (let start = 0; start <= inputWords.length - windowSize; start += 1) {
        const candidate = inputWords.slice(start, start + windowSize).join(" ");
        const expected = words.join(" ");
        const confidence = 1 - levenshtein(candidate, expected) / Math.max(candidate.length, expected.length, 1);
        if (confidence > closest.confidence) closest = { intent, confidence };
      }
    }
  }

  return closest.confidence >= 0.72 ? closest.intent : null;
}

function interpolate(template, values) {
  return Object.entries(values).reduce(
    (result, [key, value]) => result.replaceAll(`{${key}}`, value),
    template,
  );
}

export function answerFollowUp(question, { summary, language = "en" }, t) {
  const intent = findIntent(question);

  if (intent === "money") {
    if (summary.amounts.length) {
      const amounts = summary.amounts
        .map((amount) => formatAmount(amount, language, t("currencyRupees")));
      return interpolate(t("answerMoneyKnown"), { amount: amounts.join(", ") });
    }
    return t("answerMoneyUnknown");
  }

  if (intent === "where") {
    if (summary.letterType) {
      return interpolate(t("answerWhereKnown"), { type: t(summary.whatKey) });
    }
    return t("answerWhereUnknown");
  }

  if (intent === "documents") return t("answerDocumentsUnknown");

  if (intent === "deadline") {
    if (summary.deadline) {
      const date = formatDate(summary.deadline, language, t("monthNames"));
      return interpolate(t("answerDeadlineKnown"), { date });
    }
    return t("answerDeadlineUnknown");
  }

  return t("answerUnknown");
}
