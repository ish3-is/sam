"use client";

import { useCallback, useSyncExternalStore } from "react";
import messages from "./ar.json";

type Language = "en" | "ar";
type Values = Record<string, string | number>;
const arabic: Record<string, string> = messages;
const key = "forensic-workbench-language";
const changed = "forensic-language-change";
let current: Language | undefined;

function readLanguage(): Language {
  if (current) return current;
  try { return localStorage.getItem(key) === "ar" ? "ar" : "en"; }
  catch { return "en"; }
}

function subscribe(listener: () => void) {
  function onStorage(event: StorageEvent) {
    if (event.key === key || event.key === null) {
      current = undefined;
      listener();
    }
  }
  window.addEventListener(changed, listener);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(changed, listener);
    window.removeEventListener("storage", onStorage);
  };
}

function setLanguage(language: Language) {
  current = language;
  try { localStorage.setItem(key, language); } catch { /* session preference still applies */ }
  window.dispatchEvent(new Event(changed));
}

function translate(language: Language, message: string, values?: Values): string {
  const translated = language === "ar" && Object.hasOwn(arabic, message) ? arabic[message] : message;
  if (!values) return translated;
  return translated.replace(/\{(\w+)\}/g, (match, field: string) => {
    if (!Object.hasOwn(values, field)) return match;
    const value = values[field];
    return language === "ar" ? `\u2068${value}\u2069` : String(value);
  });
}

function serverLanguage(): Language { return "en"; }

export function useLocale() {
  const language = useSyncExternalStore(subscribe, readLanguage, serverLanguage);
  const t = useCallback((message: string, values?: Values) => translate(language, message, values), [language]);
  return {
    language, dir: language === "ar" ? "rtl" : "ltr", setLanguage, t,
  } as const;
}
