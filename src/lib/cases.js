import { getProcedureStepsForAllLanguages } from "./procedures.js";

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
  const isoMatch = normalized.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/u);
  if (isoMatch) {
    [, year, month, day] = isoMatch;
  } else {
    let match = normalized.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/u);
    if (match) {
      [, day, month, year] = match;
    } else {
      match = normalized.match(/^([\p{L}\p{M}]+)\s+(\d{1,2})(?:,?\s+(\d{4}))?$/u);
      if (match) {
        [, month, day, year] = match;
      } else {
        match = normalized.match(/^(\d{1,2})\s+([\p{L}\p{M}]+)(?:,?\s+(\d{4}))?$/u);
        if (match) [, day, month, year] = match;
      }
      if (!match) return Number.POSITIVE_INFINITY;
      month = monthIndex.get(month.toLocaleLowerCase());
      if (month === undefined) return Number.POSITIVE_INFINITY;
      month += 1;
      year ??= String(new Date().getFullYear());
    }
  }

  const timestamp = Date.UTC(Number(year), Number(month) - 1, Number(day));
  const parsed = new Date(timestamp);
  return parsed.getUTCFullYear() === Number(year)
    && parsed.getUTCMonth() === Number(month) - 1
    && parsed.getUTCDate() === Number(day)
    ? timestamp
    : Number.POSITIVE_INFINITY;
}

const caseSummaryByType = {
  land: { whatKey: "letterTypeLand", actionKey: "actionLand" },
  mgnrega: { whatKey: "letterTypeMgnrega", actionKey: "actionMgnrega" },
  scheme: { whatKey: "letterTypeScheme", actionKey: "actionScheme" },
  certificate: { whatKey: "letterTypeCertificate", actionKey: "actionCertificate" },
  bank: { whatKey: "letterTypeBank", actionKey: "actionBank" },
  other: { whatKey: "letterTypeUnknown", actionKey: "actionUnknown" },
};

const manualCaseTypes = new Set(Object.keys(caseSummaryByType));

function caseError(code) {
  const error = new Error(code);
  error.code = code;
  return error;
}

function normalizedDeadline(value) {
  const text = String(value ?? "").trim();
  if (!text) throw caseError("deadline-required");
  const timestamp = deadlineSortValue(text);
  if (!Number.isFinite(timestamp)) throw caseError("deadline-invalid");
  const date = new Date(timestamp);
  const day = String(date.getUTCDate()).padStart(2, "0");
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  return `${day}/${month}/${date.getUTCFullYear()}`;
}

export function createManualCase({
  title,
  documentType,
  deadline,
  notes = "",
} = {}) {
  const normalizedTitle = String(title ?? "").trim();
  if (!normalizedTitle) throw caseError("title-required");
  if (!manualCaseTypes.has(documentType)) throw caseError("document-type-required");

  const normalizedDueDate = normalizedDeadline(deadline);
  const summaryDetails = caseSummaryByType[documentType];

  return {
    title: normalizedTitle,
    documentType,
    deadline: normalizedDueDate,
    notes: String(notes ?? "").trim(),
    summary: {
      ...summaryDetails,
      letterType: documentType === "other" ? null : documentType,
      amounts: [],
      dates: [],
      deadline: normalizedDueDate,
      recognized: documentType !== "other",
    },
    procedureSteps: getProcedureStepsForAllLanguages(documentType),
    demo: false,
  };
}

function dateAfterDays(now, days) {
  const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
  return `${String(date.getDate()).padStart(2, "0")}/${String(date.getMonth() + 1).padStart(2, "0")}/${date.getFullYear()}`;
}

export function createDemoCases({ now = new Date(), titles } = {}) {
  if (!titles?.land || !titles?.mgnrega || !titles?.scheme) {
    throw caseError("demo-titles-required");
  }

  return [
    {
      ...createManualCase({
        title: titles.land,
        documentType: "land",
        deadline: dateAfterDays(now, 12),
      }),
      demo: true,
    },
    {
      ...createManualCase({
        title: titles.mgnrega,
        documentType: "mgnrega",
        deadline: dateAfterDays(now, 3),
      }),
      demo: true,
    },
    {
      ...createManualCase({
        title: titles.scheme,
        documentType: "scheme",
        deadline: dateAfterDays(now, 30),
      }),
      status: "done",
      demo: true,
    },
  ];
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
