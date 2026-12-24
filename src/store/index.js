import { configureStore } from "@reduxjs/toolkit";
import { setupListeners } from "@reduxjs/toolkit/query";
import { quranApi, textApi, timingApi } from "../services/api";
import auth from "./authSlice";
import libraries from "./librarySlice";
import player, { connectPlayer } from "./playerSlice";
import settings, { connectSettings } from "./settingsSlice";
import { connectAccount } from "./accountSync";

export const store = configureStore({
  reducer: {
    [quranApi.reducerPath]: quranApi.reducer,
    [textApi.reducerPath]: textApi.reducer,
    [timingApi.reducerPath]: timingApi.reducer,
    auth,
    libraries,
    player,
    settings,
  },
  middleware: (getDefault) => getDefault({ immutableCheck: false, serializableCheck: false }).concat(quranApi.middleware, textApi.middleware, timingApi.middleware),
});

setupListeners(store.dispatch);
connectSettings(store);
connectPlayer(store);
connectAccount(store);
