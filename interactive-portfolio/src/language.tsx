import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type Language = "en" | "zh";
type Copy = (english: string, chinese: string) => string;
const key = "liang-portfolio-language";
const LanguageContext = createContext<{ language: Language; t: Copy; toggle: () => void } | null>(null);

function initialLanguage(): Language {
  try {
    const saved = localStorage.getItem(key);
    if (saved === "en" || saved === "zh") return saved;
  } catch {
    // Preferences may be unavailable in private or embedded browsers.
  }
  return navigator.language.toLowerCase().startsWith("zh") ? "zh" : "en";
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState(initialLanguage);
  useEffect(() => {
    document.documentElement.lang = language === "zh" ? "zh-CN" : "en";
    try {
      localStorage.setItem(key, language);
    } catch {
      // The in-memory selection still works.
    }
  }, [language]);
  return (
    <LanguageContext.Provider value={{
      language,
      t: (english, chinese) => language === "zh" ? chinese : english,
      toggle: () => setLanguage(current => current === "zh" ? "en" : "zh"),
    }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const value = useContext(LanguageContext);
  if (!value) throw new Error("LanguageProvider is required");
  return value;
}

export function LanguageSwitch() {
  const { language, toggle, t } = useLanguage();
  return (
    <button
      type="button"
      className="language-switch"
      lang={language === "zh" ? "en" : "zh-CN"}
      aria-label={t("切换至中文版", "Switch to English")}
      onClick={toggle}
    >
      {t("中文", "EN")}
    </button>
  );
}
