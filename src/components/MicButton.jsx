import Button from "./ui/Button.jsx";
import Icon from "./ui/Icon.jsx";

export default function MicButton({
  state = "idle",
  label,
  onClick,
  disabled = false,
  audioLevel = 0,
  audioLevelAvailable = false,
}) {
  return (
    <Button
      variant="primary"
      size="hero"
      type="button"
      className={`microphone-button mic-button-large mic-${state}${audioLevelAvailable ? " has-audio-level" : ""}`}
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      aria-pressed={state === "listening"}
      aria-busy={state === "processing"}
      style={{ "--voice-level": audioLevelAvailable ? audioLevel : 0 }}
    >
      <span className="mic-button-icon"><Icon name="mic" size={30} /></span>
      <span>{label}</span>
      <span className="volume-meter" aria-hidden="true">
        <i /><i /><i /><i /><i />
      </span>
    </Button>
  );
}
