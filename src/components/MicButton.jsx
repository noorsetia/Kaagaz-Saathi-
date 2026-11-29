export default function MicButton({ state = "idle", label, onClick, disabled = false }) {
  return (
    <button
      type="button"
      className={`microphone-button mic-button-large mic-${state}`}
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      aria-pressed={state === "listening"}
      aria-busy={state === "processing"}
    >
      <span className="mic-button-icon" aria-hidden="true">{state === "listening" ? "◉" : "🎙️"}</span>
      <span>{label}</span>
      <span className="volume-meter" aria-hidden="true">
        <i /><i /><i /><i /><i />
      </span>
    </button>
  );
}
