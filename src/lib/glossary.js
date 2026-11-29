const glossary = [
  {
    variants: ["jamabandi", "जमाबंदी", "ਜਮਾਬੰਦੀ"],
    explanations: {
      hi: "ज़मीन के हक़ और मालिकाना जानकारी का रिकॉर्ड",
      pa: "ਜ਼ਮੀਨ ਦੇ ਹੱਕਾਂ ਅਤੇ ਮਾਲਕੀ ਦਾ ਰਿਕਾਰਡ",
      en: "a record of land rights and ownership",
    },
  },
  {
    variants: ["girdawari", "गिरदावरी", "ਗਿਰਦਾਵਰੀ"],
    explanations: {
      hi: "खेत और फसल की सरकारी जाँच का रिकॉर्ड",
      pa: "ਖੇਤ ਅਤੇ ਫ਼ਸਲ ਦੀ ਸਰਕਾਰੀ ਜਾਂਚ ਦਾ ਰਿਕਾਰਡ",
      en: "an official record of field and crop inspections",
    },
  },
  {
    variants: ["kist", "क़िस्त", "किस्त", "ਕਿਸਤ", "ਕਿਸ਼ਤ"],
    explanations: {
      hi: "कुल भुगतान का एक हिस्सा",
      pa: "ਕੁੱਲ ਭੁਗਤਾਨ ਦੀ ਇੱਕ ਕਿਸ਼ਤ",
      en: "one part of a total payment",
    },
  },
  {
    variants: ["khasra", "खसरा", "ਖਸਰਾ"],
    explanations: {
      hi: "ज़मीन के एक टुकड़े का सर्वे नंबर",
      pa: "ਜ਼ਮੀਨ ਦੇ ਇੱਕ ਟੁਕੜੇ ਦਾ ਸਰਵੇ ਨੰਬਰ",
      en: "the survey number for a piece of land",
    },
  },
];

const escapedVariants = glossary
  .flatMap(({ variants }) => variants)
  .sort((left, right) => right.length - left.length)
  .map((term) => term.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&"));
const officialTermsPattern = new RegExp(escapedVariants.join("|"), "giu");

export function explainOfficialTerms(text, language) {
  return String(text).replace(officialTermsPattern, (match) => {
    const entry = glossary.find(({ variants }) =>
      variants.some((variant) => variant.toLocaleLowerCase() === match.toLocaleLowerCase()),
    );
    return entry ? `${match} (${entry.explanations[language] ?? entry.explanations.en})` : match;
  });
}
