const keywords = {
  yes: [
    "yes", "yeah", "yep", "okay", "ok", "sure", "हाँ", "हां", "जी", "ठीक है",
    "ਹਾਂ", "ਹਾਂ ਜੀ", "ਠੀਕ ਹੈ",
    "हो", "होय", "બરાબર", "હા", "ঠিক", "হ্যাঁ", "ஆம்", "சரி",
  ],
  no: [
    "no", "nope", "nah", "नहीं", "ना", "मत", "ਨਹੀਂ", "ਨਾ",
    "नाही", "नको", "ના", "না", "இல்லை", "வேண்டாம்",
  ],
  repeat: [
    "repeat", "again", "say again", "once more", "फिर से", "दोहराओ", "दोबारा",
    "ਮੁੜ", "ਫਿਰ ਤੋਂ", "ਦੁਹਰਾਓ",
    "पुन्हा", "परत", "ફરી", "ફરીથી", "আবার", "மீண்டும்",
  ],
  villager: [
    "villager", "village resident", "resident", "गाँव का निवासी", "गांव का निवासी",
    "ग्रामवासी", "ग्रामीण", "ਪਿੰਡ ਵਾਸੀ", "ਪਿੰਡ ਦਾ ਵਸਨੀਕ",
    "गावकरी", "गावातील रहिवासी", "ગામનો રહેવાસી", "গ্রামবাসী", "கிராமவாசி",
  ],
  sarpanch: [
    "sarpanch", "village head", "सरपंच", "पंचायत प्रधान", "ਸਰਪੰਚ", "ਪਿੰਡ ਦਾ ਸਰਪੰਚ",
    "સરપંચ", "সরপঞ্চ", "পঞ্চায়েত প্রধান", "ஊராட்சித் தலைவர்",
  ],
  letter: [
    "i have a letter", "i have letter", "letter", "paper", "document", "notice",
    "मेरे पास एक चिट्ठी है", "मेरे पास चिट्ठी है", "चिट्ठी", "पत्र", "कागज़",
    "ਦਸਤਾਵੇਜ਼", "ਚਿੱਠੀ", "ਮੇਰੇ ਕੋਲ ਚਿੱਠੀ ਹੈ", "ਕਾਗਜ਼",
    "माझ्याकडे पत्र आहे", "पत्र", "મારી પાસે પત્ર છે", "ચિઠ્ઠી", "আমার একটি চিঠি আছে", "চিঠি",
    "என்னிடம் கடிதம் உள்ளது", "கடிதம்", "தாள்",
  ],
  scan: [
    "scan a letter", "scan letter", "check if a letter is safe", "check a letter", "take a photo of a letter",
    "चिट्ठी स्कैन करें", "कागज़ स्कैन करें", "पत्र स्कैन करें", "चिट्ठी सुरक्षित है या नहीं जांचें",
    "ਚਿੱਠੀ ਸਕੈਨ ਕਰੋ", "ਕਾਗਜ਼ ਸਕੈਨ ਕਰੋ", "ਚਿੱਠੀ ਸੁਰੱਖਿਅਤ ਹੈ ਜਾਂ ਨਹੀਂ ਜਾਂਚੋ",
    "पत्र स्कॅन करा", "कागद तपासा", "पत्र तपासा", "पत्र सुरक्षित आहे का तपासा",
    "ચિઠ્ઠી સ્કેન કરો", "કાગળ સ્કેન કરો", "ચિઠ્ઠી તપાસો", "ચિઠ્ઠી સુરક્ષિત છે કે નહીં તપાસો",
    "চিঠি স্ক্যান করুন", "কাগজ পরীক্ষা করুন", "চিঠি নিরাপদ কি না দেখুন",
    "கடிதத்தை ஸ்கேன் செய்யுங்கள்", "ஆவணத்தைச் சரிபார்க்கவும்", "கடிதத்தைச் சரிபார்க்கவும்", "கடிதம் பாதுகாப்பானதா பாருங்கள்",
  ],
  form: [
    "fill the form", "fill a form", "fill out the form", "help me fill a form",
    "फ़ॉर्म भरें", "फॉर्म भरें", "अर्ज भरा",
    "ਫਾਰਮ ਭਰੋ", "ਅਰਜ਼ੀ ਭਰੋ",
    "अर्ज भरा", "फॉर्म भरा",
    "ફોર્મ ભરો", "અરજી ભરો",
    "ফর্ম পূরণ করুন", "আবেদন পূরণ করুন",
    "படிவத்தை நிரப்பவும்", "விண்ணப்பத்தை நிரப்பவும்",
  ],
  reminder: [
    "remind me", "set a reminder", "add a reminder", "remember this date",
    "मुझे याद दिलाएँ", "याद दिलाएँ", "याद दिलाओ",
    "ਮੈਨੂੰ ਯਾਦ ਦਿਵਾਓ", "ਯਾਦ ਦਿਵਾਓ",
    "मला आठवण करून द्या", "आठवण ठेवा",
    "મને યાદ કરાવો", "યાદ અપાવો",
    "আমাকে মনে করিয়ে দিন", "মনে করিয়ে দিন",
    "எனக்கு நினைவூட்டுங்கள்", "நினைவூட்டலை அமைக்கவும்",
  ],
  help: [
    "help", "i need help", "need help",
    "मदद", "मुझे मदद चाहिए",
    "ਮਦਦ", "ਮੈਨੂੰ ਮਦਦ ਚਾਹੀਦੀ ਹੈ",
    "मदत", "मला मदत हवी आहे",
    "મદદ", "મને મદદ જોઈએ",
    "সাহায্য", "আমার সাহায্য দরকার",
    "உதவி", "எனக்கு உதவி வேண்டும்",
  ],
  pendingWork: [
    "my pending work", "pending work", "my work", "unfinished work", "remaining work",
    "मेरे अधूरे काम", "अधूरा काम", "बाकी काम", "ਮੇਰੇ ਬਾਕੀ ਕੰਮ", "ਬਾਕੀ ਕੰਮ",
    "ਅਧੂਰੇ ਕੰਮ",
    "माझी बाकी कामे", "बाकी काम", "મારું બાકી કામ", "બાકી કામ",
    "আমার বাকি কাজ", "বাকি কাজ", "எனது நிலுவைப் பணிகள்", "நிலுவைப் பணி",
  ],
};

function normalize(text) {
  return text
    .normalize("NFC")
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokens(text) {
  return normalize(text).match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
}

export function levenshtein(left, right) {
  const previous = Array.from({ length: right.length + 1 }, (_, index) => index);

  for (let row = 1; row <= left.length; row += 1) {
    let diagonal = previous[0];
    previous[0] = row;

    for (let column = 1; column <= right.length; column += 1) {
      const above = previous[column];
      const substitutionCost = left[row - 1] === right[column - 1] ? 0 : 1;
      previous[column] = Math.min(
        previous[column] + 1,
        previous[column - 1] + 1,
        diagonal + substitutionCost,
      );
      diagonal = above;
    }
  }

  return previous[right.length];
}

function similarity(left, right) {
  if (!left.length && !right.length) return 1;
  return 1 - levenshtein(left, right) / Math.max(left.length, right.length);
}

function phraseSimilarity(inputTokens, phraseTokens) {
  if (!inputTokens.length || !phraseTokens.length) return 0;
  let best = 0;
  const windowSize = phraseTokens.length;

  for (let start = 0; start <= inputTokens.length - windowSize; start += 1) {
    const candidate = inputTokens.slice(start, start + windowSize).join(" ");
    best = Math.max(best, similarity(candidate, phraseTokens.join(" ")));
  }

  if (windowSize === 1) {
    for (const token of inputTokens) {
      best = Math.max(best, similarity(token, phraseTokens[0]));
    }
  }

  return best;
}

export function matchIntent(transcript) {
  const input = normalize(transcript);
  const inputTokens = tokens(input);
  if (!input) return { intent: null, confidence: 0, matchedPhrase: "" };

  const exactMatches = [];
  for (const [intent, phrases] of Object.entries(keywords)) {
    for (const phrase of phrases) {
      const normalizedPhrase = normalize(phrase);
      const phraseTokens = tokens(normalizedPhrase);
      const hasExactPhrase = input === normalizedPhrase
        || inputTokens.some((_, index) =>
          inputTokens.slice(index, index + phraseTokens.length).join(" ") === normalizedPhrase);

      if (hasExactPhrase) {
        exactMatches.push({
          intent,
          confidence: 1,
          matchedPhrase: phrase,
          specificity: phraseTokens.length,
          priority: intent === "yes" || intent === "no" ? 0 : 1,
        });
      }
    }
  }

  if (exactMatches.length) {
    exactMatches.sort((left, right) =>
      right.specificity - left.specificity || right.priority - left.priority);
    const { intent, confidence, matchedPhrase } = exactMatches[0];
    return { intent, confidence, matchedPhrase };
  }

  let closest = { intent: null, confidence: 0, matchedPhrase: "" };
  for (const [intent, phrases] of Object.entries(keywords)) {
    for (const phrase of phrases) {
      const score = phraseSimilarity(inputTokens, tokens(phrase));
      if (score > closest.confidence) {
        closest = { intent, confidence: score, matchedPhrase: phrase };
      }
    }
  }

  return closest;
}
