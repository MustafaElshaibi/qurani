// Pure: what a page says about itself to search engines and to apps that preview links.
// The browser and the build both use it, so the two always agree.
import { SITE, inLang } from "./address.js";

const NAME = { eng: "Qurani", ar: "قرآني" };
const IMAGE = `${SITE}/share.png`;

const crumbList = (crumbs, lang) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [["/", NAME[lang]], ...crumbs].map(([path, name], i) => ({
    "@type": "ListItem",
    position: i + 1,
    name,
    item: SITE + inLang(path, lang),
  })),
});

const siteCard = (lang) => ({
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: NAME[lang],
  alternateName: [NAME[lang === "ar" ? "eng" : "ar"], "Qurani قرآني"],
  url: SITE + inLang("/", lang),
  inLanguage: lang === "ar" ? "ar" : "en",
});

// crumbs: [[path, name], ...] from below the home page down to this page.
export const describePage = ({ title, description, path, noindex = false, crumbs }, lang) => {
  const full = title ? `${title} | ${NAME[lang]}` : NAME[lang];
  const metas = [
    ["name", "robots", noindex ? "noindex, follow" : "index, follow, max-image-preview:large"],
    ["property", "og:title", full],
    ["property", "og:type", "website"],
    ["property", "og:site_name", NAME[lang]],
    ["property", "og:locale", lang === "ar" ? "ar_AR" : "en_US"],
    ["property", "og:image", IMAGE],
    ["name", "twitter:card", "summary_large_image"],
  ];
  if (description) metas.unshift(["name", "description", description], ["property", "og:description", description]);
  const links = [];
  let card = null;
  if (path && !noindex) {
    const [en, ar] = [SITE + path, SITE + inLang(path, "ar")];
    const own = lang === "ar" ? ar : en;
    metas.push(["property", "og:url", own]);
    links.push(["canonical", null, own], ["alternate", "en", en], ["alternate", "ar", ar], ["alternate", "x-default", en]);
    card = path === "/" ? siteCard(lang) : crumbs ? crumbList(crumbs, lang) : null;
  }
  return { title: full, metas, links, card };
};

const escape = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

export const headHtml = ({ title, metas, links, card }) =>
  [
    `<title>${escape(title)}</title>`,
    ...metas.map(([key, name, content]) => `<meta ${key}="${name}" content="${escape(content)}" />`),
    ...links.map(([rel, lang, href]) => `<link rel="${rel}"${lang ? ` hreflang="${lang}"` : ""} href="${escape(href)}" />`),
    ...(card ? [`<script type="application/ld+json">${JSON.stringify(card).replace(/</g, "\\u003c")}</script>`] : []),
  ].join("\n    ");
