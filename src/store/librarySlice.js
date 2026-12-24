import { createSlice } from "@reduxjs/toolkit";
import { readJSON } from "../lib/storage";

const FAVORITES = "favorites";

// Shape in localStorage, unchanged since the first version: { userLibraries, favoritesItems }.
export const fromSaved = (saved) => ({
  libraries: [
    { id: FAVORITES, type: "system", name: "Favorites", items: saved?.favoritesItems ?? [] },
    ...(saved?.userLibraries ?? []).map((l) => ({ ...l, items: l.items ?? [], type: "user" })),
  ],
});

export const toSaved = ({ libraries }) => ({
  activeLibraryId: FAVORITES,
  favoritesItems: libraries.find((l) => l.id === FAVORITES)?.items ?? [],
  userLibraries: libraries
    .filter((l) => l.type === "user")
    .map(({ id, name, items, createdAt }) => ({ id, name, items, createdAt: createdAt ?? null })),
});

const find = (state, id) => state.libraries.find((l) => l.id === id);

const slice = createSlice({
  name: "libraries",
  initialState: fromSaved(readJSON("libraries", null)),
  reducers: {
    trackToggled(state, { payload: { libraryId = FAVORITES, track } }) {
      const lib = find(state, libraryId);
      if (!lib) return;
      const i = lib.items.findIndex((t) => t.id === track.id);
      if (i === -1) lib.items.push({ ...track, savedAt: new Date().toISOString() });
      else lib.items.splice(i, 1);
    },
    libraryCreated: {
      reducer: (state, { payload }) => {
        state.libraries.push(payload);
      },
      prepare: (name, track) => ({
        payload: { id: `lib-${Date.now()}`, name: name.trim(), items: track ? [track] : [], type: "user", createdAt: Date.now() },
      }),
    },
    libraryRenamed(state, { payload: { id, name } }) {
      const lib = find(state, id);
      if (lib?.type === "user" && name.trim()) lib.name = name.trim();
    },
    libraryDeleted(state, { payload: id }) {
      state.libraries = state.libraries.filter((l) => l.id !== id || l.type === "system");
    },
    librariesReplaced: (_, { payload }) => fromSaved(payload),
  },
});

export const { trackToggled, libraryCreated, libraryRenamed, libraryDeleted, librariesReplaced } = slice.actions;
export default slice.reducer;

export const selectLibraries = (s) => s.libraries.libraries;
export const selectIsFavorite = (s, trackId) =>
  s.libraries.libraries[0].items.some((t) => t.id === trackId);
