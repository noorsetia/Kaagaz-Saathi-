export function detectLanguage(text) {
  if (/[\u0a80-\u0aff]/u.test(text)) return "gu";
  if (/[\u0980-\u09ff]/u.test(text)) return "bn";
  if (/[\u0b80-\u0bff]/u.test(text)) return "ta";
  if (/[\u0a00-\u0a7f]/u.test(text)) return "pa";
  // Devanagari is shared by Hindi and Marathi, so spoken-script detection defaults to Hindi.
  if (/[\u0900-\u097f]/u.test(text)) return "hi";
  return "en";
}
