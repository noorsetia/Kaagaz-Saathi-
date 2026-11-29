const activeReminders = new Map();
let reminderInterval = null;

export const reminderLeadOptions = [1, 3, 7];

export function parseReminderLeadDays(text) {
  const normalized = text.normalize("NFC").toLocaleLowerCase().trim();
  const numberMatch = normalized.match(/[0-9०-९੦-੯০-৯૦-૯௦-௯]+/u);
  if (numberMatch) {
    const digits = numberMatch[0].replace(/[०-९੦-੯০-৯૦-૯௦-௯]/gu, (digit) => {
      const codePoint = digit.codePointAt(0);
      const starts = [0x0966, 0x0a66, 0x09e6, 0x0ae6, 0x0be6];
      const start = starts.find((candidate) => codePoint >= candidate && codePoint <= candidate + 9);
      return start === undefined ? digit : String(codePoint - start);
    });
    const days = Number(digits);
    return reminderLeadOptions.includes(days) ? days : null;
  }

  const numberWords = new Map([
    ["one", 1], ["एक", 1], ["ਇੱਕ", 1], ["એક", 1], ["এক", 1], ["ஒன்று", 1],
    ["three", 3], ["तीन", 3], ["ਤਿੰਨ", 3], ["ત્રણ", 3], ["তিন", 3], ["மூன்று", 3],
    ["seven", 7], ["सात", 7], ["ਸੱਤ", 7], ["સાત", 7], ["সাত", 7], ["ஏழு", 7],
  ]);
  for (const [word, days] of numberWords) {
    if (normalized.includes(word)) return days;
  }
  return null;
}

export function getReminderTriggerAt(dueDate, daysBefore) {
  if (!reminderLeadOptions.includes(daysBefore)) {
    throw new Error("Reminder lead time must be one, three, or seven days");
  }
  const dueAt = new Date(`${dueDate}T09:00:00+05:30`);
  if (Number.isNaN(dueAt.getTime())) throw new Error("A valid due date is required");
  return new Date(dueAt.getTime() - daysBefore * 24 * 60 * 60 * 1000);
}

function checkDueReminders(now = Date.now()) {
  for (const [id, reminder] of activeReminders) {
    if (reminder.triggerAt.getTime() > now) continue;
    activeReminders.delete(id);
    reminder.onDue();
  }
  if (!activeReminders.size && reminderInterval !== null) {
    clearInterval(reminderInterval);
    reminderInterval = null;
  }
}

export function scheduleReminder(reminder) {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  activeReminders.set(id, { ...reminder, id });
  if (reminderInterval === null) {
    reminderInterval = setInterval(checkDueReminders, 15_000);
  }
  checkDueReminders();
  return id;
}

function escapeIcsText(text) {
  return String(text)
    .replace(/\\/gu, "\\\\")
    .replace(/;/gu, "\\;")
    .replace(/,/gu, "\\,")
    .replace(/\r?\n/gu, "\\n");
}

function formatIcsDate(date) {
  return date.toISOString().replace(/[-:]/gu, "").replace(/\.\d{3}/u, "");
}

function foldIcsLine(line) {
  const chunks = [];
  let chunk = "";
  let byteLength = 0;
  for (const character of line) {
    const characterLength = new TextEncoder().encode(character).length;
    if (byteLength + characterLength > 75) {
      chunks.push(chunk);
      chunk = ` ${character}`;
      byteLength = characterLength + 1;
    } else {
      chunk += character;
      byteLength += characterLength;
    }
  }
  chunks.push(chunk);
  return chunks;
}

export function createIcsContent({ task, triggerAt, dueDate, daysBefore, calendarTitle, description }) {
  const endAt = new Date(triggerAt.getTime() + 15 * 60 * 1000);
  const stamp = formatIcsDate(new Date());
  const uid = `${formatIcsDate(triggerAt)}-${Math.random().toString(36).slice(2)}@kaagaz-saathi`;
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Kaagaz Saathi//Reminders//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${formatIcsDate(triggerAt)}`,
    `DTEND:${formatIcsDate(endAt)}`,
    `SUMMARY:${escapeIcsText(`${calendarTitle}: ${task}`)}`,
    `DESCRIPTION:${escapeIcsText(
      description
        .replace("{task}", task)
        .replace("{date}", dueDate)
        .replace("{days}", String(daysBefore)),
    )}`,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ];
  return lines.flatMap(foldIcsLine).join("\r\n");
}
