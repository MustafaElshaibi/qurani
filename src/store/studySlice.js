import { createSlice } from "@reduxjs/toolkit";
import { addRange, dayOf, nextReview, removeRange } from "../lib/study";
import { readJSON, writeJSON } from "../lib/storage";

// Saved verses, memorization and the reading plan. On the device first; the account follows.
const EMPTY = { notes: {}, memorized: {}, khatma: null, days: {} };

const slice = createSlice({
  name: "study",
  initialState: { ...EMPTY, ...readJSON("study", {}) },
  reducers: {
    verseSaved: {
      reducer: (state, { payload: { verse, note, at } }) => {
        state.notes[verse] = { note: note.trim().slice(0, 2000), at: state.notes[verse]?.at ?? at };
      },
      prepare: (verse, note = "") => ({ payload: { verse, note, at: new Date().toISOString() } }),
    },
    verseRemoved(state, { payload: verse }) {
      delete state.notes[verse];
    },
    versesMemorized(state, { payload: { surah, from, to } }) {
      const now = state.memorized[surah];
      const review = nextReview(0, false, dayOf());
      state.memorized[surah] = { ...(now ?? review), verses: addRange(now?.verses, from, to), ...(now ? { due_on: review.due_on < now.due_on ? review.due_on : now.due_on } : {}) };
    },
    versesForgotten(state, { payload: { surah, from, to } }) {
      const now = state.memorized[surah];
      if (!now) return;
      const verses = removeRange(now.verses, from, to);
      if (verses) now.verses = verses;
      else delete state.memorized[surah];
    },
    surahReviewed(state, { payload: { surah, remembered } }) {
      const now = state.memorized[surah];
      if (now) Object.assign(now, nextReview(now.level, remembered, dayOf()));
    },
    khatmaStarted(state, { payload: { days, page = 0 } }) {
      state.khatma = { started_on: dayOf(), days, page, completed: state.khatma?.completed ?? 0 };
    },
    // Reading on adds to today's count. Going back only corrects the place.
    khatmaMoved(state, { payload: page }) {
      if (!state.khatma) return;
      const read = page - state.khatma.page;
      const today = dayOf();
      const count = Math.max(0, (state.days[today] ?? 0) + read);
      if (count) state.days[today] = Math.min(2000, count);
      else delete state.days[today];
      if (page >= 604 && state.khatma.page < 604) state.khatma.completed += 1;
      if (page < 604 && state.khatma.page >= 604) state.khatma.completed = Math.max(0, state.khatma.completed - 1);
      state.khatma.page = page;
    },
    khatmaEnded(state) {
      state.khatma = null;
    },
    studyReplaced: (_, { payload }) => ({ ...EMPTY, ...payload }),
  },
});

export const {
  verseSaved,
  verseRemoved,
  versesMemorized,
  versesForgotten,
  surahReviewed,
  khatmaStarted,
  khatmaMoved,
  khatmaEnded,
  studyReplaced,
} = slice.actions;
export default slice.reducer;

export const connectStudy = ({ getState, subscribe }) => {
  let last = getState().study;
  subscribe(() => {
    const now = getState().study;
    if (now === last) return;
    last = now;
    writeJSON("study", now);
  });
};
