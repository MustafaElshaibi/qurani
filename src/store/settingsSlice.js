import { createSlice } from "@reduxjs/toolkit";
import { readJSON, readText, writeJSON, writeText } from "../lib/storage";

const saved = readJSON("settings", {});
const deviceLang = () => (navigator.language?.toLowerCase().startsWith("ar") ? "ar" : "eng");

const slice = createSlice({
  name: "settings",
  initialState: {
    lang: ["ar", "eng"].includes(readText("lang")) ? readText("lang") : deviceLang(),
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
    settingsChanged: (state, { payload }) => ({ ...state, ...payload }),
  },
});

export const { settingsChanged } = slice.actions;
export const setLanguage = (lang) => settingsChanged({ lang });
export default slice.reducer;

const dark = window.matchMedia("(prefers-color-scheme: dark)");

export const connectSettings = ({ getState, subscribe }) => {
  let last = null;
  const apply = () => {
    const { settings } = getState();
    if (settings === last) return;
    last = settings;
    const { lang, ...rest } = settings;
    const root = document.documentElement;
    root.lang = lang === "ar" ? "ar" : "en";
    root.dir = lang === "ar" ? "rtl" : "ltr";
    root.dataset.theme = settings.theme === "system" ? (dark.matches ? "dark" : "light") : settings.theme;
    writeText("lang", lang);
    writeJSON("settings", rest);
  };
  apply();
  subscribe(apply);
  dark.addEventListener("change", () => {
    last = null;
    apply();
  });
};
