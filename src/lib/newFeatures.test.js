import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "vitest";
import { strings } from "../i18n/strings.js";
import { answerFollowUp } from "./answers.js";
import {
  createDemoCases,
  createManualCase,
  deadlineSortValue,
  sortCasesByDeadline,
} from "./cases.js";
import { explainOfficialTerms } from "./glossary.js";
import { orderFraudReasons } from "./fraudCheck.js";
import { matchIntent } from "./intent.js";
import { joinSentences } from "./sentences.js";
import {
  createIcsContent,
  getReminderTriggerAt,
  parseReminderLeadDays,
  scheduleReminder,
} from "./reminders.js";
import { createApplicationPdf, createReplyFormPdf } from "./replyFormPdf.js";
import { getProcedure, getProcedureStepsForAllLanguages } from "./procedures.js";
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
    const context = { summary, language: locale };
    assert.match(answerFollowUp(strings[locale].followUpQuestions[0], context, t), /2,500/u);
    assert.doesNotMatch(answerFollowUp(strings[locale].followUpQuestions[1], context, t), /[A-Za-z]/u);
    assert.doesNotMatch(answerFollowUp(strings[locale].followUpQuestions[2], context, t), /[A-Za-z]/u);
    assert.match(answerFollowUp(strings[locale].followUpQuestions[3], context, t), /05\/12\/2026/u);
  }
});

test("a date without a deadline cue is not presented as a last date", () => {
  assert.equal(summarize("Bank statement date 05/12/2026").deadline, null);
});

test("Panchayat procedures include localized, numbered office/document/timing steps", () => {
  for (const type of ["land", "mgnrega", "scheme", "certificate", "bank"]) {
    const stepsByLanguage = getProcedureStepsForAllLanguages(type);
    for (const language of ["hi", "pa", "en", "mr", "gu", "bn", "ta"]) {
      const { steps, note } = getProcedure(type, language);
      assert.equal(steps.length, 3, `${type}/${language}`);
      assert.ok(steps.every((step) => step.office && step.documents && step.timeline));
      assert.ok(note.length > 10);
      assert.deepEqual(steps, stepsByLanguage[language]);
    }
  }
});

test("Panchayat case-management copy is translated in each supported script", () => {
  const keys = [
    "panchayatAddDocument",
    "scanWithCamera",
    "uploadPhoto",
    "trySampleLandRecord",
    "manualCaseHeading",
    "manualCaseTitleLabel",
    "manualCaseTitlePlaceholder",
    "manualCaseVoiceTitle",
    "manualCaseTypeLabel",
    "manualCaseTypePlaceholder",
    "manualCaseDeadlineLabel",
    "manualCaseDeadlineRequired",
    "manualCaseDeadlineInvalid",
    "manualCaseNotesLabel",
    "manualCaseNotesPlaceholder",
    "manualCaseSave",
    "manualCaseTitleRequired",
    "manualCaseTypeRequired",
    "manualCaseOther",
    "loadDemoCases",
    "demoBadge",
    "demoLandCaseTitle",
    "demoMgnregaCaseTitle",
    "demoSchemeCaseTitle",
    "demoCasesLoaded",
    "caseViewSteps",
    "caseHideSteps",
    "caseDraftApplication",
    "removeCase",
    "removeCaseConfirm",
    "removeCaseConfirmYes",
    "removeCaseCancel",
    "caseRemoved",
  ];
  const locales = ["hi", "pa", "en", "mr", "gu", "bn", "ta"];

  for (const locale of locales) {
    for (const key of keys) {
      const value = strings[locale][key];
      assert.equal(typeof value, "string", `${locale}/${key} is missing`);
      assert.ok(value.trim(), `${locale}/${key} is empty`);
      if (locale !== "en") {
        assert.doesNotMatch(value, /[A-Za-z]/u, `${locale}/${key} contains Latin-script copy`);
      }
    }
  }
});

test("sentence joining strips existing terminal punctuation before adding locale punctuation", () => {
  assert.equal(
    joinSentences(["processing fee..", "Check with the bank!"], "."),
    "processing fee. Check with the bank.",
  );
  assert.equal(
    joinSentences(["भुगतान की मांग।", "पहले जाँच लें॥"], "।"),
    "भुगतान की मांग। पहले जाँच लें।",
  );
  assert.equal(
    joinSentences(["ਫੀਸ ਮੰਗੀ ਗਈ।", "", "ਜਾਂਚ ਕਰੋ।"], "।"),
    "ਫੀਸ ਮੰਗੀ ਗਈ। ਜਾਂਚ ਕਰੋ।",
  );
});

test("fraud reasons are ordered by severity and the spoken top three are predictable", () => {
  const ordered = orderFraudReasons([
    "fraudReasonUrgency",
    "fraudReasonFee",
    "unknownReason",
    "fraudReasonSignature",
    "fraudReasonPersonalPayment",
    "fraudReasonThreat",
    "fraudReasonLand",
    "fraudReasonCredentials",
  ]);
  assert.deepEqual(ordered.slice(0, 3), [
    "fraudReasonCredentials",
    "fraudReasonLand",
    "fraudReasonThreat",
  ]);
  assert.deepEqual(ordered.slice(3), [
    "fraudReasonPersonalPayment",
    "fraudReasonFee",
    "fraudReasonSignature",
    "fraudReasonUrgency",
    "unknownReason",
  ]);
});

test("full-list speech prompt is available in all supported locales", () => {
  for (const locale of ["hi", "pa", "en", "mr", "gu", "bn", "ta"]) {
    assert.ok(strings[locale].seeFullListOnScreen, `${locale} translation is missing`);
    if (locale !== "en") {
      assert.doesNotMatch(strings[locale].seeFullListOnScreen, /[A-Za-z]/u, `${locale} translation uses Latin script`);
    }
  }
});

test("glossary adds a localized plain-language explanation after official terms", () => {
  assert.match(explainOfficialTerms("Jamabandi, khasra, girdawari, kist", "en"), /Jamabandi \(a record of land rights and ownership\)/u);
  assert.match(explainOfficialTerms("जमाबंदी और खसरा", "hi"), /जमाबंदी \(ज़मीन के हक़ और मालिकाना जानकारी का रिकॉर्ड\)/u);
  assert.match(explainOfficialTerms("ਜਮਾਬੰਦੀ ਅਤੇ ਖਸਰਾ", "pa"), /ਜਮਾਬੰਦੀ \(ਜ਼ਮੀਨ ਦੇ ਹੱਕਾਂ ਅਤੇ ਮਾਲਕੀ ਦਾ ਰਿਕਾਰਡ\)/u);
});

test("cases sort recognized deadlines before undated cases", () => {
  assert.ok(deadlineSortValue("०५/१२/२०२६") < deadlineSortValue("10/12/2026"));
  assert.ok(deadlineSortValue("2026-12-01") < deadlineSortValue("05/12/2026"));
  assert.ok(deadlineSortValue("৫ ডিসেম্বর ২০২৬") < deadlineSortValue("૨૦/૧૨/૨૦૨૬"));
  const sorted = sortCasesByDeadline([
    { title: "Later", deadline: "10/12/2026" },
    { title: "No date", deadline: null },
    { title: "Sooner", deadline: "०५/१२/२०२६" },
    { title: "ISO date", deadline: "2026-12-01" },
  ]);
  assert.deepEqual(sorted.map(({ title }) => title), ["ISO date", "Sooner", "Later", "No date"]);
});

test("manual case builder validates fields and normalizes HTML dates", () => {
  const manualCase = createManualCase({
    title: "  Repair hand pump  ",
    documentType: "land",
    deadline: "2026-04-15",
    notes: "  Check the village register  ",
  });

  assert.equal(manualCase.title, "Repair hand pump");
  assert.equal(manualCase.documentType, "land");
  assert.equal(manualCase.deadline, "15/04/2026");
  assert.equal(manualCase.notes, "Check the village register");
  assert.equal(manualCase.summary.actionKey, "actionLand");
  assert.equal(manualCase.demo, false);
  assert.throws(
    () => createManualCase({ title: " ", documentType: "bank", deadline: "2026-04-15" }),
    { code: "title-required" },
  );
  assert.throws(
    () => createManualCase({ title: "Missing date", documentType: "bank" }),
    { code: "deadline-required" },
  );
  assert.throws(
    () => createManualCase({ title: "Bad date", documentType: "bank", deadline: "2026-02-31" }),
    { code: "deadline-invalid" },
  );
  assert.throws(
    () => createManualCase({ title: "Bad type", documentType: "unknown", deadline: "2026-04-15" }),
    { code: "document-type-required" },
  );
});

test("demo case builder makes two pending deadlines and one completed case", () => {
  const now = new Date(2026, 0, 20, 12);
  const demos = createDemoCases({
    now,
    titles: { land: "Jamabandi correction", mgnrega: "MGNREGA payment", scheme: "Scheme notice" },
  });
  const expectedInDays = (days) => Date.UTC(2026, 0, 20 + days);

  assert.equal(demos.length, 3);
  assert.ok(demos.every(({ demo }) => demo));
  assert.equal(demos[0].documentType, "land");
  assert.equal(demos[1].documentType, "mgnrega");
  assert.equal(demos[2].status, "done");
  assert.equal(
    deadlineSortValue(demos[0].deadline),
    expectedInDays(12),
  );
  assert.equal(
    deadlineSortValue(demos[1].deadline),
    expectedInDays(3),
  );
});

test("document summaries recognize Panchayat procedure categories", () => {
  assert.equal(summarize("MGNREGA job card payment is pending").letterType, "mgnrega");
  assert.equal(summarize("Jamabandi khasra record").letterType, "land");
  assert.equal(summarize("Income certificate notice").letterType, "certificate");
});

test("the spoken pending-work intent is recognized", () => {
  assert.equal(matchIntent("my pending work").intent, "pendingWork");
  assert.equal(matchIntent("मेरे अधूरे काम").intent, "pendingWork");
  assert.equal(matchIntent("ਮੇਰੇ ਬਾਕੀ ਕੰਮ").intent, "pendingWork");
});

test("the home voice commands are recognized in English and Indian scripts", () => {
  for (const [phrase, expected] of [
    ["scan a letter", "scan"],
    ["fill the form", "form"],
    ["remind me", "reminder"],
    ["help", "help"],
    ["चिट्ठी स्कैन करें", "scan"],
    ["पत्र तपासा", "scan"],
    ["ચિઠ્ઠી તપાસો", "scan"],
    ["கடிதத்தைச் சரிபார்க்கவும்", "scan"],
    ["ਫਾਰਮ ਭਰੋ", "form"],
    ["મને યાદ કરાવો", "reminder"],
    ["সাহায্য", "help"],
    ["எனக்கு உதவி வேண்டும்", "help"],
  ]) {
    assert.equal(matchIntent(phrase).intent, expected);
    assert.ok(matchIntent(phrase).confidence >= 0.72);
  }
});

test("the new home and assistant copy is translated in all supported scripts", () => {
  const keys = [
    "homeGreetingMorning",
    "homeGreetingAfternoon",
    "homeGreetingEvening",
    "homeActionPrompt",
    "homeActionScan",
    "homeActionScanHint",
    "homeActionSafety",
    "homeActionSafetyHint",
    "homeActionForm",
    "homeActionFormHint",
    "homeActionReminder",
    "homeActionReminderHint",
    "shareApp",
    "shareInviteMessage",
    "recentActivityTitle",
    "recentActivityEmpty",
    "recentActivityAmount",
    "recentActivityDeadline",
    "recentActivityMissing",
    "recentActivityOpen",
    "safetyTipsTitle",
    "safetyTips",
    "introTitle",
    "introSteps",
    "introSkip",
    "introNext",
    "introFinish",
    "voiceCommandTitle",
    "voiceCommandPrompt",
    "voiceCommandExamples",
    "voiceCommandStart",
    "voiceCommandFallbackTitle",
    "voiceCommandFallbackHint",
    "voiceCommandUnclear",
    "helpVoiceTitle",
    "helpVoiceText",
    "helpQuestionsTitle",
    "helpQuestions",
    "helpContactsTitle",
    "helpContacts",
    "done",
    "stepDone",
  ];
  const collectStrings = (value) => {
    if (typeof value === "string") return [value];
    if (Array.isArray(value)) return value.flatMap(collectStrings);
    if (value && typeof value === "object") return Object.values(value).flatMap(collectStrings);
    return [];
  };

  for (const locale of ["hi", "pa", "en", "mr", "gu", "bn", "ta"]) {
    for (const key of keys) {
      const copy = collectStrings(strings[locale][key]);
      assert.ok(copy.length, `${locale}/${key} is missing`);
      for (const value of copy) {
        assert.ok(value.trim(), `${locale}/${key} contains empty copy`);
        if (locale !== "en") {
          assert.doesNotMatch(value, /[A-Za-z]/u, `${locale}/${key} contains Latin-script copy`);
        }
      }
    }
  }
});

test("result and case progress labels are translated and document icons use SVG names", () => {
  for (const locale of ["hi", "pa", "en", "mr", "gu", "bn", "ta"]) {
    for (const key of [
      "resultWhy",
      "resultShowAll",
      "resultShowFewer",
      "daysLeftStat",
      "caseProcedureProgress",
    ]) {
      const value = strings[locale][key];
      assert.ok(value, `${locale}/${key} is missing`);
      if (locale !== "en") {
        assert.doesNotMatch(
          value.replace(/\{[^}]+\}/gu, ""),
          /[A-Za-z]/u,
          `${locale}/${key} contains Latin-script copy`,
        );
      }
    }

    assert.equal(strings[locale].documents.find(({ id }) => id === "ration").icon, "grain");
    assert.equal(strings[locale].documents.find(({ id }) => id === "pension").icon, "leader");
  }
});

test("the brand mark has localized alt text and is used by PWA icon assets", async () => {
  for (const locale of ["hi", "pa", "en", "mr", "gu", "bn", "ta"]) {
    assert.ok(strings[locale].brandLogoAlt, `${locale}/brandLogoAlt is missing`);
  }

  const logoMark = await readFile(new URL("../../public/icons/logo-mark.svg", import.meta.url), "utf8");
  const [favicon, icon192, icon512, manifestText] = await Promise.all([
    readFile(new URL("../../public/favicon.svg", import.meta.url), "utf8"),
    readFile(new URL("../../public/icons/icon-192.svg", import.meta.url), "utf8"),
    readFile(new URL("../../public/icons/icon-512.svg", import.meta.url), "utf8"),
    readFile(new URL("../../public/manifest.webmanifest", import.meta.url), "utf8"),
  ]);
  const removeMetadata = (svg) => svg.replace(/<metadata>[\s\S]*<\/metadata>/u, "").trim();

  assert.equal(removeMetadata(favicon), removeMetadata(logoMark));
  assert.equal(icon192, logoMark);
  assert.equal(icon512, logoMark);
  assert.deepEqual(JSON.parse(manifestText).icons.map(({ src, purpose }) => [src, purpose]), [
    ["/icons/icon-192.svg", "any"],
    ["/icons/icon-512.svg", "any"],
  ]);
});

test("reminder lead times accept localized digits and spoken options", () => {
  for (const [spoken, expected] of [
    ["1", 1], ["३", 3], ["੭", 7], ["ત્રણ દિવસ", 3], ["তিন দিন", 3],
    ["ஏழு நாட்கள்", 7], ["one day", 1], ["तीन दिन", 3], ["ਸੱਤ ਦਿਨ", 7],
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

test("reply PDF embeds bundled Unicode fonts for all supported scripts", async () => {
  const fontNames = [
    "NotoSans",
    "NotoSansDevanagari",
    "NotoSansGurmukhi",
    "NotoSansGujarati",
    "NotoSansBengali",
    "NotoSansTamil",
  ];
  const fonts = Object.fromEntries(await Promise.all(fontNames.map(async (family) => {
    const file = {
      NotoSans: "NotoSans-Regular.ttf",
      NotoSansDevanagari: "NotoSansDevanagari-Regular.ttf",
      NotoSansGurmukhi: "NotoSansGurmukhi-Regular.ttf",
      NotoSansGujarati: "NotoSansGujarati-Regular.ttf",
      NotoSansBengali: "NotoSansBengali-Regular.ttf",
      NotoSansTamil: "NotoSansTamil-Regular.ttf",
    }[family];
    const bytes = await readFile(new URL(`../../public/fonts/${file}`, import.meta.url));
    return [family, bytes.toString("base64")];
  })));
  const pdf = await createReplyFormPdf({
    values: { name: "રીના সিং்", village: "ரீனா સિંહ", amount: "₹ 2,500" },
    language: "gu",
    labels: {
      title: "જવાબ ફોર્મ",
      name: "નામ",
      village: "ગામ",
      amount: "રકમ",
      reviewNote: "જમા કરતાં પહેલાં તપાસો.",
    },
    fonts,
  });
  const output = Buffer.from(pdf.output("arraybuffer"));
  assert.equal(output.subarray(0, 5).toString("ascii"), "%PDF-");
  assert.ok(output.length > 10_000);

  const application = await createApplicationPdf({
    values: { villagerName: "রীনা தமிழ்", issue: "விண்ணப்ப விவரம்" },
    language: "bn",
    labels: {
      title: "আবেদনের খসড়া",
      name: "গ্রামবাসীর নাম",
      issue: "সমস্যা",
      reviewNote: "জমা দেওয়ার আগে স্থানীয় অফিসে যাচাই করুন।",
    },
    fonts,
  });
  assert.equal(Buffer.from(application.output("arraybuffer")).subarray(0, 5).toString("ascii"), "%PDF-");
});
