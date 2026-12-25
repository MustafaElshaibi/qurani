import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import { RouterProvider, createBrowserRouter } from "react-router-dom";
import "./index.css";
import App from "./App";
import { barePath, inLang, langOf } from "./lib/address";
import { startAds } from "./lib/ads";
import { makeReady } from "./ready";
import { connectStore, createStore } from "./store";
import { earlyLoaded } from "./store/earlySlice";
import { languageShown } from "./store/settingsSlice";

// Earlier versions kept the sign-in token in a readable cookie.
document.cookie = "auth-token=; Max-Age=0; path=/";

const store = connectStore(createStore());
const langNow = () => store.getState().settings.lang;

const place = document.getElementById("root");
const early = document.getElementById("early");
if (early) store.dispatch(earlyLoaded(JSON.parse(early.textContent)));

const root = createRoot(place);
let router;
// App holds the routes itself; this kind of router is what animates the change between them.
const show = () => {
  const lang = langNow();
  router?.dispose();
  router = createBrowserRouter([{ path: "*", element: <App /> }], { basename: inLang("/", lang) });
  root.render(
    <StrictMode>
      <Provider store={store}>
        <RouterProvider key={lang} router={router} />
      </Provider>
    </StrictMode>,
  );
};

const start = () => {
  // Each language has its own addresses. Changing the language moves to the same page under the
  // other address without loading it again, so a recitation keeps playing.
  let lang = langNow();
  store.subscribe(() => {
    if (langNow() === lang) return;
    lang = langNow();
    if (langOf(location.pathname) !== lang)
      history.replaceState(history.state, "", inLang(barePath(location.pathname), lang) + location.search + location.hash);
    show();
  });
  show();
};

// Back and forward can also lead to an address in the other language.
window.addEventListener("popstate", (event) => {
  const lang = langOf(location.pathname);
  if (lang === langNow()) return;
  event.stopImmediatePropagation();
  store.dispatch(languageShown(lang));
});

// A page that came ready-made stays as it is until everything it shows is here again.
const SLOW = 10_000;
if (place.hasChildNodes())
  Promise.race([makeReady(store, barePath(location.pathname)), new Promise((done) => setTimeout(done, SLOW))])
    .catch(() => {})
    .then(start);
else start();

if (import.meta.env.PROD) {
  startAds();
  if ("serviceWorker" in navigator) window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
}
