import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { strings } from "../i18n/strings.js";
import { answerFollowUp } from "./answers.js";
import {
  createIcsContent,
  getReminderTriggerAt,
  parseReminderLeadDays,
  scheduleReminder,
} from "./reminders.js";
import { createReplyFormPdf } from "./replyFormPdf.js";
import { summarize } from "./summarize.js";

test("follow-up answers use recognized letter facts and official-help fallbacks", () => {
  const t = (key) => strings.en[key];
  const summary = summarize("Bank notice: pay Rs 2,500 by 05/12/2026.");

  assert.match(answerFollowUp("What if I don't have the money?", { summary }, t), /Rs 2,500/u);
  assert.match(answerFollowUp("Where do I go?", { summary }, t), /Bank letter/u);
  assert.match(answerFollowUp("What is the last date?", { summary }, t), /05\/12\/2026/u);
  assert.match(answerFollowUp("What documents do I need?", { summary }, t), /CSC/u);
  assert.doesNotMatch(answerFollowUp("What documents do I need?", { summary }, t), /Aadhaar/u);
  assert.equal(answerFollowUp("What?", { summary }, t), t("answerUnknown"));
});

test("translated quick questions resolve to grounded answers in Hindi and Punjabi", () => {
  const summary = summarize("Bank notice: pay Rs 2,500 by 05/12/2026.");
  for (const locale of ["hi", "pa"]) {
    const t = (key) => strings[locale][key];
    assert.match(answerFollowUp(strings[locale].followUpQuestions[0], { summary }, t), /2,500/u);
    assert.match(answerFollowUp(strings[locale].followUpQuestions[1], { summary }, t), /CSC/u);
    assert.match(answerFollowUp(strings[locale].followUpQuestions[2], { summary }, t), /CSC/u);
    assert.match(answerFollowUp(strings[locale].followUpQuestions[3], { summary }, t), /05\/12\/2026/u);
  }
});

test("a date without a deadline cue is not presented as a last date", () => {
  assert.equal(summarize("Bank statement date 05/12/2026").deadline, null);
});

test("reminder lead times accept localized digits and spoken options", () => {
  for (const [spoken, expected] of [
    ["1", 1], ["३", 3], ["੭", 7], ["one day", 1], ["तीन दिन", 3], ["ਸੱਤ ਦਿਨ", 7],
  ]) {
    assert.equal(parseReminderLeadDays(spoken), expected, spoken);
  }
  assert.equal(parseReminderLeadDays("two days"), null);
});

test("reminder date and ICS event use the selected lead time and escape text", () => {
  const triggerAt = getReminderTriggerAt("2026-04-10", 3);
  assert.equal(triggerAt.toISOString(), "2026-04-07T03:30:00.000Z");
  const content = createIcsContent({
    task: "Pay, bank; letter",
    triggerAt,
    dueDate: "2026-04-10",
    daysBefore: 3,
    calendarTitle: "Task reminder",
    description: "{task} due {date}, in {days} days",
  });
  assert.match(content, /DTSTART:20260407T033000Z/u);
  assert.match(content, /SUMMARY:Task reminder: Pay\\, bank\\; letter/u);
  assert.match(content, /DESCRIPTION:Pay\\, bank\\; letter due 2026-04-10\\, in 3 days/u);
  assert.match(content, /\r\nEND:VCALENDAR\r\n$/u);
});

test("in-memory reminders fire once when already due", () => {
  let remindersFired = 0;
  scheduleReminder({
    task: "Submit the letter",
    triggerAt: new Date(Date.now() - 1000),
    onDue: () => { remindersFired += 1; },
  });
  assert.equal(remindersFired, 1);
});

test("reply PDF embeds all three bundled Unicode fonts", async () => {
  const fontNames = ["NotoSans", "NotoSansDevanagari", "NotoSansGurmukhi"];
  const fonts = Object.fromEntries(await Promise.all(fontNames.map(async (family) => {
    const file = {
      NotoSans: "NotoSans-Regular.ttf",
      NotoSansDevanagari: "NotoSansDevanagari-Regular.ttf",
      NotoSansGurmukhi: "NotoSansGurmukhi-Regular.ttf",
    }[family];
    const bytes = await readFile(new URL(`../../public/fonts/${file}`, import.meta.url));
    return [family, bytes.toString("base64")];
  })));
  const pdf = await createReplyFormPdf({
    values: { name: "रीना ਸਿੰਘ", village: "ਪਿੰਡ ਨੂਰ", amount: "₹ 2,500" },
    language: "hi",
    labels: {
      title: "जवाब का प्रारूप",
      name: "नाम",
      village: "गाँव",
      amount: "रकम",
      reviewNote: "जमा करने से पहले जाँचें।",
    },
    fonts,
  });
  const output = Buffer.from(pdf.output("arraybuffer"));
  assert.equal(output.subarray(0, 5).toString("ascii"), "%PDF-");
  assert.ok(output.length > 10_000);
});
