import { locales, t, type Locale } from "../i18n.ts";

const storageKey = "eye-sim-locale";
const names: Record<Locale, string> = {
  ru: "Русский",
  en: "English",
  es: "Español",
  fr: "Français",
  de: "Deutsch",
  pt: "Português (BR)",
  zh: "简体中文",
};

export function savedLocale(): Locale {
  const saved = localStorage.getItem(storageKey);
  return locales.find(code => code === saved) ?? "ru";
}

export function languageSelect(current: Locale, onChange: (locale: Locale) => void) {
  const select = document.createElement("select");
  select.id = "language";
  for (const code of locales) {
    const option = new Option(names[code], code);
    option.lang = code;
    select.add(option);
  }
  select.value = current;
  select.setAttribute("aria-label", t(current, "language"));
  select.onchange = () => {
    const next = locales[select.selectedIndex];
    select.setAttribute("aria-label", t(next, "language"));
    localStorage.setItem(storageKey, next);
    onChange(next);
  };
  return select;
}
