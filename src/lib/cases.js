const monthNames = [
  "january", "february", "march", "april", "may", "june",
  "july", "august", "september", "october", "november", "december",
  "जनवरी", "फरवरी", "मार्च", "अप्रैल", "मई", "जून",
  "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर",
  "ਜਨਵਰੀ", "ਫਰਵਰੀ", "ਮਾਰਚ", "ਅਪ੍ਰੈਲ", "ਮਈ", "ਜੂਨ",
  "ਜੁਲਾਈ", "ਅਗਸਤ", "ਸਤੰਬਰ", "ਅਕਤੂਬਰ", "ਨਵੰਬਰ", "ਦਸੰਬਰ",
  "জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন",
  "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর",
  "જાન્યુઆરી", "ફેબ્રુઆરી", "માર્ચ", "એપ્રિલ", "મે", "જૂન",
  "જુલાઈ", "ઑગસ્ટ", "સપ્ટેમ્બર", "ઑક્ટોબર", "નવેમ્બર", "ડિસેમ્બર",
  "ஜனவரி", "பிப்ரவரி", "மார்ச்", "ஏப்ரல்", "மே", "ஜூன்",
  "ஜூலை", "ஆகஸ்ட்", "செப்டம்பர்", "அக்டோபர்", "நவம்பர்", "டிசம்பர்",
];
const monthIndex = new Map(monthNames.map((month, index) => [month.toLocaleLowerCase(), index % 12]));

function normalizeDigits(value) {
  return value.replace(/[०-९੦-੯০-৯૦-૯௦-௯]/gu, (digit) => {
    const codePoint = digit.codePointAt(0);
    const starts = [0x0966, 0x0a66, 0x09e6, 0x0ae6, 0x0be6];
    const start = starts.find((candidate) => codePoint >= candidate && codePoint <= candidate + 9);
    return start === undefined ? digit : String(codePoint - start);
  });
}

export function deadlineSortValue(value) {
  if (!value) return Number.POSITIVE_INFINITY;
  const normalized = normalizeDigits(value.normalize("NFC").toLocaleLowerCase()).trim();
  let year;
  let month;
  let day;
  let match = normalized.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/u);
  if (match) {
    [, day, month, year] = match;
  } else {
    match = normalized.match(/^(\d{1,2})\s+([\p{L}\p{M}]+)(?:,?\s+(\d{4}))?$/u);
    if (match) {
      [, day, month, year] = match;
    } else {
      match = normalized.match(/^([\p{L}\p{M}]+)\s+(\d{1,2})(?:,?\s+(\d{4}))?$/u);
      if (match) [, month, day, year] = match;
    }
    if (!match) return Number.POSITIVE_INFINITY;
    month = monthIndex.get(month.toLocaleLowerCase());
    if (month === undefined) return Number.POSITIVE_INFINITY;
    month += 1;
    year ??= String(new Date().getFullYear());
  }

  const timestamp = Date.UTC(Number(year), Number(month) - 1, Number(day));
  const parsed = new Date(timestamp);
  return parsed.getUTCFullYear() === Number(year)
    && parsed.getUTCMonth() === Number(month) - 1
    && parsed.getUTCDate() === Number(day)
    ? timestamp
    : Number.POSITIVE_INFINITY;
}

export function sortCasesByDeadline(cases) {
  return [...cases].sort((left, right) => {
    const leftDeadline = deadlineSortValue(left.deadline);
    const rightDeadline = deadlineSortValue(right.deadline);
    if (leftDeadline !== rightDeadline) {
      if (!Number.isFinite(leftDeadline)) return 1;
      if (!Number.isFinite(rightDeadline)) return -1;
      return leftDeadline - rightDeadline;
    }
    return left.title.localeCompare(right.title);
  });
}
