import { speak, speakTwice } from "./speak.js";

export function confirmHeardValue(value, { languageCode, messages, onEnd, onUnavailable }) {
  const prompt = `${messages.heardValue} ${value}. ${messages.confirmQuestion}`;

  speakTwice(`${messages.heardValue} ${value}`, languageCode, {
    onUnavailable,
    onEnd: () => speak(messages.confirmQuestion, languageCode, {
      onEnd,
      onUnavailable,
    }),
  });

  return prompt;
}
