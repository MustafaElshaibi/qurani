import { createApi, fetchBaseQuery, retry } from "@reduxjs/toolkit/query/react";
import { READING, plainTranslation } from "../lib/quran";
import { writeJSON } from "../lib/storage";
import { publicHeaders, reciterPhoto, restUrl } from "./supabase";

// Phones lose the network for a moment all the time, so a request that never arrived, or that the
// server failed on, is sent once more. An answer such as "not found" is final.
const from = (baseUrl) => {
  const send = fetchBaseQuery({ baseUrl });
  return retry(
    async (...args) => {
      const result = await send(...args);
      const { status } = result.error ?? {};
      if (result.error && status !== "FETCH_ERROR" && !(status >= 500)) retry.fail(result.error, result.meta);
      return result;
    },
    { maxRetries: 1, backoff: () => new Promise((done) => setTimeout(done, 500)) },
  );
};

// The build keeps a copy of the surah names, the Qur'an text and the usual translation beside the
// site itself, which is quicker to reach. Null when there is none, and then the services are asked.
const ownFile = async (path) => {
  if (!import.meta.env.PROD || import.meta.env.SSR) return null;
  try {
    const res = await fetch(`/data/${path}.json`);
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
};
const asOwn = (data) => ({ data, meta: { own: true } });

// The text is corrected at its source from time to time, so once the page is at rest the copy is
// compared with the source, and anything that changed is shown as the source has it.
const checkOwn = async ({ queryFulfilled }, live, show) => {
  const { data, meta } = await queryFulfilled.catch(() => ({}));
  if (!meta?.own) return;
  setTimeout(async () => {
    const now = await live().catch(() => null);
    if (now && JSON.stringify(now) !== JSON.stringify(data)) show(now);
  }, 5000);
};

// mp3quran.net, first generation: every reciter and recording, under the ids that
// saved libraries and shared links already use.
export const quranApi = createApi({
  reducerPath: "quranApi",
  keepUnusedDataFor: 3600,
  refetchOnReconnect: true,
  baseQuery: from("https://mp3quran.net/api/v3"),
  endpoints: (b) => ({
    getAllReciters: b.query({
      query: (lang) => `/reciters?language=${lang}`,
      transformResponse: (r) => r.reciters ?? [],
    }),
    getSuwar: b.query({
      queryFn: async (lang, _api, _extra, request) => {
        const own = await ownFile(`suwar-${lang}`);
        if (own) return asOwn(own);
        const { data, error } = await request(`/suwar?language=${lang}`);
        return error ? { error } : { data: (data.suwar ?? []).map((s) => ({ ...s, name: s.name.trim() })) };
      },
    }),
    getTimingReads: b.query({ query: () => "/ayat_timing/reads" }),
    getTiming: b.query({
      query: ({ surah, read }) => `/ayat_timing?surah=${surah}&read=${read}`,
      transformResponse: (r) => (Array.isArray(r) ? r : []),
    }),
    getLiveTv: b.query({
      query: (lang) => `/live-tv?language=${lang}`,
      transformResponse: (r) => r.livetv ?? [],
    }),
  }),
});

// mp3quran.net, current generation: when each verse and each word is recited.
export const timingApi = createApi({
  reducerPath: "timingApi",
  keepUnusedDataFor: 3600,
  baseQuery: from("https://api.mp3quran.net/v4"),
  endpoints: (b) => ({
    getVerseTimes: b.query({
      query: ({ code, surah }) => `/recitations/${encodeURIComponent(code)}/surahs/${surah}/ayah-timings`,
      transformResponse: (r) => r.data.ayahs.map(([ayah, start_time, end_time]) => ({ ayah, start_time, end_time })),
    }),
    getWordTimes: b.query({
      query: ({ code, surah }) => `/recitations/${encodeURIComponent(code)}/surahs/${surah}/word-timings`,
      transformResponse: (r) =>
        r.data.words.map(([ayah, word, start, end]) => ({ ayah, word, start, end })).sort((x, y) => x.start - y.start),
    }),
  }),
});

// Every recitation is kept on a second server too. Asked for only when the first one fails.
export const spareAddress = async (code, surah) => {
  if (!code) return null;
  const res = await fetch(`https://api.mp3quran.net/v4/recitations/${encodeURIComponent(code)}`);
  if (!res.ok) return null;
  const base = (await res.json()).data?.audio?.base;
  return base ? `${base}${String(surah).padStart(3, "0")}.mp3` : null;
};

// This site's own database: photos of reciters with their credits, which ones to show first, and
// which translations are hidden.
export const HIDDEN_KEY = "hiddenTranslations";
export const siteApi = createApi({
  reducerPath: "siteApi",
  keepUnusedDataFor: 3600,
  baseQuery: from(restUrl ?? "/"),
  tagTypes: ["Reciters", "Translations"],
  endpoints: (b) => ({
    getReciterProfiles: b.query({
      query: () => ({
        url: "/reciter_profiles?select=reciter_id,photo_path,photo_focus,photo_author,photo_license,photo_license_url,photo_source,featured,hidden",
        headers: publicHeaders,
      }),
      transformResponse: (rows) => Object.fromEntries(rows.map((r) => [r.reciter_id, { ...r, photo: reciterPhoto(r.photo_path) }])),
      providesTags: ["Reciters"],
    }),
    // Kept on the device too, so that a hidden translation doesn't flash up before the answer.
    getHiddenTranslations: b.query({
      query: () => ({ url: "/translation_settings?select=translation_id&hidden=is.true", headers: publicHeaders }),
      transformResponse: (rows) => rows.map((r) => `tr:${r.translation_id}`),
      onQueryStarted: (_, { queryFulfilled }) => queryFulfilled.then(({ data }) => writeJSON(HIDDEN_KEY, data), () => {}),
      providesTags: ["Translations"],
    }),
  }),
});

const PEDIA = "https://api.quranpedia.net/v2";
const TAFSIR_BATCH = 50; // the most verses one tafsir request may ask for

export const verse = (v) => ({ key: v.key, surah: v.surah, number: v.ayah, page: v.page, juz: v.juz, sajdah: v.sajdah, text: v.text });
export const meaningsOf = (verses, field, about = {}) => ({
  texts: Object.fromEntries(verses.map((v) => [v.ayah, plainTranslation(v[field]?.[0]?.text)])),
  language: about.language ?? "en",
  direction: about.direction ?? "ltr",
  name: { ar: about.name_ar, eng: about.name_en },
  source: about.source?.name,
});
const liveVerses = async (surah) => {
  const res = await fetch(`${PEDIA}/surahs/${surah}/ayahs`);
  return res.ok ? (await res.json()).data.map(verse) : null;
};
const liveMeanings = async (surah, id) => {
  const res = await fetch(`${PEDIA}/surahs/${surah}/ayahs?translations=${id}`);
  if (!res.ok) return null;
  const { data, meta } = await res.json();
  return meaningsOf(data, "translations", meta?.translations?.[0]);
};

// Qur'an text, translations, tafsir and search: Quranpedia. The Arabic is shown exactly as received.
export const textApi = createApi({
  reducerPath: "textApi",
  keepUnusedDataFor: 3600,
  refetchOnReconnect: true,
  baseQuery: from(PEDIA),
  endpoints: (b) => ({
    // If Quranpedia is out of reach, mp3quran.net has the same text without page numbers.
    getVerses: b.query({
      queryFn: async (surah, _api, _extra, request) => {
        const own = await ownFile(`text/${surah}`);
        if (own) return asOwn(own);
        const main = await request(`/surahs/${surah}/ayahs`);
        if (main.data?.data?.length) return { data: main.data.data.map(verse) };
        const spare = await request(`https://api.mp3quran.net/v4/surahs/${surah}/text`);
        if (!spare.data?.data?.ayahs?.length) return { error: main.error ?? { status: "EMPTY" } };
        return {
          data: spare.data.data.ayahs.map(([number, words]) => ({ key: `${surah}:${number}`, surah, number, text: words.map((w) => w[1]).join(" ") })),
        };
      },
      onQueryStarted: (surah, api) =>
        checkOwn(api, () => liveVerses(surah), (now) => api.dispatch(textApi.util.updateQueryData("getVerses", surah, () => now))),
    }),
    // What each verse means: a translation, or a short tafsir. `reading` is like "tr:1947".
    getMeanings: b.query({
      queryFn: async ({ surah, count, reading }, _api, _extra, request) => {
        const own = reading === READING.saheeh && (await ownFile(`saheeh/${surah}`));
        if (own) return asOwn(own);
        const [kind, id] = reading.split(":");
        const field = kind === "taf" ? "tafsirs" : "translations";
        const starts = kind === "taf" ? Array.from({ length: Math.ceil(count / TAFSIR_BATCH) }, (_, i) => i * TAFSIR_BATCH + 1) : [null];
        const parts = await Promise.all(
          starts.map((n) => request(`/surahs/${surah}/ayahs?${field}=${id}${n ? `&from=${n}&to=${Math.min(n + TAFSIR_BATCH - 1, count)}` : ""}`)),
        );
        const failed = parts.find((p) => p.error);
        if (failed) return { error: failed.error };
        const verses = parts.flatMap((p) => p.data.data);
        return { data: meaningsOf(verses, field, parts[0].data.meta?.[field]?.[0]) };
      },
      onQueryStarted: (ask, api) =>
        checkOwn(api, () => liveMeanings(ask.surah, ask.reading.split(":")[1]), (now) => api.dispatch(textApi.util.updateQueryData("getMeanings", ask, () => now))),
    }),
    getTranslations: b.query({
      query: () => "/translations",
      transformResponse: (r) =>
        (r.data ?? []).map((x) => ({
          reading: `tr:${x.id}`,
          name: { ar: x.name_ar || x.name_en, eng: x.name_en || x.name_ar },
          language: x.language,
          languageName: { ar: x.language_name_native || x.language_name, eng: x.language_name },
          native: x.language_name_native,
          source: x.source?.name ?? null,
        })),
    }),
    searchVerses: b.query({
      query: (q) => `/search?q=${encodeURIComponent(q)}&translation=${READING.saheeh.split(":")[1]}&per_page=8`,
      transformResponse: (r) => ({
        total: r.meta?.total ?? 0,
        inArabic: r.meta?.matched_in !== "translation",
        verses: (r.data ?? []).map((v) => ({ ...verse(v), meaning: plainTranslation(v.translations?.[0]?.text) })),
      }),
    }),
  }),
});

export const {
  useGetAllRecitersQuery,
  useGetSuwarQuery,
  useGetTimingReadsQuery,
  useGetTimingQuery,
  useGetLiveTvQuery,
} = quranApi;
export const { useGetReciterProfilesQuery, useGetHiddenTranslationsQuery } = siteApi;
export const { useGetVerseTimesQuery, useGetWordTimesQuery } = timingApi;
export const { useGetVersesQuery, useGetMeaningsQuery, useGetTranslationsQuery, useSearchVersesQuery } = textApi;
