import { createSlice } from "@reduxjs/toolkit";
import { langOf } from "../lib/address";
import { readJSON, readText, writeJSON, writeText } from "../lib/storage";

const saved = readJSON("settings", {});
const deviceLang = () => (navigator.language?.toLowerCase().startsWith("ar") ? "ar" : "eng");
const here = () => (typeof location === "undefined" ? "/" : location.pathname);

const slice = createSlice({
  name: "settings",
  initialState: {
    lang: langOf(here()), // the language on show, which the address decides
    chosenLang: ["ar", "eng"].includes(readText("lang")) ? readText("lang") : deviceLang(), // the one this person picked
    theme: saved.theme ?? "system", // system | light | dark
    verseSize: saved.verseSize ?? 36, // px
    reading: saved.reading ?? null, // what stands under each verse; null follows the language
    layout: saved.layout ?? null, // verses | pages; null follows the language
    autoplay: saved.autoplay ?? true,
    rate: saved.rate ?? 1, // speed of recitation
    reciter: saved.reciter ?? null, // { reciterId, moshafId } last chosen
    lastRead: saved.lastRead ?? null, // { surah, verse }
  },
  reducers: {
    settingsChanged: (state, { payload }) => ({ ...state, ...payload, ...(payload.lang && { chosenLang: payload.lang }) }),
    // Opening a page in the other language shows it, but isn't a choice for next time.
    languageShown: (state, { payload }) => ({ ...state, lang: payload }),
  },
});

export const { languageShown, settingsChanged } = slice.actions;
export const setLanguage = (lang) => settingsChanged({ lang });
export default slice.reducer;

export const connectSettings = ({ getState, subscribe }) => {
  const dark = window.matchMedia("(prefers-color-scheme: dark)");
  let last = null;
  const apply = () => {
    const { settings } = getState();
    if (settings === last) return;
    last = settings;
    const { lang, chosenLang, ...rest } = settings;
    const root = document.documentElement;
    root.lang = lang === "ar" ? "ar" : "en";
    root.dir = lang === "ar" ? "rtl" : "ltr";
    root.dataset.theme = settings.theme === "system" ? (dark.matches ? "dark" : "light") : settings.theme;
    writeText("lang", chosenLang);
    writeJSON("settings", rest);
  };
  apply();
  subscribe(apply);
  dark.addEventListener("change", () => {
    last = null;
    apply();
  });
};
