// Writes the main pages out in full, in both languages, after Vite has built the site. Visitors see
// a page before any script has run, and search engines read it without running one.
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import process from "node:process";
import { loadContent } from "./content.js";

const root = new URL("../", import.meta.url);
const dist = new URL("dist/", root);
const LANGS = ["eng", "ar"];
// Pages of the app itself: nothing to find there, so they are empty shells kept out of search.
const SHELLS = ["/library", "/plan", "/admin", "/settings", "/profile", "/login", "/register", "/forget-password", "/reset-password", "/auth/confirm"];

globalThis.Audio = class {
  addEventListener() {}
};
const app = await import(new URL(".server/entry-server.js", root));
const { SITE, WELL_KNOWN, createStore, firstChoice, hasSurah, inLang, quranApi, render, siteApi, textApi } = app;

if (!app.CONTACT.includes("@")) throw new Error("src/content/policy.js needs the public contact address in CONTACT.");

const content = await loadContent(app);
const { suwar, text, meanings, profiles, hidden } = content;
const translated = !hidden.includes(app.READING.saheeh); // an administrator can hide any translation
const reciters = Object.fromEntries(
  LANGS.map((lang) => [lang, content.reciters[lang].filter((r) => !profiles[r.id]?.hidden).map((r) => ({ ...r, name: r.name.trim() }))]),
);

const template = await readFile(new URL("index.html", dist), "utf8");
const assets = await readdir(new URL("assets/", dist));
const font = (name) => {
  const file = assets.find((f) => f.startsWith(name) && f.endsWith(".woff2"));
  if (!file) throw new Error(`No font ${name} in the build.`);
  return `<link rel="preload" as="font" type="font/woff2" crossorigin href="/assets/${file}" />`;
};
const FONTS = {
  eng: ["alexandria-latin", "reem-kufi-latin", "reem-kufi-arabic"].map(font),
  ar: ["alexandria-arabic", "reem-kufi-arabic"].map(font),
};
const QURAN_FONT = font("amiri-quran-arabic");
const dataLink = (path) => `<link rel="preload" as="fetch" crossorigin="anonymous" fetchpriority="low" href="/data/${path}.json" />`;

const fill = (html, mark, value) => {
  if (!mark.test(html)) throw new Error(`index.html changed: ${mark} is not there.`);
  return html.replace(mark, () => value);
};
const pageHtml = ({ lang, head, body = "", early, extra = "", built = true }) => {
  let html = fill(template, /<html[^>]*>/, `<html lang="${lang === "ar" ? "ar" : "en"}" dir="${lang === "ar" ? "rtl" : "ltr"}"${built ? " data-built" : ""}>`);
  html = fill(html, /<!--head-->.*?<!--\/head-->/s, head);
  const data = early ? `<script type="application/json" id="early">${JSON.stringify(early).replace(/</g, "\\u003c")}</script>` : "";
  return fill(html, /<div id="root"><\/div>/, `<div id="root">${body}</div>${extra}${data}`);
};
// On Fridays the home page opens with Al-Kahf. The day is the visitor's, so the page carries both
// openings and picks one before anything is painted.
const HERO = /<section data-morph-group.*?<\/section>/s;
const fridayHero = (friday, usual) => {
  const [hero] = HERO.exec(friday) ?? [];
  if (!hero || !HERO.test(usual)) throw new Error("The home page has no opening to change on Fridays.");
  return `<template id="friday">${hero}</template><script>if (new Date().getDay() === 5) document.querySelector("[data-morph-group]").replaceWith(document.getElementById("friday").content)</script>`;
};
const write = async (path, content) => {
  const file = new URL(`.${path}`, dist);
  await mkdir(new URL("./", file), { recursive: true });
  await writeFile(file, content);
};
const writePage = (path, lang, html) => write(`${inLang(path, lang).replace(/\/$/, "")}/index.html`, html);

// The site's own copies, which the app asks before the services they came from.
await Promise.all([
  ...LANGS.map((lang) => write(`/data/suwar-${lang}.json`, JSON.stringify(suwar[lang]))),
  ...Object.entries(text).flatMap(([id, verses]) => [
    write(`/data/text/${id}.json`, JSON.stringify(verses)),
    ...(translated ? [write(`/data/saheeh/${id}.json`, JSON.stringify(meanings[id]))] : []),
  ]),
]);

// One store with everything but the list of reciters, which most pages get only a few of, and one with it.
const known = () => {
  const store = createStore();
  store.dispatch(quranApi.util.upsertQueryEntries(LANGS.map((arg) => ({ endpointName: "getSuwar", arg, value: suwar[arg] }))));
  store.dispatch(siteApi.util.upsertQueryEntries([{ endpointName: "getHiddenTranslations", arg: undefined, value: hidden }]));
  return store;
};
const store = known();
store.dispatch(
  textApi.util.upsertQueryEntries(
    Object.entries(text).flatMap(([id, verses]) => [
      { endpointName: "getVerses", arg: Number(id), value: verses },
      { endpointName: "getMeanings", arg: { surah: Number(id), count: verses.length, reading: app.READING.saheeh }, value: meanings[id] },
    ]),
  ),
);
const listStore = known();
listStore.dispatch(quranApi.util.upsertQueryEntries(LANGS.map((arg) => ({ endpointName: "getAllReciters", arg, value: reciters[arg] }))));

const earlyOf = (lang, some, count = 0) => ({
  lang,
  reciters: some,
  profiles: Object.fromEntries(some.filter((r) => profiles[r.id]).map((r) => [r.id, profiles[r.id]])),
  count,
});
const featured = Object.values(profiles)
  .filter((p) => p.featured !== null)
  .sort((a, b) => a.featured - b.featured)
  .map((p) => p.reciter_id);

const list = [];
for (const lang of LANGS) {
  const all = reciters[lang];
  const byId = new Map(all.map((r) => [r.id, r]));
  const names = [dataLink(`suwar-${lang}`), ...(lang === "ar" ? [] : [dataLink("suwar-ar")])];

  const home = [...new Set([...featured, ...WELL_KNOWN])].slice(0, 12);
  const opening = firstChoice(all.filter((r) => r.moshaf.some((m) => hasSurah(m, 1))));
  list.push({ lang, path: "/", early: earlyOf(lang, [...new Set([...home, opening.id])].map((id) => byId.get(id)).filter(Boolean)), links: names });
  list.push({ lang, path: "/chapters", links: names });
  list.push({ lang, path: "/reciters", from: listStore, early: { ...earlyOf(lang, all), reciters: null } });
  for (const path of ["/live", "/privacy", "/delete-account"]) list.push({ lang, path });
  for (const { id } of suwar[lang]) {
    const who = all.filter((r) => r.moshaf.some((m) => hasSurah(m, id))).sort((a, b) => a.name.localeCompare(b.name));
    const links = [QURAN_FONT, ...names, dataLink(`text/${id}`), ...(id === 1 ? [] : [dataLink("text/1")]), ...(lang === "ar" || !translated ? [] : [dataLink(`saheeh/${id}`)])];
    list.push({ lang, path: `/surah/${id}`, early: earlyOf(lang, who.length ? [firstChoice(who)] : [], who.length), links });
  }
  for (const r of all) list.push({ lang, path: `/reciter/${r.id}`, early: earlyOf(lang, [r]), links: names });
}

let size = 0;
for (const { lang, path, early, links = [], from = store } of list) {
  const { head, body } = await render(from, { path, lang, early });
  const extra = path === "/" ? fridayHero((await render(from, { path, lang, early, friday: true })).body, body) : "";
  if (!/<h1|role="heading"/.test(body) || /class="skeleton|role="status" aria-label/.test(body) !== (path === "/live"))
    throw new Error(`${inLang(path, lang)} came out without its content.`);
  const html = pageHtml({ lang, head: [head, ...FONTS[lang], ...links].join("\n    "), body, early, extra });
  size += html.length;
  await writePage(path, lang, html);
}

const outOfSearch = (title) => `<title>${title}</title>\n    <meta name="robots" content="noindex, follow" />`;
for (const lang of LANGS) {
  const shell = pageHtml({ lang, head: outOfSearch(lang === "ar" ? "قرآني" : "Qurani"), built: false });
  for (const path of SHELLS) await writePage(path, lang, shell);
  await write(lang === "ar" ? "/ar/app.html" : "/app.html", shell); // also what opens without a connection
}
await write("/404.html", pageHtml({ lang: "eng", head: outOfSearch("Qurani"), built: false }));

const paths = [...new Set(list.map((p) => p.path))];
const address = (path, lang) => SITE + inLang(path, lang);
const entry = (path, lang) =>
  `<url><loc>${address(path, lang)}</loc><xhtml:link rel="alternate" hreflang="en" href="${address(path, "eng")}"/><xhtml:link rel="alternate" hreflang="ar" href="${address(path, "ar")}"/><xhtml:link rel="alternate" hreflang="x-default" href="${address(path, "eng")}"/></url>`;
await write(
  "/sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${paths.flatMap((p) => LANGS.map((l) => entry(p, l))).join("\n")}\n</urlset>\n`,
);

await rm(new URL(".server/", root), { recursive: true });
console.log(`${list.length} pages written in full (${(size / 1e6).toFixed(1)} MB), ${reciters.eng.length} reciters.`);
process.exit(0); // the stores keep timers for data they would refresh
