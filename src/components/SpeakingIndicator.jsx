import Icon from "./ui/Icon.jsx";

function getSentenceAt(text, characterIndex) {
  const sentences = [...text.matchAll(/[^.!?।]+[.!?।]*/gu)];
  const sentence = sentences.find((match) => {
    const start = match.index ?? 0;
    return characterIndex >= start && characterIndex < start + match[0].length;
  }) ?? sentences[0];
  return sentence?.[0]?.trim() ?? text;
}

export default function SpeakingIndicator({
  text,
  characterIndex = 0,
  aboveActionBar = false,
  stopLabel,
  speakingLabel,
  onStop,
}) {
  if (!text) return null;

  return (
    <aside
      className={`speaking-indicator${aboveActionBar ? " speaking-indicator-above-actions" : ""}`}
      role="status"
      aria-live="polite"
    >
      <span className="speaking-icon"><Icon name="speaker" size={22} /></span>
      <p><strong>{speakingLabel}</strong><span>{getSentenceAt(text, characterIndex)}</span></p>
      <button type="button" className="speaking-stop-button" onClick={onStop}>{stopLabel}</button>
    </aside>
  );
}
