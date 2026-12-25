/* eslint-disable react-refresh/only-export-components */
// What the build uses to write pages out in full. Nothing here reaches a browser.
import { renderToString } from "react-dom/server";
import { Provider } from "react-redux";
import { StaticRouter } from "react-router-dom";
import App from "./App";
import { inLang } from "./lib/address";
import { built } from "./lib/built";
import { WELL_KNOWN, hasSurah } from "./lib/quran";
import { headHtml } from "./lib/seo";
import { firstChoice } from "./hooks/useQuran";
import { makeReady } from "./ready";
import { meaningsOf, quranApi, siteApi, textApi, verse } from "./services/api";
import { publicHeaders, reciterPhoto, restUrl } from "./services/supabase";
import { createStore } from "./store";
import { earlyLoaded } from "./store/earlySlice";
import { languageShown } from "./store/settingsSlice";

export { READING } from "./lib/quran";
export { CONTACT } from "./content/policy";
export { SITE, inLang } from "./lib/address";
export { WELL_KNOWN, createStore, firstChoice, hasSurah, meaningsOf, publicHeaders, quranApi, reciterPhoto, restUrl, siteApi, textApi, verse };

export const render = async (store, { path, lang, early, friday = false }) => {
  store.dispatch(languageShown(lang));
  store.dispatch(earlyLoaded(early ?? { lang: null, reciters: null, profiles: null, count: 0 }));
  await makeReady(store, path);
  Object.assign(built, { page: null, friday });
  const body = renderToString(
    <Provider store={store}>
      <StaticRouter basename={inLang("/", lang)} location={inLang(path, lang)}>
        <App />
      </StaticRouter>
    </Provider>,
  );
  return { body, head: headHtml(built.page) };
};
