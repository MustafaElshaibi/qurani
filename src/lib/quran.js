// Pure helpers: no browser APIs, so they can be unit tested with `npm test`.

export const TOTAL_PAGES = 604;

export const surahIds = (moshaf) =>
  (moshaf?.surah_list ?? "")
    .split(",")
    .map((id) => Number(id.trim()))
    .filter(Boolean);

export const hasSurah = (moshaf, surahId) => surahIds(moshaf).includes(Number(surahId));

const withSlash = (url) => (url.endsWith("/") ? url : `${url}/`);

// The first recitation keeps the id used by earlier versions, so libraries and
// listening positions saved before this version still match.
export const trackId = (reciter, moshaf, surahId) => {
  const base = `${reciter.id}-${Number(surahId)}`;
  return !moshaf || moshaf.id === reciter.moshaf?.[0]?.id ? base : `${base}-m${moshaf.id}`;
};

export const buildTrack = ({ reciter, moshaf = reciter.moshaf?.[0], surah }) => ({
  id: trackId(reciter, moshaf, surah.id),
  surahId: String(surah.id),
  number: surah.id,
  name: surah.name.trim(),
  makkia: surah.makkia,
  url: `${withSlash(moshaf.server)}${String(surah.id).padStart(3, "0")}.mp3`,
  reciter: {
    id: reciter.id,
    name: reciter.name.trim(),
    moshaf: moshaf.name,
    moshafId: moshaf.id,
    server: withSlash(moshaf.server),
  },
});

// Every surah with at least one line on the page, in mushaf order.
export const surahsOnPage = (suwar, page) =>
  suwar.filter((s) => s.start_page <= page && page <= s.end_page);

// The surah a reader most likely means: one that begins here, else the one running through.
export const mainSurahOnPage = (suwar, page) => {
  const here = surahsOnPage(suwar, page);
  return here.find((s) => s.start_page === page) ?? here[0];
};

const normalizeServer = (url = "") => withSlash(url.trim()).replace(/^https?:\/\/(www\.)?/, "");

export const findTimingRead = (reads, server) =>
  reads?.find((r) => normalizeServer(r.folder_url) === normalizeServer(server));

// Verse being recited at `ms`. 0 is the opening before verse 1; null is unknown.
export const verseAt = (timings, ms) => {
  if (!timings?.length) return null;
  let current = null;
  for (const t of timings) {
    if (t.start_time > ms) break;
    current = t.ayah;
  }
  return current;
};

// Translations arrive with footnote markers in HTML; keep only the sentence.
export const plainTranslation = (html = "") =>
  html
    .replace(/<sup[^>]*>.*?<\/sup>/g, "")
    .replace(/<[^>]+>/g, "")
    .trim();

export const formatTime = (seconds) => {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const s = Math.floor(seconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const mm = h ? String(m).padStart(2, "0") : String(m);
  return `${h ? `${h}:` : ""}${mm}:${String(s % 60).padStart(2, "0")}`;
};

export const nextInQueue = ({ queue, currentId, repeat }) => {
  const i = queue.findIndex((t) => t.id === currentId);
  if (i === -1) return queue[0] ?? null;
  if (i + 1 < queue.length) return queue[i + 1];
  return repeat === "playlist" ? queue[0] : null;
};

export const previousInQueue = ({ queue, currentId }) => {
  const i = queue.findIndex((t) => t.id === currentId);
  return i > 0 ? queue[i - 1] : null;
};

export const shuffled = (queue, current, random = Math.random) => {
  const rest = queue.filter((t) => t.id !== current?.id);
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [rest[i], rest[j]] = [rest[j], rest[i]];
  }
  return current ? [current, ...rest] : rest;
};

const unionById = (a = [], b = []) => {
  const seen = new Set(a.map((x) => x.id));
  return [...a, ...b.filter((x) => !seen.has(x.id))];
};

// Joins what is on this device with what is saved in the account; nothing is dropped.
export const mergeLibraries = (cloud, local) => {
  const localById = new Map((local.userLibraries ?? []).map((l) => [l.id, l]));
  const merged = (cloud.userLibraries ?? []).map((lib) => {
    const mine = localById.get(lib.id);
    return mine ? { ...lib, items: unionById(lib.items, mine.items) } : lib;
  });
  return {
    favoritesItems: unionById(cloud.favoritesItems, local.favoritesItems),
    userLibraries: unionById(merged, local.userLibraries),
  };
};

// Search that forgives missing diacritics, hamza forms and "Al-" spellings.
export const normalizeSearch = (text = "") =>
  text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/['’`\-_.]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

export const matches = (needle, ...fields) => {
  const n = normalizeSearch(needle);
  if (!n) return true;
  const joined = n.replace(/ /g, "");
  return fields.some((f) => {
    const hay = normalizeSearch(String(f ?? ""));
    return hay.includes(n) || hay.replace(/ /g, "").includes(joined);
  });
};

// The plain (murattal) recitation if there is one, limited to those that hold the surah.
export const defaultMoshaf = (reciter, surahId) => {
  const usable = (reciter?.moshaf ?? []).filter((m) => !surahId || hasSurah(m, surahId));
  return usable.find((m) => /murattal|مرتل/i.test(m.name)) ?? usable[0] ?? null;
};
