const rules = [
  {
    key: "fraudReasonLand",
    pattern: /\b(?:girvi|gahan|registry|mortgage|land\s+(?:mortgage|transfer)|transfer\s+of\s+land|mortgag(?:e|ed|ing)\s+(?:the\s+)?land)\b|गिरवी|गहाण|रजिस्ट्री|ज़मीन.{0,18}(?:गिरवी|हस्तांतरण|बेच)|जमीन.{0,18}(?:गिरवी|हस्तांतरण|बेच)|ਜ਼ਮੀਨ.{0,18}(?:ਗਿਰਵੀ|ਤਬਦੀਲ)|ਰਜਿਸਟਰੀ/iu,
    red: false,
  },
  {
    key: "fraudReasonSignature",
    pattern: /\b(?:sign|signature|thumb\s*print|thumbprint|thumb\s*impression)\b|अंगूठा|हस्ताक्षर|दस्तख़त|ਦਸਤਖ਼ਤ|ਅੰਗੂਠਾ|ਸਾਈਨ/iu,
    red: false,
  },
  {
    key: "fraudReasonFee",
    pattern: /\b(?:advance\s+fee|advance\s+payment|processing\s+fee|service\s+fee)\b|अग्रिम शुल्क|एडवांस फीस|प्रोसेसिंग फीस|प्रोसेसिंग शुल्क|ਪ੍ਰੋਸੈਸਿੰਗ ਫੀਸ|ਪਹਿਲਾਂ ਫੀਸ|ਅਗਾਊਂ ਫੀਸ/iu,
    red: false,
  },
  {
    key: "fraudReasonThreat",
    pattern: /\b(?:arrest|legal\s+action|connection\s+(?:will\s+be\s+)?cut|disconnect(?:ed)?|disconnection)\b|गिरफ्तारी|कानूनी कार्रवाई|कनेक्शन.{0,14}(?:कट|बंद)|ਕਾਨੂੰਨੀ ਕਾਰਵਾਈ|ਗ੍ਰਿਫ਼ਤਾਰ|ਕਨੈਕਸ਼ਨ.{0,14}(?:ਕੱਟ|ਬੰਦ)/iu,
    red: true,
  },
  {
    key: "fraudReasonCredentials",
    pattern: /\b(?:otp|pin|bank\s+details?|account\s+(?:number|details?)|password|cvv)\b|ओटीपी|एकबारगी पासवर्ड|बैंक पिन|खाते का विवरण|बैंक विवरण|बैंक खाता संख्या|ਪਾਸਵਰਡ|ਬੈਂਕ ਪਿੰਨ|ਖਾਤਾ ਨੰਬਰ|ਬੈਂਕ ਵੇਰਵਾ|ਓਟੀਪੀ/iu,
    red: true,
  },
  {
    key: "fraudReasonPersonalPayment",
    pattern: /\b(?:personal|private)\s+(?:bank\s+)?account\b|\bupi\s*(?:id|account)\b|\bupi\s*(?:id\s*)?[:=-]?\s*[a-z0-9._-]{2,}@[a-z0-9._-]{2,}\b|\b[a-z0-9._-]{2,}@(upi|ybl|okaxis|oksbi|okhdfcbank|okicici|paytm|ibl|axl|apl|fbl|airtel|yesbank|jio|sbi)\b|निजी खाते|व्यक्तिगत खाते|निजी यूपीआई|निजी खाते में|निजी यूपीआई.{0,30}[a-z0-9._-]+@[a-z0-9._-]+|ਨਿੱਜੀ ਖਾਤੇ|ਨਿੱਜੀ ਯੂਪੀਆਈ|ਨਿੱਜੀ ਯੂਪੀਆਈ.{0,30}[a-z0-9._-]+@[a-z0-9._-]+/iu,
    red: true,
  },
  {
    key: "fraudReasonUrgency",
    pattern: /\bwithin\s+24\s+hours?\b|24\s+hours?\s+में|२४\s+घंटे|24\s+घंटे|੨੪\s+ਘੰਟੇ|24\s+ਘੰਟਿਆਂ/iu,
    red: false,
  },
];

const reasonSeverity = [
  "fraudReasonCredentials",
  "fraudReasonLand",
  "fraudReasonThreat",
  "fraudReasonPersonalPayment",
  "fraudReasonFee",
  "fraudReasonSignature",
  "fraudReasonUrgency",
];
const reasonSeverityRank = new Map(reasonSeverity.map((reason, index) => [reason, index]));

export function orderFraudReasons(reasons) {
  return reasons
    .map((reason, index) => ({
      reason,
      index,
      rank: reasonSeverityRank.get(reason) ?? Number.MAX_SAFE_INTEGER,
    }))
    .sort((left, right) => left.rank - right.rank || left.index - right.index)
    .map(({ reason }) => reason);
}

export function fraudCheck(text = "") {
  const reasons = orderFraudReasons(
    rules
      .filter(({ pattern }) => pattern.test(text))
      .map(({ key }) => key),
  );
  const level = rules.some(({ key, red }) => red && reasons.includes(key))
    ? "red"
    : reasons.length > 0
      ? "yellow"
      : "green";

  return { level, reasons };
}
