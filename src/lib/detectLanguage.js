// Add another Indian language by adding its strings file and locale code, then matching its Unicode script here.
export function detectLanguage(text) {
  if (/[\u0900-\u097f]/u.test(text)) return "hi";
  if (/[\u0a00-\u0a7f]/u.test(text)) return "pa";
  return "en";
}
