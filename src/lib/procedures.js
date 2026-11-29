const commonGuidanceNote = {
  hi: "ये सामान्य जानकारी है। नियम और समय जगह के अनुसार बदल सकते हैं; स्थानीय कार्यालय से पुष्टि करें।",
  pa: "ਇਹ ਆਮ ਜਾਣਕਾਰੀ ਹੈ। ਨਿਯਮ ਅਤੇ ਸਮਾਂ ਥਾਂ ਅਨੁਸਾਰ ਬਦਲ ਸਕਦੇ ਹਨ; ਸਥਾਨਕ ਦਫ਼ਤਰ ਤੋਂ ਪੁਸ਼ਟੀ ਕਰੋ।",
  en: "These are general steps. Rules and timing vary by location; confirm with your local office.",
  mr: "ही सामान्य माहिती आहे. स्थानिक कार्यालयात नियम आणि वेळेची खात्री करा.",
  gu: "આ સામાન્ય માહિતી છે. સ્થાનિક કચેરીમાં નિયમો અને સમયની ખાતરી કરો.",
  bn: "এটি সাধারণ তথ্য। স্থানীয় অফিসে নিয়ম ও সময় যাচাই করুন।",
  ta: "இது பொதுவான வழிகாட்டுதல். உள்ளூர் அலுவலகத்தில் விதிகளையும் காலத்தையும் உறுதி செய்யவும்.",
};

const procedures = {
  land: {
    hi: [
      { office: "पटवारी या तहसील के राजस्व काउंटर पर पूछें।", documents: "पुरानी जमाबंदी, खसरा नंबर और पहचान पत्र साथ रखें।", timeline: "अर्जी या प्रति लेने का समय कार्यालय से पूछें।" },
      { office: "पटवारी से खेत और मालिकाना विवरण की जाँच करवाएँ।", documents: "गिरदावरी, रजिस्ट्री या विरासत के कागज़, जो लागू हों, साथ रखें।", timeline: "जाँच में कुछ दिन या अधिक लग सकते हैं।" },
      { office: "रसीद लेकर तहसील से अपडेट या प्रमाणित प्रति लें।", documents: "अर्जी की रसीद और पहचान पत्र साथ रखें।", timeline: "प्रति तैयार होने की तारीख़ स्थानीय कार्यालय बताएगा।" },
    ],
    pa: [
      { office: "ਪਟਵਾਰੀ ਜਾਂ ਤਹਿਸੀਲ ਦੇ ਮਾਲ ਕਾਊਂਟਰ ਤੇ ਪੁੱਛੋ।", documents: "ਪੁਰਾਣੀ ਜਮਾਬੰਦੀ, ਖਸਰਾ ਨੰਬਰ ਅਤੇ ਪਛਾਣ ਪੱਤਰ ਨਾਲ ਰੱਖੋ।", timeline: "ਅਰਜ਼ੀ ਜਾਂ ਨਕਲ ਦਾ ਸਮਾਂ ਦਫ਼ਤਰ ਤੋਂ ਪੁੱਛੋ।" },
      { office: "ਪਟਵਾਰੀ ਤੋਂ ਖੇਤ ਅਤੇ ਮਾਲਕੀ ਦੇ ਵੇਰਵਿਆਂ ਦੀ ਜਾਂਚ ਕਰਵਾਓ।", documents: "ਗਿਰਦਾਵਰੀ, ਰਜਿਸਟਰੀ ਜਾਂ ਵਿਰਾਸਤ ਦੇ ਕਾਗਜ਼, ਜੋ ਲਾਗੂ ਹੋਣ, ਨਾਲ ਰੱਖੋ।", timeline: "ਜਾਂਚ ਵਿੱਚ ਕੁਝ ਦਿਨ ਜਾਂ ਹੋਰ ਸਮਾਂ ਲੱਗ ਸਕਦਾ ਹੈ।" },
      { office: "ਰਸੀਦ ਲੈ ਕੇ ਤਹਿਸੀਲ ਤੋਂ ਸੋਧ ਜਾਂ ਤਸਦੀਕਸ਼ੁਦਾ ਨਕਲ ਲਵੋ।", documents: "ਅਰਜ਼ੀ ਦੀ ਰਸੀਦ ਅਤੇ ਪਛਾਣ ਪੱਤਰ ਨਾਲ ਰੱਖੋ।", timeline: "ਨਕਲ ਮਿਲਣ ਦੀ ਤਾਰੀਖ਼ ਸਥਾਨਕ ਦਫ਼ਤਰ ਦੱਸੇਗਾ।" },
    ],
    en: [
      { office: "Ask at the Patwari or revenue counter at the tehsil.", documents: "Carry the old jamabandi, khasra number, and an identity document.", timeline: "Ask the office how long an application or copy will take." },
      { office: "Ask the Patwari to check the field and ownership details.", documents: "Carry girdawari, registry, or inheritance papers if they apply.", timeline: "Verification may take several days or longer." },
      { office: "Keep the receipt and collect the update or certified copy from the tehsil.", documents: "Carry the application receipt and identity document.", timeline: "The local office will give the collection date." },
    ],
  },
  mgnrega: {
    hi: [
      { office: "ग्राम पंचायत में रोजगार सेवक या सचिव से भुगतान की स्थिति पूछें।", documents: "जॉब कार्ड, काम की तारीख़ें और भुगतान की जानकारी साथ रखें।", timeline: "पहले रिकॉर्ड जाँचने का समय पूछें।" },
      { office: "काम का रिकॉर्ड न मिले तो ब्लॉक के मनरेगा कार्यालय में लिखित शिकायत दें।", documents: "जॉब कार्ड की प्रति, बैंक पासबुक की प्रति और पंचायत की रसीद साथ रखें।", timeline: "रसीद पर जवाब की तारीख़ पूछें।" },
      { office: "शिकायत संख्या से ब्लॉक कार्यालय में स्थिति पूछें।", documents: "शिकायत की रसीद और जॉब कार्ड साथ रखें।", timeline: "जवाब का समय स्थानीय कार्यालय बताएगा।" },
    ],
    pa: [
      { office: "ਗ੍ਰਾਮ ਪੰਚਾਇਤ ਵਿੱਚ ਰੋਜ਼ਗਾਰ ਸੇਵਕ ਜਾਂ ਸਕੱਤਰ ਤੋਂ ਭੁਗਤਾਨ ਦੀ ਸਥਿਤੀ ਪੁੱਛੋ।", documents: "ਜੌਬ ਕਾਰਡ, ਕੰਮ ਦੀਆਂ ਤਾਰੀਖਾਂ ਅਤੇ ਭੁਗਤਾਨ ਦੇ ਵੇਰਵੇ ਨਾਲ ਰੱਖੋ।", timeline: "ਪਹਿਲਾਂ ਰਿਕਾਰਡ ਜਾਂਚਣ ਦਾ ਸਮਾਂ ਪੁੱਛੋ।" },
      { office: "ਕੰਮ ਦਾ ਰਿਕਾਰਡ ਨਾ ਮਿਲੇ ਤਾਂ ਬਲਾਕ ਦੇ ਮਨਰੇਗਾ ਦਫ਼ਤਰ ਵਿੱਚ ਲਿਖਤੀ ਸ਼ਿਕਾਇਤ ਦਿਓ।", documents: "ਜੌਬ ਕਾਰਡ ਦੀ ਕਾਪੀ, ਬੈਂਕ ਪਾਸਬੁੱਕ ਦੀ ਕਾਪੀ ਅਤੇ ਪੰਚਾਇਤ ਦੀ ਰਸੀਦ ਨਾਲ ਰੱਖੋ।", timeline: "ਰਸੀਦ ਤੇ ਜਵਾਬ ਦੀ ਤਾਰੀਖ਼ ਪੁੱਛੋ।" },
      { office: "ਸ਼ਿਕਾਇਤ ਨੰਬਰ ਨਾਲ ਬਲਾਕ ਦਫ਼ਤਰ ਵਿੱਚ ਸਥਿਤੀ ਪੁੱਛੋ।", documents: "ਸ਼ਿਕਾਇਤ ਦੀ ਰਸੀਦ ਅਤੇ ਜੌਬ ਕਾਰਡ ਨਾਲ ਰੱਖੋ।", timeline: "ਜਵਾਬ ਦਾ ਸਮਾਂ ਸਥਾਨਕ ਦਫ਼ਤਰ ਦੱਸੇਗਾ।" },
    ],
    en: [
      { office: "Ask the employment assistant or secretary at the Gram Panchayat about payment status.", documents: "Carry the job card, work dates, and payment details.", timeline: "Ask how long the record check will take." },
      { office: "If work is missing from the record, submit a written complaint at the block MGNREGA office.", documents: "Carry a job card copy, bank passbook copy, and any Panchayat receipt.", timeline: "Ask for a response date on the acknowledgement." },
      { office: "Use the complaint number to check with the block office.", documents: "Carry the complaint receipt and job card.", timeline: "The local office will advise the response time." },
    ],
  },
  scheme: {
    hi: [
      { office: "सूचना लेकर ग्राम पंचायत या योजना के ब्लॉक कार्यालय जाएँ।", documents: "सूचना-पत्र और उसमें माँगे गए पहचान या पात्रता के कागज़ साथ रखें।", timeline: "पहले आवेदन या जवाब की आख़िरी तारीख़ पूछें।" },
      { office: "पात्रता और आवेदन की सूची संबंधित कार्यालय से जाँचें।", documents: "सूचना में बताए गए प्रमाण और उनकी प्रतियाँ साथ रखें।", timeline: "जाँच पूरी होने का समय कार्यालय बताएगा।" },
      { office: "अर्जी जमा करके रसीद या आवेदन नंबर लें।", documents: "जमा किए गए कागज़ों की सूची और रसीद रखें।", timeline: "स्थिति पूछने की तारीख़ रसीद पर लिखवाएँ।" },
    ],
    pa: [
      { office: "ਸੂਚਨਾ ਲੈ ਕੇ ਗ੍ਰਾਮ ਪੰਚਾਇਤ ਜਾਂ ਯੋਜਨਾ ਦੇ ਬਲਾਕ ਦਫ਼ਤਰ ਜਾਓ।", documents: "ਸੂਚਨਾ ਪੱਤਰ ਅਤੇ ਉਸ ਵਿੱਚ ਮੰਗੇ ਪਛਾਣ ਜਾਂ ਯੋਗਤਾ ਦੇ ਕਾਗਜ਼ ਨਾਲ ਰੱਖੋ।", timeline: "ਪਹਿਲਾਂ ਅਰਜ਼ੀ ਜਾਂ ਜਵਾਬ ਦੀ ਆਖ਼ਰੀ ਤਾਰੀਖ਼ ਪੁੱਛੋ।" },
      { office: "ਯੋਗਤਾ ਅਤੇ ਅਰਜ਼ੀ ਦੀ ਸੂਚੀ ਸਬੰਧਤ ਦਫ਼ਤਰ ਤੋਂ ਜਾਂਚੋ।", documents: "ਸੂਚਨਾ ਵਿੱਚ ਦੱਸੇ ਸਬੂਤ ਅਤੇ ਉਹਨਾਂ ਦੀਆਂ ਕਾਪੀਆਂ ਨਾਲ ਰੱਖੋ।", timeline: "ਜਾਂਚ ਪੂਰੀ ਹੋਣ ਦਾ ਸਮਾਂ ਦਫ਼ਤਰ ਦੱਸੇਗਾ।" },
      { office: "ਅਰਜ਼ੀ ਜਮ੍ਹਾਂ ਕਰਕੇ ਰਸੀਦ ਜਾਂ ਅਰਜ਼ੀ ਨੰਬਰ ਲਵੋ।", documents: "ਜਮ੍ਹਾਂ ਕਾਗਜ਼ਾਂ ਦੀ ਸੂਚੀ ਅਤੇ ਰਸੀਦ ਸੰਭਾਲੋ।", timeline: "ਸਥਿਤੀ ਪੁੱਛਣ ਦੀ ਤਾਰੀਖ਼ ਰਸੀਦ ਤੇ ਲਿਖਵਾਓ।" },
    ],
    en: [
      { office: "Take the notice to the Gram Panchayat or the scheme's block office.", documents: "Carry the notice and the identity or eligibility papers it asks for.", timeline: "First confirm the application or response deadline." },
      { office: "Check eligibility and the application list with the relevant office.", documents: "Carry the proofs named in the notice and copies of them.", timeline: "The office can tell you how long verification takes." },
      { office: "Submit the application and ask for a receipt or application number.", documents: "Keep a list of submitted papers and the receipt.", timeline: "Ask when to check the status and note it on the receipt." },
    ],
  },
  certificate: {
    hi: [
      { office: "ग्राम पंचायत, तहसील या सरकारी सेवा केंद्र में सही प्रमाण-पत्र का काउंटर पूछें।", documents: "अर्जी, पहचान-पत्र और पते का प्रमाण साथ रखें।", timeline: "कौन-सा प्रमाण चाहिए और कितना समय लगेगा, पहले पूछें।" },
      { office: "संबंधित अधिकारी से प्रमाणों की सूची की पुष्टि करें।", documents: "जन्म, आय या निवास के प्रमाण केवल वही दें जो कार्यालय माँगे।", timeline: "जाँच में समय स्थानीय नियमों पर निर्भर है।" },
      { office: "रसीद लेकर आवेदन नंबर से स्थिति पूछें।", documents: "अर्जी की रसीद और आवेदन नंबर रखें।", timeline: "जारी होने की तारीख़ कार्यालय से लें।" },
    ],
    pa: [
      { office: "ਗ੍ਰਾਮ ਪੰਚਾਇਤ, ਤਹਿਸੀਲ ਜਾਂ ਸਰਕਾਰੀ ਸੇਵਾ ਕੇਂਦਰ ਵਿੱਚ ਸਹੀ ਸਰਟੀਫਿਕੇਟ ਦਾ ਕਾਊਂਟਰ ਪੁੱਛੋ।", documents: "ਅਰਜ਼ੀ, ਪਛਾਣ ਪੱਤਰ ਅਤੇ ਪਤੇ ਦਾ ਸਬੂਤ ਨਾਲ ਰੱਖੋ।", timeline: "ਕਿਹੜਾ ਸਰਟੀਫਿਕੇਟ ਚਾਹੀਦਾ ਹੈ ਅਤੇ ਕਿੰਨਾ ਸਮਾਂ ਲੱਗੇਗਾ, ਪਹਿਲਾਂ ਪੁੱਛੋ।" },
      { office: "ਸਬੰਧਤ ਅਧਿਕਾਰੀ ਤੋਂ ਸਬੂਤਾਂ ਦੀ ਸੂਚੀ ਪੱਕੀ ਕਰੋ।", documents: "ਜਨਮ, ਆਮਦਨ ਜਾਂ ਰਿਹਾਇਸ਼ ਦੇ ਸਬੂਤ ਸਿਰਫ਼ ਉਹੀ ਦਿਓ ਜੋ ਦਫ਼ਤਰ ਮੰਗੇ।", timeline: "ਜਾਂਚ ਦਾ ਸਮਾਂ ਸਥਾਨਕ ਨਿਯਮਾਂ ਤੇ ਨਿਰਭਰ ਕਰਦਾ ਹੈ।" },
      { office: "ਰਸੀਦ ਲੈ ਕੇ ਅਰਜ਼ੀ ਨੰਬਰ ਨਾਲ ਸਥਿਤੀ ਪੁੱਛੋ।", documents: "ਅਰਜ਼ੀ ਦੀ ਰਸੀਦ ਅਤੇ ਨੰਬਰ ਸੰਭਾਲੋ।", timeline: "ਜਾਰੀ ਹੋਣ ਦੀ ਤਾਰੀਖ਼ ਦਫ਼ਤਰ ਤੋਂ ਲਵੋ।" },
    ],
    en: [
      { office: "Ask for the right certificate counter at the Gram Panchayat, tehsil, or government service centre.", documents: "Carry the application, identity proof, and address proof.", timeline: "First ask which certificate is needed and the expected time." },
      { office: "Confirm the evidence list with the responsible official.", documents: "Give birth, income, or residence proofs only if the office requests them.", timeline: "Verification time depends on local rules." },
      { office: "Keep the receipt and check status using the application number.", documents: "Keep the application receipt and number.", timeline: "Ask the office for the issue date." },
    ],
  },
  bank: {
    hi: [
      { office: "पत्र लेकर बैंक की आधिकारिक शाखा के सेवा काउंटर पर जाएँ।", documents: "पत्र, पासबुक और पहचान-पत्र साथ रखें।", timeline: "काउंटर से जाँच और जवाब की तारीख़ पूछें।" },
      { office: "शाखा प्रबंधक या आधिकारिक शिकायत काउंटर से बात करें।", documents: "खाते के आख़िरी अंक और पत्र की प्रति दें; ओटीपी या पिन कभी न बताएँ।", timeline: "शिकायत नंबर और जवाब की तारीख़ लें।" },
      { office: "रसीद या शिकायत नंबर से बैंक की आधिकारिक हेल्पलाइन पर स्थिति पूछें।", documents: "शिकायत नंबर और पत्र की प्रति रखें।", timeline: "समय बैंक की प्रक्रिया के अनुसार बदलता है।" },
    ],
    pa: [
      { office: "ਪੱਤਰ ਲੈ ਕੇ ਬੈਂਕ ਦੀ ਅਧਿਕਾਰਤ ਸ਼ਾਖਾ ਦੇ ਸੇਵਾ ਕਾਊਂਟਰ ਤੇ ਜਾਓ।", documents: "ਪੱਤਰ, ਪਾਸਬੁੱਕ ਅਤੇ ਪਛਾਣ ਪੱਤਰ ਨਾਲ ਰੱਖੋ।", timeline: "ਕਾਊਂਟਰ ਤੋਂ ਜਾਂਚ ਅਤੇ ਜਵਾਬ ਦੀ ਤਾਰੀਖ਼ ਪੁੱਛੋ।" },
      { office: "ਸ਼ਾਖਾ ਮੈਨੇਜਰ ਜਾਂ ਅਧਿਕਾਰਤ ਸ਼ਿਕਾਇਤ ਕਾਊਂਟਰ ਨਾਲ ਗੱਲ ਕਰੋ।", documents: "ਖਾਤੇ ਦੇ ਆਖ਼ਰੀ ਅੰਕ ਅਤੇ ਪੱਤਰ ਦੀ ਕਾਪੀ ਦਿਓ; ਓਟੀਪੀ ਜਾਂ ਪਿੰਨ ਕਦੇ ਨਾ ਦੱਸੋ।", timeline: "ਸ਼ਿਕਾਇਤ ਨੰਬਰ ਅਤੇ ਜਵਾਬ ਦੀ ਤਾਰੀਖ਼ ਲਵੋ।" },
      { office: "ਰਸੀਦ ਜਾਂ ਸ਼ਿਕਾਇਤ ਨੰਬਰ ਨਾਲ ਬੈਂਕ ਦੀ ਅਧਿਕਾਰਤ ਹੈਲਪਲਾਈਨ ਤੇ ਸਥਿਤੀ ਪੁੱਛੋ।", documents: "ਸ਼ਿਕਾਇਤ ਨੰਬਰ ਅਤੇ ਪੱਤਰ ਦੀ ਕਾਪੀ ਰੱਖੋ।", timeline: "ਸਮਾਂ ਬੈਂਕ ਦੀ ਪ੍ਰਕਿਰਿਆ ਅਨੁਸਾਰ ਬਦਲਦਾ ਹੈ।" },
    ],
    en: [
      { office: "Take the notice to the service counter at the bank's official branch.", documents: "Carry the notice, passbook, and identity document.", timeline: "Ask the counter for the review and response date." },
      { office: "Speak to the branch manager or official complaints desk.", documents: "Share only the account's last digits and a notice copy; never share an OTP or PIN.", timeline: "Get a complaint number and response date." },
      { office: "Use the receipt or complaint number to follow up through the bank's official helpline.", documents: "Keep the complaint number and notice copy.", timeline: "Timing depends on the bank's process." },
    ],
  },
};

export function getProcedure(documentType, language) {
  const type = procedures[documentType] ? documentType : null;
  const procedureLanguage = type && procedures[type][language]
    ? language
    : language === "en" ? "en" : "hi";
  return {
    documentType: type,
    steps: type ? procedures[type][procedureLanguage] : [],
    note: commonGuidanceNote[language] ?? commonGuidanceNote.hi,
  };
}

export function getProcedureStepsForAllLanguages(documentType) {
  return Object.fromEntries(["hi", "pa", "en", "mr", "gu", "bn", "ta"].map((language) => [
    language,
    getProcedure(documentType, language).steps,
  ]));
}
