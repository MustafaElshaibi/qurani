import { READING, offeredReading } from "./lib/quran";
import { readJSON } from "./lib/storage";
import { DeleteAccount, Home, Live, Privacy, Reciter, Reciters, Surah, Surahs } from "./pages";
import { HIDDEN_KEY, quranApi, siteApi, textApi } from "./services/api";

// The pages that the build writes out in full, and what each one shows first. In the browser the
// same things are fetched before React takes over, so nothing on the page goes blank meanwhile.
const names = (lang) => [quranApi.endpoints.getSuwar.initiate(lang), quranApi.endpoints.getSuwar.initiate("ar")];
const surahText = (surah) => async (dispatch, getState) => {
  dispatch(textApi.endpoints.getVerses.initiate(1)); // for the basmalah
  const { data: verses } = await dispatch(textApi.endpoints.getVerses.initiate(surah));
  const { lang, reading: chosen, layout } = getState().settings;
  const hidden = siteApi.endpoints.getHiddenTranslations.select()(getState()).data ?? readJSON(HIDDEN_KEY, []);
  const reading = offeredReading(chosen, lang, hidden);
  const shown = (layout ?? (lang === "ar" ? "pages" : "verses")) === "verses" && reading !== READING.none;
  if (verses && shown) await dispatch(textApi.endpoints.getMeanings.initiate({ surah, count: verses.length, reading }));
};

const PAGES = [
  [/^\/$/, Home, names],
  [/^\/chapters$/, Surahs, names],
  [/^\/surah\/(\d+)$/, Surah, (lang, id) => [...names(lang), surahText(Number(id))]],
  [/^\/reciters$/, Reciters, (lang) => [quranApi.endpoints.getAllReciters.initiate(lang)]],
  [/^\/reciter\/\d+$/, Reciter, names],
  [/^\/live$/, Live, () => []],
  [/^\/privacy$/, Privacy, () => []],
  [/^\/delete-account$/, DeleteAccount, () => []],
];

export const makeReady = async (store, path) => {
  for (const [address, Page, data] of PAGES) {
    const found = address.exec(path);
    if (found) return Promise.all([Page.load(), ...data(store.getState().settings.lang, found[1]).map((ask) => store.dispatch(ask))]);
  }
};
