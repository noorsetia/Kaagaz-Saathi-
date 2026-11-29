const glossary = [
  {
    variants: ["jamabandi", "जमाबंदी", "ਜਮਾਬੰਦੀ", "જમાબંધી", "জমাবন্দি", "ஜமாபந்தி"],
    explanations: {
      hi: "ज़मीन के हक़ और मालिकाना जानकारी का रिकॉर्ड",
      pa: "ਜ਼ਮੀਨ ਦੇ ਹੱਕਾਂ ਅਤੇ ਮਾਲਕੀ ਦਾ ਰਿਕਾਰਡ",
      en: "a record of land rights and ownership",
      mr: "जमिनीचे हक्क आणि मालकीची नोंद",
      gu: "જમીનના હક્ક અને માલિકીની નોંધ",
      bn: "জমির অধিকার ও মালিকানার নথি",
      ta: "நில உரிமை மற்றும் சொந்த விவரப் பதிவு",
    },
  },
  {
    variants: ["girdawari", "गिरदावरी", "ਗਿਰਦਾਵਰੀ", "ગિરદાવરી", "গিরদাওয়ারি", "கிர்தாவரி"],
    explanations: {
      hi: "खेत और फसल की सरकारी जाँच का रिकॉर्ड",
      pa: "ਖੇਤ ਅਤੇ ਫ਼ਸਲ ਦੀ ਸਰਕਾਰੀ ਜਾਂਚ ਦਾ ਰਿਕਾਰਡ",
      en: "an official record of field and crop inspections",
      mr: "शेत आणि पिकांच्या सरकारी तपासणीची नोंद",
      gu: "ખેતર અને પાકની સરકારી તપાસની નોંધ",
      bn: "জমি ও ফসলের সরকারি পরিদর্শনের নথি",
      ta: "வயல் மற்றும் பயிர் அரசுப் பரிசோதனைப் பதிவு",
    },
  },
  {
    variants: ["kist", "क़िस्त", "किस्त", "ਕਿਸਤ", "ਕਿਸ਼ਤ", "હપ્તો", "কিস্তি", "தவணை"],
    explanations: {
      hi: "कुल भुगतान का एक हिस्सा",
      pa: "ਕੁੱਲ ਭੁਗਤਾਨ ਦੀ ਇੱਕ ਕਿਸ਼ਤ",
      en: "one part of a total payment",
      mr: "एकूण रकमेचा एक हप्ता",
      gu: "કુલ રકમનો એક હપ્તો",
      bn: "মোট টাকার একটি কিস্তি",
      ta: "மொத்தத் தொகையின் ஒரு தவணை",
    },
  },
  {
    variants: ["khasra", "खसरा", "ਖਸਰਾ", "ખસરા", "খসড়া নম্বর", "சர்வே எண்"],
    explanations: {
      hi: "ज़मीन के एक टुकड़े का सर्वे नंबर",
      pa: "ਜ਼ਮੀਨ ਦੇ ਇੱਕ ਟੁਕੜੇ ਦਾ ਸਰਵੇ ਨੰਬਰ",
      en: "the survey number for a piece of land",
      mr: "जमिनीच्या एका तुकड्याचा सर्वे क्रमांक",
      gu: "જમીનના એક ભાગનો સર્વે નંબર",
      bn: "জমির একটি অংশের জরিপ নম্বর",
      ta: "நிலத்தின் ஒரு பகுதியின் நில அளவை எண்",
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
