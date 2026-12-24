import { accountsEnabled, loadDb } from "./firebase";
import { readJSON, writeJSON } from "../lib/storage";

// Reciter photos and descriptions are kept in Firestore ("reciters/<id>").
// Lists only read what is stored. A reciter's own page may also look up what is
// missing with Google search, because each lookup spends the project's quota.
const SEARCH_KEY = import.meta.env.VITE_NEXT_GOOGLE_SEARCH_API_KEY;
const SEARCH_ENGINE = "2495ccf136d074c04";
const CACHE_KEY = "reciterInfo";
const CACHE_MS = 7 * 24 * 60 * 60 * 1000;

const cache = new Map(Object.entries(readJSON(CACHE_KEY, {})));
const pending = new Map();
const fresh = (entry) => entry && Date.now() - entry.at < CACHE_MS;

const remember = (id, info) => {
  cache.set(id, { at: Date.now(), info });
  writeJSON(CACHE_KEY, Object.fromEntries(cache));
  return info;
};

const pick = (d) => ({
  img: d?.img ?? null,
  description: d?.description ?? null,
  country: d?.country ?? null,
  url: d?.url ?? null,
});

export const getStoredInfo = (reciterId) => {
  const id = String(reciterId);
  if (fresh(cache.get(id))) return Promise.resolve(cache.get(id).info);
  if (!accountsEnabled) return Promise.resolve(null);
  if (!pending.has(id)) {
    pending.set(
      id,
      loadDb()
        .then(({ db, sdk }) => sdk.getDoc(sdk.doc(db, "reciters", id)))
        .then((snap) => remember(id, pick(snap.data())))
        .catch(() => null)
        .finally(() => pending.delete(id)),
    );
  }
  return pending.get(id);
};

const COUNTRIES = [
  ["Egypt", "مصر"],
  ["Saudi Arabia", "المملكة العربية السعودية"],
  ["Syria", "سوريا"],
  ["Morocco", "المغرب"],
  ["Yemen", "اليمن"],
  ["Kuwait", "الكويت"],
  ["Algeria", "الجزائر"],
  ["Iraq", "العراق"],
  ["Sudan", "السودان"],
  ["Palestine", "فلسطين"],
];

export const countryName = (country, lang) => {
  const row = COUNTRIES.find((c) => c.includes(country));
  return row ? row[lang === "ar" ? 1 : 0] : country;
};

const search = async (params) => {
  const query = new URLSearchParams({ key: SEARCH_KEY, cx: SEARCH_ENGINE, safe: "active", ...params });
  const res = await fetch(`https://www.googleapis.com/customsearch/v1?${query}`);
  if (!res.ok) throw new Error(`search ${res.status}`);
  return (await res.json()).items ?? [];
};

const findDescription = async (name, lang) => {
  const hl = lang === "ar" ? "ar" : "en";
  const items = await search({ q: `${name} Quran reciter info`, num: "5", lr: `lang_${hl}`, hl });
  if (!items.length) return {};
  const text = (i) => `${i.title} ${i.snippet}`;
  const countryIn = (s) => COUNTRIES.find((c) => c.some((n) => s.includes(n)))?.[0] ?? null;
  const best = items.find((i) => countryIn(text(i))) ?? items[0];
  return { description: best.snippet ?? null, url: best.link ?? null, country: countryIn(items.map(text).join(" ")) };
};

const findImage = async (name) => {
  const items = await search({ q: `${name} -women`, num: "3", searchType: "image", imgType: "face" });
  const hit = items.find((i) => /\.(jpe?g|png|webp)$/i.test(i.link) && i.image?.width >= 400 && i.image?.height >= 400);
  return hit ? { img: hit.link } : {};
};

export const getFullInfo = async (reciter, lang) => {
  const stored = await getStoredInfo(reciter.id);
  if (!accountsEnabled || !SEARCH_KEY || (stored?.img && stored?.description)) return stored;
  const name = reciter.name.replace(/sheikh|imam|dr\.?/gi, "").trim().slice(0, 50);
  const found = await Promise.all([
    stored?.description ? {} : findDescription(name, lang).catch(() => ({})),
    stored?.img ? {} : findImage(name).catch(() => ({})),
  ]);
  const updates = Object.assign({}, ...found);
  if (!Object.keys(updates).length) return stored;
  loadDb()
    .then(({ db, sdk }) =>
      sdk.setDoc(
        sdk.doc(db, "reciters", String(reciter.id)),
        { name: reciter.name, ...updates, timestamp: new Date().toISOString() },
        { merge: true },
      ),
    )
    .catch(() => {});
  return remember(String(reciter.id), { ...stored, ...updates });
};

// Counts one visit and returns the total, or null when it is not available.
export const countVisit = async (reciter) => {
  if (!accountsEnabled) return null;
  try {
    const { db, sdk } = await loadDb();
    const ref = sdk.doc(db, "reciters", String(reciter.id));
    await sdk.setDoc(ref, { name: reciter.name, views: sdk.increment(1) }, { merge: true });
    return (await sdk.getDoc(ref)).data()?.views ?? null;
  } catch {
    return null;
  }
};
