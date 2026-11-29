import { createContext, useContext, useMemo, useState } from "react";
import { strings } from "./strings.js";

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState("hi");
  const value = useMemo(() => ({
    language,
    setLanguage,
    t: (key) => strings[language][key] ?? strings.hi[key] ?? key,
  }), [language]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used inside LanguageProvider");
  }
  return context;
}
