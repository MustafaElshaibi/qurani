// Pure helpers: no browser APIs, so they can be unit tested with `npm test`.

export const TOTAL_PAGES = 604;
export const HAFS = 1;
export const WELL_KNOWN = [102, 54, 51, 123, 112, 92, 118, 5, 31, 30, 81, 253]; // reciters to show first
export const RATES = [0.75, 1, 1.25, 1.5, 2]; // speeds of recitation offered

// What stands under each verse: nothing, a translation ("tr:") or a tafsir ("taf:").
export const READING = { none: "none", saheeh: "tr:1947", muyassar: "taf:2012" };
export const defaultReading = (lang) => (lang === "ar" ? READING.none : READING.saheeh);

// What to show when an administrator may have hidden the choice: the language's usual one, or the Arabic alone.
export const offeredReading = (chosen, lang, hidden) =>
  [chosen ?? defaultReading(lang), defaultReading(lang)].find((r) => !hidden.includes(r)) ?? READING.none;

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
    riwayah: moshaf.rewaya_id ?? HAFS,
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

// The recitation's name in the current mp3quran.net service, which is its folder on the audio server.
export const recitationCode = (server = "") => server.match(/^https?:\/\/[^/]+\/audio\/([^?#]+?)\/?$/)?.[1] ?? null;

// Verse being recited at `ms`. 0 or less is the opening before verse 1; null is unknown.
export const verseAt = (timings, ms) => {
  if (!timings?.length) return null;
  let current = null;
  for (const t of timings) {
    if (t.start_time > ms) break;
    current = t.ayah;
  }
  return current;
};

// Word being recited at `ms`, from a list sorted by start. A word stays lit until the next one begins.
export const wordAt = (words, ms) => {
  let low = 0;
  let high = (words?.length ?? 0) - 1;
  let found = null;
  while (low <= high) {
    const mid = (low + high) >> 1;
    if (words[mid].start <= ms) {
      found = words[mid];
      low = mid + 1;
    } else high = mid - 1;
  }
  return found;
};

// The verse cut at its spaces. Marks that stand alone, such as the one that opens a quarter,
// belong to no word. Joining `text` with spaces gives back exactly what came in.
export const splitWords = (text) => {
  let n = 0;
  return text.split(" ").map((part) => ({ text: part, word: /[\u0621-\u064a\u0671]/.test(part) ? ++n : null }));
};
export const countWords = (text) => splitWords(text).filter((w) => w.word).length;

export const groupByPage = (verses) => {
  const groups = [];
  for (const v of verses) {
    const last = groups.at(-1);
    if (last && last.page === v.page) last.verses.push(v);
    else groups.push({ page: v.page, juz: v.juz, verses: [v] });
  }
  return groups;
};

// "2:255", "٢:٢٥٥" and "2 255" all point at a verse.
export const latinDigits = (text) => text.replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d));
export const verseReference = (text) => {
  const m = latinDigits(text).trim().match(/^(\d{1,3})\s*[:：\s]\s*(\d{1,3})$/);
  return m && Number(m[1]) >= 1 && Number(m[1]) <= 114 && Number(m[2]) >= 1 ? { surah: Number(m[1]), verse: Number(m[2]) } : null;
};

// Translations arrive with footnote markers in HTML; keep only the sentence.
export const plainTranslation = (html = "") =>
  html
    .replace(/<sup[^>]*>.*?<\/sup>/g, "")
    .replace(/<[^>]+>/g, "")
    .replace(/\s*\[\d+\]/g, "")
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

// Repeating verses: every verse `each` times, then the passage again until `rounds` are done.
export const nextStep = ({ index, pass, round }, { count, each, rounds }) => {
  if (pass < each) return { index, pass: pass + 1, round };
  if (index + 1 < count) return { index: index + 1, pass: 1, round };
  return round < rounds ? { index: 0, pass: 1, round: round + 1 } : null;
};

// The verses from `from` to `to` as stretches of the recording, in seconds.
export const segmentsOf = (timings, from, to) =>
  timings
    .filter((t) => t.ayah >= from && t.ayah <= to && t.end_time > t.start_time)
    .map((t) => ({ verse: t.ayah, start: t.start_time / 1000, end: t.end_time / 1000 }));

// "Rewayat Hafs A'n Assem - Murattal": the riwayah, then the way it is recited.
export const styleOf = (moshaf) => {
  const style = moshaf.name.split(" - ").slice(1).join(" - ") || moshaf.name;
  if (/mo'?ja?w+ad|مجو/i.test(style)) return "mujawwad";
  if (/mo['’]?a?l+im|معلم/i.test(style)) return "teaching";
  return "murattal";
};
export const riwayahName = (moshaf) => moshaf.name.split(" - ")[0].replace(/^(rewayat|رواية)\s+/i, "").trim();

// Reciters with at least one recitation that fits every filter at once.
export const filterReciters = (reciters, { query = "", riwayah = null, style = null, complete = false, photos = null }) =>
  reciters.filter(
    (r) =>
      matches(query, r.name) &&
      (!photos || photos.has(r.id)) &&
      ((!riwayah && !style && !complete) ||
        r.moshaf.some(
          (m) => (!riwayah || m.rewaya_id === riwayah) && (!style || styleOf(m) === style) && (!complete || surahIds(m).length === 114),
        )),
  );
