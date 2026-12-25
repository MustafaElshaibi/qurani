import { createSlice } from "@reduxjs/toolkit";

// The few reciters a page shows first. The build puts them in the page itself, so they stand
// there before the full list of reciters has arrived.
const slice = createSlice({
  name: "early",
  initialState: { lang: null, reciters: null, profiles: null, count: 0 },
  reducers: { earlyLoaded: (_, { payload }) => payload },
});
export const { earlyLoaded } = slice.actions;
export default slice.reducer;
