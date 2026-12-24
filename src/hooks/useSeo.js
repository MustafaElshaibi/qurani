import { useEffect } from "react";

const SITE = "https://qurani-opal.vercel.app";

const upsert = (selector, make, attr, value) => {
  let el = document.head.querySelector(selector);
  if (!el) {
    el = make();
    document.head.append(el);
  }
  el.setAttribute(attr, value);
};

const meta = (key, name, value) =>
  upsert(
    `meta[${key}="${name}"]`,
    () => {
      const m = document.createElement("meta");
      m.setAttribute(key, name);
      return m;
    },
    "content",
    value,
  );

export const useSeo = ({ title, description, path, noindex = false }) => {
  useEffect(() => {
    const full = title ? `${title} | Qurani` : "Qurani | قرآني";
    document.title = full;
    meta("property", "og:title", full);
    meta("name", "twitter:title", full);
    meta("name", "robots", noindex ? "noindex, follow" : "index, follow");
    if (description) {
      meta("name", "description", description);
      meta("property", "og:description", description);
      meta("name", "twitter:description", description);
    }
    if (path) {
      const url = SITE + path;
      meta("property", "og:url", url);
      upsert('link[rel="canonical"]', () => Object.assign(document.createElement("link"), { rel: "canonical" }), "href", url);
    }
  }, [title, description, path, noindex]);
};
