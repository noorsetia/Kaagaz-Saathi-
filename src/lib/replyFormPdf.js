const fontFiles = {
  NotoSans: "NotoSans-Regular.ttf",
  NotoSansDevanagari: "NotoSansDevanagari-Regular.ttf",
  NotoSansGurmukhi: "NotoSansGurmukhi-Regular.ttf",
};

function toBase64(bytes) {
  let binary = "";
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  return btoa(binary);
}

export async function loadReplyFormFonts(baseUrl = import.meta.env.BASE_URL) {
  const entries = await Promise.all(Object.entries(fontFiles).map(async ([family, file]) => {
    const response = await fetch(`${baseUrl}fonts/${file}`);
    if (!response.ok) throw new Error(`Could not load PDF font ${file}: ${response.status}`);
    return [family, toBase64(new Uint8Array(await response.arrayBuffer()))];
  }));
  return Object.fromEntries(entries);
}

function fontForText(text, language) {
  if (/[\u0900-\u097f]/u.test(text)) return "NotoSansDevanagari";
  if (/[\u0a00-\u0a7f]/u.test(text)) return "NotoSansGurmukhi";
  return language === "hi"
    ? "NotoSansDevanagari"
    : language === "pa"
      ? "NotoSansGurmukhi"
      : "NotoSans";
}

function addParagraph(doc, text, x, y, maxWidth, language, fontSize = 12) {
  const font = fontForText(text, language);
  doc.setFont(font, "normal");
  doc.setFontSize(fontSize);
  const lines = doc.splitTextToSize(String(text || "—"), maxWidth);
  doc.text(lines, x, y);
  return y + lines.length * (fontSize * 0.55 + 2);
}

export async function createReplyFormPdf({ values, language, labels, fonts }) {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  for (const [family, file] of Object.entries(fontFiles)) {
    pdf.addFileToVFS(file, fonts[family]);
    pdf.addFont(file, family, "normal");
  }

  const margin = 20;
  const width = pdf.internal.pageSize.getWidth() - margin * 2;
  pdf.setTextColor(24, 69, 54);
  let y = 28;
  y = addParagraph(pdf, labels.title, margin, y, width, language, 20);
  y += 6;

  for (const [key, label] of [
    ["name", labels.name],
    ["village", labels.village],
    ["amount", labels.amount],
  ]) {
    y = addParagraph(pdf, label, margin, y, width, language, 12);
    y = addParagraph(pdf, values[key], margin, y, width, language, 16);
    y += 6;
  }

  pdf.setFontSize(10);
  pdf.setTextColor(76, 91, 80);
  addParagraph(pdf, labels.reviewNote, margin, y + 5, width, language, 10);
  return pdf;
}
