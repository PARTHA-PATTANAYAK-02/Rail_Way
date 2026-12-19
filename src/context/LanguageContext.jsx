import { createContext, useContext, useState } from "react";

const LanguageContext = createContext({
  lang: "en",
  setLang: () => {},
});

// eslint-disable-next-line react-refresh/only-export-components
export const SUPPORTED_LANGUAGES = [
  { code: "en", label: "EN", name: "English" },
  { code: "bn", label: "বাং", name: "বাংলা" },
  { code: "hi", label: "हि", name: "हिन्दी" },
];

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    try {
      const saved = localStorage.getItem("railpulse_lang");
      if (saved && SUPPORTED_LANGUAGES.some((l) => l.code === saved)) {
        return saved;
      }
    } catch {
      // ignore storage errors
    }
    return "en";
  });

  const setLang = (next) => {
    setLangState(next);
    try {
      localStorage.setItem("railpulse_lang", next);
    } catch {
      // ignore storage errors
    }
  };

  return (
    <LanguageContext.Provider value={{ lang, setLang }}>
      {children}
    </LanguageContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useLanguage() {
  return useContext(LanguageContext);
}
