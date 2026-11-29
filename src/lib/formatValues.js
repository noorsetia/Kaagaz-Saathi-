const englishMonths = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export function formatAmount(amount, language, currencyRupees) {
  if (language === "en") return amount;

  return amount
    .replace(/^\s*(?:Rs\.?|INR)\s*/iu, "₹ ")
    .replace(/\s*rupees?\s*$/iu, ` ${currencyRupees}`);
}

export function formatDate(date, language, localizedMonths) {
  if (language === "en") return date;

  const monthByEnglishName = new Map(
    englishMonths.map((month, index) => [month.toLocaleLowerCase(), localizedMonths[index]]),
  );
  return date.replace(/\b(?:January|February|March|April|May|June|July|August|September|October|November|December)\b/giu, (month) =>
    monthByEnglishName.get(month.toLocaleLowerCase()) ?? month);
}
