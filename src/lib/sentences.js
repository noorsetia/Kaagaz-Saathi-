const trailingPunctuation = /[\s.!?।॥…．｡、，;；:：]+$/u;

export function stripTrailingPunctuation(value) {
  return String(value ?? "").trim().replace(trailingPunctuation, "");
}

export function joinSentences(sentences, sentenceEnd = ".") {
  const ending = String(sentenceEnd || ".").trim();
  const punctuation = /[.!?।॥…．｡]$/u.test(ending) ? ending : ".";

  return sentences
    .map(stripTrailingPunctuation)
    .filter(Boolean)
    .map((sentence) => `${sentence}${punctuation}`)
    .join(" ");
}
