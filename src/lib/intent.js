const keywords = {
  yes: [
    "yes", "yeah", "yep", "okay", "ok", "sure", "हाँ", "हां", "जी", "ठीक है",
    "ਹਾਂ", "ਹਾਂ ਜੀ", "ਠੀਕ ਹੈ",
  ],
  no: [
    "no", "nope", "nah", "नहीं", "ना", "मत", "ਨਹੀਂ", "ਨਾ",
  ],
  repeat: [
    "repeat", "again", "say again", "once more", "फिर से", "दोहराओ", "दोबारा",
    "ਮੁੜ", "ਫਿਰ ਤੋਂ", "ਦੁਹਰਾਓ",
  ],
  villager: [
    "villager", "village resident", "resident", "गाँव का निवासी", "गांव का निवासी",
    "ग्रामवासी", "ग्रामीण", "ਪਿੰਡ ਵਾਸੀ", "ਪਿੰਡ ਦਾ ਵਸਨੀਕ",
  ],
  sarpanch: [
    "sarpanch", "village head", "सरपंच", "पंचायत प्रधान", "ਸਰਪੰਚ", "ਪਿੰਡ ਦਾ ਸਰਪੰਚ",
  ],
  letter: [
    "i have a letter", "i have letter", "letter", "paper", "document", "notice",
    "मेरे पास एक चिट्ठी है", "मेरे पास चिट्ठी है", "चिट्ठी", "पत्र", "कागज़",
    "ਦਸਤਾਵੇਜ਼", "ਚਿੱਠੀ", "ਮੇਰੇ ਕੋਲ ਚਿੱਠੀ ਹੈ", "ਕਾਗਜ਼",
  ],
  pendingWork: [
    "my pending work", "pending work", "my work", "unfinished work", "remaining work",
    "मेरे अधूरे काम", "अधूरा काम", "बाकी काम", "ਮੇਰੇ ਬਾਕੀ ਕੰਮ", "ਬਾਕੀ ਕੰਮ",
    "ਅਧੂਰੇ ਕੰਮ",
  ],
};

function normalize(text) {
  return text
    .normalize("NFC")
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokens(text) {
  return normalize(text).match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
}

export function levenshtein(left, right) {
  const previous = Array.from({ length: right.length + 1 }, (_, index) => index);

  for (let row = 1; row <= left.length; row += 1) {
    let diagonal = previous[0];
    previous[0] = row;

    for (let column = 1; column <= right.length; column += 1) {
      const above = previous[column];
      const substitutionCost = left[row - 1] === right[column - 1] ? 0 : 1;
      previous[column] = Math.min(
        previous[column] + 1,
        previous[column - 1] + 1,
        diagonal + substitutionCost,
      );
      diagonal = above;
    }
  }

  return previous[right.length];
}

function similarity(left, right) {
  if (!left.length && !right.length) return 1;
  return 1 - levenshtein(left, right) / Math.max(left.length, right.length);
}

function phraseSimilarity(inputTokens, phraseTokens) {
  if (!inputTokens.length || !phraseTokens.length) return 0;
  let best = 0;
  const windowSize = phraseTokens.length;

  for (let start = 0; start <= inputTokens.length - windowSize; start += 1) {
    const candidate = inputTokens.slice(start, start + windowSize).join(" ");
    best = Math.max(best, similarity(candidate, phraseTokens.join(" ")));
  }

  if (windowSize === 1) {
    for (const token of inputTokens) {
      best = Math.max(best, similarity(token, phraseTokens[0]));
    }
  }

  return best;
}

export function matchIntent(transcript) {
  const input = normalize(transcript);
  const inputTokens = tokens(input);
  if (!input) return { intent: null, confidence: 0, matchedPhrase: "" };

  const exactMatches = [];
  for (const [intent, phrases] of Object.entries(keywords)) {
    for (const phrase of phrases) {
      const normalizedPhrase = normalize(phrase);
      const phraseTokens = tokens(normalizedPhrase);
      const hasExactPhrase = input === normalizedPhrase
        || inputTokens.some((_, index) =>
          inputTokens.slice(index, index + phraseTokens.length).join(" ") === normalizedPhrase);

      if (hasExactPhrase) {
        exactMatches.push({
          intent,
          confidence: 1,
          matchedPhrase: phrase,
          specificity: phraseTokens.length,
          priority: intent === "yes" || intent === "no" ? 0 : 1,
        });
      }
    }
  }

  if (exactMatches.length) {
    exactMatches.sort((left, right) =>
      right.specificity - left.specificity || right.priority - left.priority);
    const { intent, confidence, matchedPhrase } = exactMatches[0];
    return { intent, confidence, matchedPhrase };
  }

  let closest = { intent: null, confidence: 0, matchedPhrase: "" };
  for (const [intent, phrases] of Object.entries(keywords)) {
    for (const phrase of phrases) {
      const score = phraseSimilarity(inputTokens, tokens(phrase));
      if (score > closest.confidence) {
        closest = { intent, confidence: score, matchedPhrase: phrase };
      }
    }
  }

  return closest;
}
