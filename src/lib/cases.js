const monthNames = [
  "january", "february", "march", "april", "may", "june",
  "july", "august", "september", "october", "november", "december",
  "जनवरी", "फरवरी", "मार्च", "अप्रैल", "मई", "जून",
  "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर",
  "ਜਨਵਰੀ", "ਫਰਵਰੀ", "ਮਾਰਚ", "ਅਪ੍ਰੈਲ", "ਮਈ", "ਜੂਨ",
  "ਜੁਲਾਈ", "ਅਗਸਤ", "ਸਤੰਬਰ", "ਅਕਤੂਬਰ", "ਨਵੰਬਰ", "ਦਸੰਬਰ",
];
const monthIndex = new Map(monthNames.map((month, index) => [month, index % 12]));

function normalizeDigits(value) {
  return value.replace(/[०-९੦-੯]/gu, (digit) => {
    const codePoint = digit.codePointAt(0);
    return String(codePoint >= 0x0a66 ? codePoint - 0x0a66 : codePoint - 0x0966);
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
    match = normalized.match(/^(\d{1,2})\s+([\p{L}]+)(?:,?\s+(\d{4}))?$/u);
    if (match) {
      [, day, month, year] = match;
    } else {
      match = normalized.match(/^([\p{L}]+)\s+(\d{1,2})(?:,?\s+(\d{4}))?$/u);
      if (match) [, month, day, year] = match;
    }
    if (!match) return Number.POSITIVE_INFINITY;
    month = monthIndex.get(month);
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
