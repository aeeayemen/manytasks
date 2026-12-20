"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import ar from "@/locales/ar.json";
import en from "@/locales/en.json";

export type Language = "ar" | "en";
export type ThemeMode = "light" | "dark";
export type TranslationDict = typeof ar;

interface PreferencesContextValue {
  lang: Language;
  dir: "rtl" | "ltr";
  t: TranslationDict;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  awarenessMode: boolean;
  toggleAwarenessMode: () => void;
  tourOpen: boolean;
  startTour: () => void;
  closeTour: () => void;
}

const PreferencesContext = createContext<PreferencesContextValue | undefined>(
  undefined
);

const LANG_KEY = "novapay_lang_v1";
const THEME_KEY = "novapay_theme_v1";
const TOUR_DONE_KEY = "novapay_tour_completed_v1";

export function PreferencesProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [lang, setLangState] = useState<Language>("ar");
  const [theme, setThemeState] = useState<ThemeMode>("light");
  const [awarenessMode, setAwarenessMode] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);

  // Auto-detect browser language & system theme on first visit
  useEffect(() => {
    if (typeof window === "undefined") return;

    queueMicrotask(() => {
      const savedLang = window.localStorage.getItem(LANG_KEY) as Language | null;
      if (savedLang === "ar" || savedLang === "en") {
        setLangState(savedLang);
      } else {
        const browserLang = (
          navigator.languages?.[0] ||
          navigator.language ||
          "ar"
        ).toLowerCase();
        setLangState(browserLang.startsWith("ar") ? "ar" : "en");
      }

      const savedTheme = window.localStorage.getItem(
        THEME_KEY
      ) as ThemeMode | null;
      if (savedTheme === "light" || savedTheme === "dark") {
        setThemeState(savedTheme);
      } else {
        const prefersDark = window.matchMedia(
          "(prefers-color-scheme: dark)"
        ).matches;
        setThemeState(prefersDark ? "dark" : "light");
      }

      const tourDone = window.localStorage.getItem(TOUR_DONE_KEY);
      if (!tourDone) {
        // Delay slightly so dashboard renders cleanly before spotlight appears
        setTimeout(() => setTourOpen(true), 600);
      }
    });
  }, []);

  const dir: "rtl" | "ltr" = lang === "ar" ? "rtl" : "ltr";

  // Sync <html dir/lang> and <html class="dark">
  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
  }, [lang, dir]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    if (theme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [theme]);

  const setLang = useCallback((next: Language) => {
    setLangState(next);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(LANG_KEY, next);
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === "ar" ? "en" : "ar");
  }, [lang, setLang]);

  const setTheme = useCallback((next: ThemeMode) => {
    setThemeState(next);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(THEME_KEY, next);
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === "light" ? "dark" : "light");
  }, [theme, setTheme]);

  const toggleAwarenessMode = useCallback(() => {
    setAwarenessMode((prev) => !prev);
  }, []);

  const startTour = useCallback(() => {
    setTourOpen(true);
  }, []);

  const closeTour = useCallback(() => {
    setTourOpen(false);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(TOUR_DONE_KEY, "1");
    }
  }, []);

  const t = useMemo(() => (lang === "ar" ? ar : en), [lang]);

  const value: PreferencesContextValue = {
    lang,
    dir,
    t,
    setLang,
    toggleLang,
    theme,
    setTheme,
    toggleTheme,
    awarenessMode,
    toggleAwarenessMode,
    tourOpen,
    startTour,
    closeTour,
  };

  return (
    <PreferencesContext.Provider value={value}>
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  const ctx = useContext(PreferencesContext);
  if (!ctx) {
    throw new Error("usePreferences must be used within PreferencesProvider");
  }
  return ctx;
}
