const englishMonths = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const monthNamesByLanguage = {
  en: englishMonths,
  hi: [
    "जनवरी", "फ़रवरी", "मार्च", "अप्रैल", "मई", "जून",
    "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर",
  ],
  pa: [
    "ਜਨਵਰੀ", "ਫ਼ਰਵਰੀ", "ਮਾਰਚ", "ਅਪ੍ਰੈਲ", "ਮਈ", "ਜੂਨ",
    "ਜੁਲਾਈ", "ਅਗਸਤ", "ਸਤੰਬਰ", "ਅਕਤੂਬਰ", "ਨਵੰਬਰ", "ਦਸੰਬਰ",
  ],
};

const monthAliases = {
  hi: { फरवरी: 1, सितम्बर: 8, दिसम्बर: 11 },
  pa: { ਫਰਵਰੀ: 1 },
};

function formatDigits(value, language) {
  if (language === "hi") {
    return value.replace(/[੦-੯]/gu, (digit) =>
      String.fromCodePoint(0x0966 + digit.codePointAt(0) - 0x0a66));
  }
  if (language === "pa") {
    return value.replace(/[०-९]/gu, (digit) =>
      String.fromCodePoint(0x0a66 + digit.codePointAt(0) - 0x0966));
  }
  if (language === "en") {
    return value.replace(/[०-९੦-੯]/gu, (digit) => {
      const codePoint = digit.codePointAt(0);
      return String(codePoint - (codePoint >= 0x0a66 ? 0x0a66 : 0x0966));
    });
  }
  return value;
}

export function formatAmount(amount, language, currencyRupees) {
  if (language === "en") return amount;

  return amount
    .replace(/^\s*(?:Rs\.?|INR)\s*/iu, "₹ ")
    .replace(/\s*rupees?\s*$/iu, ` ${currencyRupees}`);
}

export function formatDate(date, language, localizedMonths) {
  const monthIndexes = new Map();
  for (const [sourceLanguage, monthNames] of Object.entries(monthNamesByLanguage)) {
    monthNames.forEach((month, index) => {
      monthIndexes.set(month.toLocaleLowerCase(), index);
    });
    for (const [alias, index] of Object.entries(monthAliases[sourceLanguage] ?? {})) {
      monthIndexes.set(alias.toLocaleLowerCase(), index);
    }
  }

  const monthPattern = [...monthIndexes.keys()]
    .sort((left, right) => right.length - left.length)
    .map((month) => month.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&"))
    .join("|");
  if (!monthPattern) return date;

  const sourcePattern = new RegExp(
    `(?<![\\p{L}\\p{M}])(?:${monthPattern})(?![\\p{L}\\p{M}])`,
    "giu",
  );
  const localizedDate = date.replace(sourcePattern, (month) => {
    const index = monthIndexes.get(month.toLocaleLowerCase());
    return localizedMonths[index] ?? month;
  });
  return formatDigits(localizedDate, language);
}
