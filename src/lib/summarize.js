const monthNames = [
  "January", "February", "March", "April", "May", "June", "July", "August",
  "September", "October", "November", "December",
  "जनवरी", "फरवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त",
  "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर",
  "ਜਨਵਰੀ", "ਫਰਵਰੀ", "ਮਾਰਚ", "ਅਪ੍ਰੈਲ", "ਮਈ", "ਜੂਨ", "ਜੁਲਾਈ", "ਅਗਸਤ",
  "ਸਤੰਬਰ", "ਅਕਤੂਬਰ", "ਨਵੰਬਰ", "ਦਸੰਬਰ",
];
const monthPattern = monthNames.join("|");

const letterTypes = [
  { type: "mgnrega", pattern: /\b(?:mgnrega|nrega|mahatma gandhi national rural employment guarantee|job card payment)\b|मनरेगा|नरेगा|ਮਨਰੇਗਾ|ਨਰੇਗਾ/iu },
  { type: "certificate", pattern: /\b(?:birth certificate|income certificate|residence certificate|caste certificate|certificate notice)\b|जन्म प्रमाणपत्र|आय प्रमाणपत्र|निवास प्रमाणपत्र|जाति प्रमाणपत्र|ਜਨਮ ਸਰਟੀਫਿਕੇਟ|ਆਮਦਨ ਸਰਟੀਫਿਕੇਟ|ਰਿਹਾਇਸ਼ ਸਰਟੀਫਿਕੇਟ|ਜਾਤੀ ਸਰਟੀਫਿਕੇਟ/iu },
  { type: "court", pattern: /\b(?:court|summons|hearing|legal notice)\b|अदालत|न्यायालय|अदालती|ਅਦਾਲਤ|ਕਚਹਿਰੀ/iu },
  { type: "land", pattern: /\b(?:land record|registry|property record|mortgage|jamabandi|girdawari|khasra)\b|खसरा|खतौनी|जमाबंदी|गिरदावरी|भूमि अभिलेख|जमीन का रिकॉर्ड|ਜ਼ਮੀਨੀ ਰਿਕਾਰਡ|ਜਮਾਬੰਦੀ|ਗਿਰਦਾਵਰੀ|ਖਸਰਾ|ਰਜਿਸਟਰੀ/iu },
  { type: "electricity", pattern: /\b(?:electricity|electric bill|power bill|electricity board)\b|बिजली|विद्युत|ਬਿਜਲੀ|ਬਿਜਲੀ ਬੋਰਡ/iu },
  { type: "insurance", pattern: /\b(?:insurance|policy|premium|claim)\b|बीमा|पॉलिसी|प्रीमियम|ਦਾਅਵਾ|ਬੀਮਾ|ਪਾਲਿਸੀ/iu },
  { type: "scheme", pattern: /\b(?:scheme notice|government scheme|scheme|benefit notice)\b|योजना|सरकारी योजना|लाभार्थी|ਸਕੀਮ|ਯੋਜਨਾ|ਲਾਭਪਾਤਰੀ/iu },
  { type: "bank", pattern: /\b(?:bank|loan|account statement|bank notice)\b|बैंक|ऋण|खाता विवरण|ਬੈਂਕ|ਕਰਜ਼ਾ|ਖਾਤਾ ਵੇਰਵਾ/iu },
];

const actions = {
  bank: "actionBank",
  mgnrega: "actionMgnrega",
  certificate: "actionCertificate",
  electricity: "actionElectricity",
  insurance: "actionInsurance",
  land: "actionLand",
  scheme: "actionScheme",
  court: "actionCourt",
  unknown: "actionUnknown",
};

function extractDates(text) {
  const dateDigit = "[\\d\\u0966-\\u096F]";
  const dayDigits = `[0-3\\u0966-\\u096F]?${dateDigit}`;
  const yearDigits = `${dateDigit}{4}`;
  const numericDates = text.match(new RegExp(
    `(?:^|[^\\d\\u0966-\\u096F])${dayDigits}[/-][01\\u0966\\u0967]?${dateDigit}[/-]${yearDigits}(?!${dateDigit})`,
    "gu",
  )) ?? [];
  const monthDates = text.match(new RegExp(
    `(?:${dayDigits}\\s+(?:${monthPattern})|(?:${monthPattern})\\s+${dayDigits})(?:,?\\s+${yearDigits})?`,
    "giu",
  )) ?? [];
  return [...new Set([...numericDates, ...monthDates].map((date) => date.trim()))];
}

function extractAmounts(text) {
  const matches = text.match(/(?:₹|Rs\.?|INR)\s*[\d०-९][\d०-९,]*(?:\.\d{1,2})?|\b[\d][\d,]*(?:\.\d{1,2})?\s*(?:rupees?|रुपये|रुपए|ਰੁਪਏ|ਰੁਪੀਏ)\b/giu) ?? [];
  return [...new Set(matches.map((amount) => amount.replace(/\s+/g, " ").trim()))];
}

function findDeadline(text, dates) {
  const deadlineCue = /(?:last\s+date|due(?:\s+date)?|deadline|pay\s+by|by|before|अंतिम तारीख़?|आख़िरी तारीख़?|देय तारीख़?|तक|ਆਖ਼ਰੀ ਤਾਰੀਖ਼?|ਅੰਤਿਮ ਤਾਰੀਖ਼?|ਤੱਕ)/iu;
  const explicitlyMarkedDate = dates.find((date) => {
    const position = text.indexOf(date);
    if (position < 0) return false;
    const context = text.slice(Math.max(0, position - 48), position);
    return deadlineCue.test(context);
  });
  return explicitlyMarkedDate ?? null;
}

export function summarize(text = "") {
  const letterType = letterTypes.find(({ pattern }) => pattern.test(text))?.type ?? null;
  const amounts = extractAmounts(text);
  const dates = extractDates(text);
  const recognized = Boolean(letterType || amounts.length || dates.length);

  return {
    letterType,
    amounts,
    dates,
    whatKey: letterType ? `letterType${letterType[0].toUpperCase()}${letterType.slice(1)}` : "letterTypeUnknown",
    actionKey: actions[letterType ?? "unknown"],
    deadline: findDeadline(text, dates),
    recognized,
  };
}
