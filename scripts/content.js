// Fetches what the ready-made pages show: surah names, the Qur'an text, one translation, the
// reciters. Runs while the site is being built, so it stops the build rather than publish a gap.
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";

const CACHE = new URL("../node_modules/.cache/qurani/", import.meta.url);
const VERSES = 6236;
const SURAHS = 114;
const TRIES = 4;

const wait = (ms) => new Promise((done) => setTimeout(done, ms));

const ask = async (url, headers) => {
  for (let n = 1; ; n++) {
    try {
      const res = await fetch(url, { headers, signal: AbortSignal.timeout(60_000) });
      if (res.status === 404) return null;
      if (!res.ok) throw Object.assign(new Error(`status ${res.status}`), { after: Number(res.headers.get("retry-after")) });
      return await res.text();
    } catch (e) {
      if (n === TRIES) throw e;
      await wait(e.after ? Math.min(e.after, 60) * 1000 : 1000 * 2 ** n);
    }
  }
};

// The newest version, or the one from an earlier build when a service is out of reach.
const get = async (url, headers = {}, mayMiss = false) => {
  const saved = new URL(`${createHash("sha256").update(url).digest("hex").slice(0, 24)}.json`, CACHE);
  try {
    const text = await ask(url, headers);
    if (text === null && !mayMiss) throw new Error("status 404");
    if (text === null) return null;
    const json = JSON.parse(text);
    await mkdir(CACHE, { recursive: true });
    await writeFile(saved, text);
    return json;
  } catch (e) {
    const text = await readFile(saved, "utf8").catch(() => null);
    if (!text) throw new Error(`${new URL(url).hostname} did not answer (${e.message}) and no earlier copy is here.`);
    console.warn(`${new URL(url).hostname} did not answer (${e.message}); using the copy from an earlier build.`);
    return JSON.parse(text);
  }
};

const must = (ok, what) => {
  if (!ok) throw new Error(`The content for the pages is not whole: ${what}.`);
};

const LANGS = ["eng", "ar"];
const both = async (make) => Object.fromEntries(await Promise.all(LANGS.map(async (lang) => [lang, await make(lang)])));

export const loadContent = async ({ READING, meaningsOf, verse, restUrl, publicHeaders, reciterPhoto }) => {
  const mp3 = "https://mp3quran.net/api/v3";
  const translation = READING.saheeh.split(":")[1];
  const [suwar, reciters, quran, sample, profiles, hidden] = await Promise.all([
    both(async (lang) => (await get(`${mp3}/suwar?language=${lang}`)).suwar.map((s) => ({ ...s, name: s.name.trim() }))),
    both(async (lang) => (await get(`${mp3}/reciters?language=${lang}`)).reciters),
    // The whole text in one request, which is how Quranpedia asks for it to be fetched at build time.
    get(`https://api.quranpedia.net/v2/mushafs/hafs/ayahs?translations=${translation}`),
    get(`https://api.quranpedia.net/v2/surahs/112/ayahs?translations=${translation}`), // names the translation and its source
    restUrl
      ? get(`${restUrl}/reciter_profiles?select=reciter_id,photo_path,photo_focus,photo_author,photo_license,photo_license_url,photo_source,featured,hidden`, publicHeaders)
      : [],
    // Null while the table for it has not been made yet.
    restUrl ? get(`${restUrl}/translation_settings?select=translation_id&hidden=is.true`, publicHeaders, true) : null,
  ]);

  const about = sample.meta?.translations?.[0];
  must(String(about?.id) === translation, "the name of the translation is missing");
  must(quran.data?.length === VERSES, `${quran.data?.length} verses instead of ${VERSES}`);
  const text = {};
  const meanings = {};
  for (let id = 1; id <= SURAHS; id++) {
    const verses = quran.data.filter((v) => v.surah === id).sort((a, b) => a.ayah - b.ayah);
    must(verses.length && verses.every((v, i) => v.ayah === i + 1 && v.text?.trim() && v.page && v.juz), `surah ${id}`);
    text[id] = verses.map(verse);
    meanings[id] = meaningsOf(verses, "translations", about);
    must(Object.values(meanings[id].texts).every(Boolean), `the translation of surah ${id}`);
  }
  for (const lang of LANGS) {
    must(suwar[lang].length === SURAHS && suwar[lang].every((s, i) => s.id === i + 1 && s.name), "surah names");
    must(reciters[lang].length > 100 && reciters[lang].every((r) => r.id && r.name?.trim() && r.moshaf?.length), "reciters");
  }
  return {
    suwar,
    reciters,
    text,
    meanings,
    hidden: (hidden ?? []).map((h) => `tr:${h.translation_id}`),
    profiles: Object.fromEntries(profiles.map((p) => [p.reciter_id, { ...p, photo: reciterPhoto(p.photo_path) }])),
  };
};
