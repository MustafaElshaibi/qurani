import { configureStore } from "@reduxjs/toolkit";
import { setupListeners } from "@reduxjs/toolkit/query";
import { quranApi, siteApi, textApi, timingApi } from "../services/api";
import auth from "./authSlice";
import early from "./earlySlice";
import libraries from "./librarySlice";
import player, { connectPlayer } from "./playerSlice";
import settings, { connectSettings } from "./settingsSlice";
import study, { connectStudy } from "./studySlice";
import { connectAccount } from "./accountSync";

export const createStore = () =>
  configureStore({
    reducer: {
      [quranApi.reducerPath]: quranApi.reducer,
      [textApi.reducerPath]: textApi.reducer,
      [timingApi.reducerPath]: timingApi.reducer,
      [siteApi.reducerPath]: siteApi.reducer,
      auth,
      early,
      libraries,
      player,
      settings,
      study,
    },
    middleware: (getDefault) => getDefault({ immutableCheck: false, serializableCheck: false }).concat(quranApi.middleware, textApi.middleware, timingApi.middleware, siteApi.middleware),
  });

// Ties the store to this browser: saved data, the player, the account.
export const connectStore = (store) => {
  setupListeners(store.dispatch);
  connectSettings(store);
  connectPlayer(store);
  connectStudy(store);
  connectAccount(store);
  return store;
};
