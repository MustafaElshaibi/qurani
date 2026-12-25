// Pure: what an address says. Arabic pages live under /ar and English ones at the root, so each
// language has pages of its own that a search engine can find.
export const SITE = "https://quran.elshaibi.com";

export const langOf = (pathname) => (/^\/ar(\/|$)/.test(pathname) ? "ar" : "eng");
export const barePath = (pathname) => pathname.replace(/^\/ar(?=\/|$)/, "") || "/";
export const inLang = (path, lang) => (lang !== "ar" ? path : path === "/" ? "/ar" : `/ar${path}`);
