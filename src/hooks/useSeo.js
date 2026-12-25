import { useEffect } from "react";
import { useSelector } from "react-redux";
import { built } from "../lib/built";
import { describePage } from "../lib/seo";

const set = (selector, tag, attrs) => {
  let el = document.head.querySelector(selector);
  if (!el) {
    el = document.createElement(tag);
    document.head.append(el);
  }
  for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, value);
  return el;
};

const apply = ({ title, metas, links, card }) => {
  document.title = title;
  for (const [key, name, content] of metas) set(`meta[${key}="${name}"]`, "meta", { [key]: name, content });
  if (!links.length) document.head.querySelectorAll('link[rel="canonical"], link[hreflang], meta[property="og:url"]').forEach((el) => el.remove());
  for (const [rel, hreflang, href] of links)
    set(hreflang ? `link[hreflang="${hreflang}"]` : `link[rel="${rel}"]`, "link", hreflang ? { rel, hreflang, href } : { rel, href });
  const ld = 'script[type="application/ld+json"]';
  if (card) set(ld, "script", { type: "application/ld+json" }).textContent = JSON.stringify(card);
  else document.head.querySelector(ld)?.remove();
};

export const useSeo = (page) => {
  const lang = useSelector((s) => s.settings.lang);
  const text = JSON.stringify(page);
  if (import.meta.env.SSR) built.page = describePage(page, lang);
  useEffect(() => {
    const now = JSON.parse(text);
    // While its data is on the way a page has no title yet; what the file says stands until then.
    if (now.title !== undefined) apply(describePage(now, lang));
  }, [text, lang]);
};
