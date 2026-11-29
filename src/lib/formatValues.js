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
  mr: [
    "जानेवारी", "फेब्रुवारी", "मार्च", "एप्रिल", "मे", "जून",
    "जुलै", "ऑगस्ट", "सप्टेंबर", "ऑक्टोबर", "नोव्हेंबर", "डिसेंबर",
  ],
  gu: [
    "જાન્યુઆરી", "ફેબ્રુઆરી", "માર્ચ", "એપ્રિલ", "મે", "જૂન",
    "જુલાઈ", "ઑગસ્ટ", "સપ્ટેમ્બર", "ઑક્ટોબર", "નવેમ્બર", "ડિસેમ્બર",
  ],
  bn: [
    "জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন",
    "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর",
  ],
  ta: [
    "ஜனவரி", "பிப்ரவரி", "மார்ச்", "ஏப்ரல்", "மே", "ஜூன்",
    "ஜூலை", "ஆகஸ்ட்", "செப்டம்பர்", "அக்டோபர்", "நவம்பர்", "டிசம்பர்",
  ],
};

const monthAliases = {
  hi: { फरवरी: 1, सितम्बर: 8, दिसम्बर: 11 },
  pa: { ਫਰਵਰੀ: 1 },
};

function formatDigits(value, language) {
  const starts = [0x0966, 0x0a66, 0x09e6, 0x0ae6, 0x0be6];
  const targetStart = {
    hi: 0x0966,
    mr: 0x0966,
    pa: 0x0a66,
    bn: 0x09e6,
    gu: 0x0ae6,
    ta: 0x0be6,
  }[language];
  return value.replace(/[०-९੦-੯০-৯૦-૯௦-௯]/gu, (digit) => {
    const codePoint = digit.codePointAt(0);
    const sourceStart = starts.find((start) => codePoint >= start && codePoint <= start + 9);
    if (sourceStart === undefined) return digit;
    return targetStart === undefined
      ? String(codePoint - sourceStart)
      : String.fromCodePoint(targetStart + codePoint - sourceStart);
  });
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

export function getDaysUntilDate(dateValue, now = new Date()) {
  if (!dateValue) return null;
  const normalized = formatDigits(String(dateValue), "en");
  const monthIndexes = new Map();
  for (const [sourceLanguage, monthNames] of Object.entries(monthNamesByLanguage)) {
    monthNames.forEach((month, index) => monthIndexes.set(month.toLocaleLowerCase(), index));
    for (const [alias, index] of Object.entries(monthAliases[sourceLanguage] ?? {})) {
      monthIndexes.set(alias.toLocaleLowerCase(), index);
    }
  }
  const monthPattern = [...monthIndexes.keys()]
    .sort((left, right) => right.length - left.length)
    .map((monthName) => monthName.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&"))
    .join("|");

  let day;
  let month;
  let year;
  const numericDate = normalized.match(/(?:^|\D)(\d{1,2})[/-](\d{1,2})[/-](\d{4})(?!\d)/u);
  if (numericDate) {
    [, day, month, year] = numericDate;
    month = Number(month) - 1;
  } else {
    const wordDate = normalized.match(new RegExp(
      `(?:(\\d{1,2})\\s+(${monthPattern})|(${monthPattern})\\s+(\\d{1,2}))(?:,?\\s+(\\d{4}))?`,
      "iu",
    ));
    if (!wordDate) return null;
    if (wordDate[1]) {
      day = wordDate[1];
      month = monthIndexes.get(wordDate[2].toLocaleLowerCase());
    } else {
      month = monthIndexes.get(wordDate[3].toLocaleLowerCase());
      day = wordDate[4];
    }
    if (month === undefined) return null;
    year = wordDate[5] ?? String(now.getFullYear());
  }

  const target = new Date(Date.UTC(Number(year), Number(month), Number(day)));
  if (
    target.getUTCFullYear() !== Number(year)
    || target.getUTCMonth() !== Number(month)
    || target.getUTCDate() !== Number(day)
  ) return null;

  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target.getTime() - today) / 86_400_000);
}
