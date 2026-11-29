import { useState } from "react";
import { sampleDocuments } from "../lib/documents.js";

const sectionTitles = {
  Welcome: ["आपका स्वागत है", "आपका कौन-सा काम है?"],
  Capture: ["कागज़ समझें", "किस कागज़ के बारे में जानना है?"],
  Result: ["आपका कागज़", "आसान भाषा में समझें"],
  Form: ["फ़ॉर्म भरें", "चलिए, इसे साथ में भरते हैं"],
  Reminder: ["याद दिलाएँ", "ज़रूरी तारीख़ याद रखें"],
  PanchayatMode: ["पंचायत सहायता", "आपके गाँव के लिए मदद"],
};

function PageHeading({ eyebrow, title, description, onSpeak }) {
  return (
    <div className="page-heading">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        {description && <p className="page-description">{description}</p>}
      </div>
      {onSpeak && (
        <button className="listen-button" onClick={onSpeak} aria-label="इस पेज को सुनें">
          <span aria-hidden="true">🔊</span><span>सुनें</span>
        </button>
      )}
    </div>
  );
}

function Welcome({ go, t, speak }) {
  return (
    <>
      <section className="welcome-hero">
        <div className="hero-copy">
          <p className="eyebrow">आपका भरोसेमंद साथी</p>
          <h1>{t.welcomeTitle}</h1>
          <p>{t.welcomeDescription}</p>
          <button className="button button-primary hero-button" onClick={() => go("Capture")}>
            <span aria-hidden="true">🎙️</span> बोलकर पूछें <span aria-hidden="true">→</span>
          </button>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="sun-shape" />
          <div className="paper-shape"><span /><span /><span /></div>
          <div className="hero-stamp">साथी</div>
          <div className="hero-sparkle sparkle-one">✳</div>
          <div className="hero-sparkle sparkle-two">✳</div>
        </div>
      </section>
      <section className="task-section">
        <div className="section-heading">
          <div><p className="eyebrow">आसान और सुरक्षित</p><h2>मैं आपकी क्या मदद करूँ?</h2></div>
          <button className="text-button" onClick={speak}>🔊 सुनें</button>
        </div>
        <div className="task-grid">
          <TaskCard icon="📄" title={t.capture} detail={t.captureDescription} color="peach" onClick={() => go("Capture")} />
          <TaskCard icon="✍️" title={t.form} detail={t.formDescription} color="mint" onClick={() => go("Form")} />
          <TaskCard icon="🔔" title={t.reminder} detail={t.reminderDescription} color="lavender" onClick={() => go("Reminder")} />
          <TaskCard icon="🏡" title={t.panchayat} detail={t.panchayatDescription} color="yellow" onClick={() => go("PanchayatMode")} />
        </div>
      </section>
      <div className="trust-note"><span>🔒</span><p><strong>आपकी जानकारी सुरक्षित है</strong><br />आपका कागज़ आपके पास ही रहता है।</p><span className="trust-arrow">→</span></div>
    </>
  );
}

function TaskCard({ icon, title, detail, color, onClick }) {
  return (
    <button className="task-card" onClick={onClick}>
      <span className={`task-icon ${color}`} aria-hidden="true">{icon}</span>
      <span className="task-card-copy"><strong>{title}</strong><small>{detail}</small></span>
      <span className="card-arrow" aria-hidden="true">↗</span>
    </button>
  );
}

function Capture({ go, speak, listen, listening, speechRecognitionSupported }) {
  const [query, setQuery] = useState("");
  const filtered = sampleDocuments.filter((doc) =>
    `${doc.title} ${doc.englishTitle} ${doc.detail}`.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <>
      <PageHeading eyebrow="कदम १ · अपना कागज़ चुनें" title={sectionTitles.Capture[1]} description="नाम लिखें या नीचे दिए कागज़ों में से चुनें।" onSpeak={() => speak("किस कागज़ के बारे में जानना है? नाम लिखें या दिए गए कागज़ों में से चुनें।")} />
      <div className="search-box"><span aria-hidden="true">⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="कागज़ का नाम लिखें..." aria-label="कागज़ का नाम लिखें" />{speechRecognitionSupported && <button className={listening ? "mic-button is-listening" : "mic-button"} onClick={() => listen(setQuery)} aria-label="बोलकर खोजें">{listening ? "◉" : "🎙️"}</button>}</div>
      <p className="list-label">आम कागज़</p>
      <div className="document-list">{filtered.map((doc) => <button key={doc.id} className="document-card" onClick={() => go("Result", doc)}><span className="document-icon">{doc.icon}</span><span className="document-copy"><strong>{doc.title}</strong><small>{doc.detail}</small></span><span className="document-tag">{doc.tag}</span><span className="card-arrow">→</span></button>)}</div>
      <p className="helper-note">आपका कागज़ यहाँ नहीं है? पंचायत सहायता में पूछें।</p>
    </>
  );
}

function Result({ go, document, speak }) {
  const doc = document || sampleDocuments[0];
  return (
    <>
      <PageHeading eyebrow="आसान भाषा में" title={doc.title} description={doc.englishTitle} onSpeak={() => speak(`${doc.title}. ${doc.detail}. यह किस काम आता है? पात्रता और कागज़ात की जानकारी के लिए अपने नज़दीकी सरकारी केंद्र से पुष्टि करें।`)} />
      <section className="explanation-card"><div className="explanation-title"><span className="big-emoji">{doc.icon}</span><div><span className="status-pill">सरल जानकारी</span><h2>यह क्या है?</h2></div></div><p>{doc.detail}। यह सरकारी सेवा लेने में आपकी मदद करता है।</p><div className="explanation-divider" /><h3>आपको क्या करना होगा?</h3><ul className="check-list"><li><span>१</span><span>अपना पहचान पत्र और ज़रूरी कागज़ साथ रखें।</span></li><li><span>२</span><span>अपने नज़दीकी सरकारी सेवा केंद्र पर जाएँ।</span></li><li><span>३</span><span>फ़ॉर्म जमा करने से पहले जानकारी जाँच लें।</span></li></ul></section>
      <div className="notice-box"><span>💡</span><p><strong>ध्यान दें</strong><br />नियम जगह के अनुसार बदल सकते हैं। सही जानकारी के लिए सरकारी केंद्र से पुष्टि करें।</p></div>
      <button className="button button-primary full-button" onClick={() => go("Form")}>फ़ॉर्म भरने में मदद लें <span>→</span></button>
    </>
  );
}

function Form({ speak }) {
  const [step, setStep] = useState(1);
  const [name, setName] = useState("");
  const [done, setDone] = useState(false);
  const prompts = ["आपका पूरा नाम क्या है?", "आपके गाँव या शहर का नाम क्या है?", "आपका मोबाइल नंबर क्या है?"];
  return (
    <>
      <PageHeading eyebrow="धीरे-धीरे, साथ में" title={sectionTitles.Form[1]} description="यह एक अभ्यास है। असली फ़ॉर्म सरकारी केंद्र से लें।" onSpeak={() => speak(prompts[step - 1])} />
      {done ? <section className="success-card"><span>✅</span><h2>बहुत अच्छा!</h2><p>आपने अभ्यास पूरा कर लिया। असली फ़ॉर्म भरने के लिए अपने नज़दीकी सेवा केंद्र जाएँ।</p><button className="button button-primary" onClick={() => { setDone(false); setStep(1); setName(""); }}>फिर से शुरू करें</button></section> : <section className="form-card"><div className="step-count">कदम {step} / 3</div><div className="progress-track"><span style={{ width: `${(step / 3) * 100}%` }} /></div><label htmlFor="form-answer">{prompts[step - 1]}</label><input id="form-answer" value={name} onChange={(event) => setName(event.target.value)} placeholder={step === 1 ? "यहाँ लिखें..." : "अपना जवाब लिखें..."} /><div className="form-actions"><button className="button button-secondary" disabled={step === 1} onClick={() => setStep(step - 1)}>पीछे</button><button className="button button-primary" onClick={() => step === 3 ? setDone(true) : setStep(step + 1)}>आगे बढ़ें <span>→</span></button></div></section>}
    </>
  );
}

function Reminder({ speak }) {
  const [saved, setSaved] = useState(false);
  return (
    <>
      <PageHeading eyebrow="कोई ज़रूरी तारीख़?" title={sectionTitles.Reminder[1]} description="हम आपके फ़ोन पर तारीख़ याद रखने में मदद करेंगे।" onSpeak={() => speak("कौन-सी तारीख़ याद रखनी है? तारीख़ और काम लिखें, फिर याद दिलाएँ दबाएँ।")} />
      {saved ? <section className="success-card"><span>🔔</span><h2>याद रखने के लिए जोड़ दिया!</h2><p>यह रिमाइंडर इसी डिवाइस पर दिखेगा।</p><button className="button button-secondary" onClick={() => setSaved(false)}>एक और जोड़ें</button></section> : <section className="form-card reminder-form"><label htmlFor="reminder-title">किस बात की याद दिलाएँ?</label><input id="reminder-title" placeholder="जैसे: पेंशन फ़ॉर्म जमा करना" /><label htmlFor="reminder-date">किस तारीख़ को?</label><input id="reminder-date" type="date" /><button className="button button-primary full-button" onClick={() => setSaved(true)}>🔔 याद दिलाएँ</button></section>}
      <p className="helper-note">रिमाइंडर आपके ब्राउज़र में ही रहेगा।</p>
    </>
  );
}

function PanchayatMode({ go, speak }) {
  const items = [["🌾", "राशन और खाद्य मदद", "राशन कार्ड, अनाज और राशन की दुकान"], ["👵", "पेंशन", "बुज़ुर्गों और ज़रूरतमंदों के लिए सहायता"], ["🏠", "आवास", "घर बनाने से जुड़ी सरकारी मदद"], ["💧", "पानी और सफ़ाई", "गाँव की बुनियादी सेवाओं की जानकारी"]];
  return (
    <>
      <PageHeading eyebrow="गाँव के लिए, आसान जानकारी" title={sectionTitles.PanchayatMode[1]} description="किस बारे में जानना चाहते हैं?" onSpeak={() => speak("पंचायत सहायता। राशन, पेंशन, आवास, पानी और सफ़ाई के बारे में आसान जानकारी पाएँ।")} />
      <div className="service-list">{items.map(([icon, title, detail], index) => <button key={title} className="service-card" onClick={() => go("Result", sampleDocuments[index % sampleDocuments.length])}><span className="service-icon">{icon}</span><span className="document-copy"><strong>{title}</strong><small>{detail}</small></span><span className="card-arrow">→</span></button>)}</div>
      <div className="notice-box"><span>🤝</span><p><strong>अपनी पंचायत से पूछें</strong><br />योजना की पात्रता और आवेदन की सही जानकारी पंचायत कार्यालय से ज़रूर लें।</p></div>
    </>
  );
}

export default function ScreenContent({ screen, go, t, speak, listen, listening, speechRecognitionSupported, document }) {
  switch (screen) {
    case "Capture":
      return <Capture go={go} speak={speak} listen={listen} listening={listening} speechRecognitionSupported={speechRecognitionSupported} />;
    case "Result":
      return <Result go={go} document={document} speak={speak} />;
    case "Form":
      return <Form speak={speak} />;
    case "Reminder":
      return <Reminder speak={speak} />;
    case "PanchayatMode":
      return <PanchayatMode go={go} speak={speak} />;
    default:
      return <Welcome go={go} t={t} speak={() => speak(`${t.welcomeTitle}. ${t.welcomeDescription}`)} />;
  }
}
