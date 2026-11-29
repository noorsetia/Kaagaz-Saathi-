const barOffsets = [0.2, 0.45, 0.72, 0.35, 0.9, 0.56, 0.28, 0.78, 0.42, 0.95, 0.3, 0.62, 0.38, 0.82, 0.24];

export default function VoiceActivity({
  listening,
  level = 0,
  levelAvailable = false,
  transcript = "",
  hint,
}) {
  if (!listening && !transcript) return null;

  return (
    <div className={`voice-activity${listening ? " is-listening" : ""}${levelAvailable ? " has-level" : ""}`}>
      {listening && (
        <div className="live-waveform" role="img" aria-label={hint}>
          {barOffsets.map((offset, index) => {
            const height = levelAvailable
              ? 5 + Math.round(level * offset * 31)
              : 6 + Math.round(offset * 13);
            return (
              <i
                key={index}
                style={{
                  height: `${height}px`,
                  animationDelay: `${index * 35}ms`,
                }}
              />
            );
          })}
        </div>
      )}
      <p className="interim-transcript" aria-live="polite">
        {transcript || (listening ? hint : "")}
      </p>
    </div>
  );
}
