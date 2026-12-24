import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { plainTranslation } from "../lib/quran";

// Recitations, reciters, surah names and verse timing: mp3quran.net
export const quranApi = createApi({
  reducerPath: "quranApi",
  keepUnusedDataFor: 3600,
  refetchOnReconnect: true,
  baseQuery: fetchBaseQuery({ baseUrl: "https://mp3quran.net/api/v3" }),
  endpoints: (b) => ({
    getAllReciters: b.query({
      query: (lang) => `/reciters?language=${lang}`,
      transformResponse: (r) => r.reciters ?? [],
    }),
    getSuwar: b.query({
      query: (lang) => `/suwar?language=${lang}`,
      transformResponse: (r) => (r.suwar ?? []).map((s) => ({ ...s, name: s.name.trim() })),
    }),
    getTimingReads: b.query({ query: () => "/ayat_timing/reads" }),
    getTiming: b.query({
      query: ({ surah, read }) => `/ayat_timing?surah=${surah}&read=${read}`,
      transformResponse: (r) => (Array.isArray(r) ? r : []),
    }),
  }),
});

export const SAHEEH_INTERNATIONAL = 20;

// Qur'an text and translation: Quran.com. The Arabic is shown exactly as received.
export const textApi = createApi({
  reducerPath: "textApi",
  keepUnusedDataFor: 3600,
  refetchOnReconnect: true,
  baseQuery: fetchBaseQuery({ baseUrl: "https://api.quran.com/api/v4" }),
  endpoints: (b) => ({
    getVerses: b.query({
      query: (chapter) => `/quran/verses/uthmani?chapter_number=${chapter}`,
      transformResponse: (r) =>
        r.verses.map((v) => ({ key: v.verse_key, number: Number(v.verse_key.split(":")[1]), text: v.text_uthmani })),
    }),
    getTranslation: b.query({
      query: (chapter) => `/quran/translations/${SAHEEH_INTERNATIONAL}?chapter_number=${chapter}`,
      transformResponse: (r) => r.translations.map((t) => plainTranslation(t.text)),
    }),
  }),
});

export const { useGetAllRecitersQuery, useGetSuwarQuery, useGetTimingReadsQuery, useGetTimingQuery } = quranApi;
export const { useGetVersesQuery, useGetTranslationQuery } = textApi;
