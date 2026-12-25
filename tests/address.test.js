import assert from "node:assert/strict";
import { test } from "node:test";
import { SITE, barePath, inLang, langOf } from "../src/lib/address.js";
import { describePage, headHtml } from "../src/lib/seo.js";

test("an address says its language, and leads to the same page in the other", () => {
  assert.equal(langOf("/ar"), "ar");
  assert.equal(langOf("/ar/surah/18"), "ar");
  assert.equal(langOf("/arabic"), "eng");
  assert.equal(langOf("/"), "eng");
  for (const path of ["/", "/surah/18", "/library/favorites"]) {
    assert.equal(barePath(inLang(path, "ar")), path);
    assert.equal(inLang(path, "eng"), path);
  }
  assert.equal(inLang("/", "ar"), "/ar");
});

test("each language names itself as the original and points at the other", () => {
  const page = { title: "Al-Kahf", description: "Read it", path: "/surah/18", crumbs: [["/chapters", "Surahs"], ["/surah/18", "Al-Kahf"]] };
  const linksOf = (lang) => describePage(page, lang).links.map(([rel, hreflang, href]) => [hreflang ?? rel, href]);
  const [en, ar] = [`${SITE}/surah/18`, `${SITE}/ar/surah/18`];
  assert.deepEqual(linksOf("eng"), [["canonical", en], ["en", en], ["ar", ar], ["x-default", en]]);
  assert.deepEqual(linksOf("ar"), [["canonical", ar], ["en", en], ["ar", ar], ["x-default", en]]);
  assert.equal(describePage(page, "ar").card.itemListElement[2].item, ar);
});

test("a page kept out of search has no original address", () => {
  const { links, metas, card } = describePage({ title: "Settings", path: "/settings", noindex: true }, "eng");
  assert.deepEqual(links, []);
  assert.equal(card, null);
  assert.match(metas.find(([, name]) => name === "robots")[2], /^noindex/);
});

test("names can't break out of the page's head", () => {
  const html = headHtml(describePage({ title: 'a"</title><script>', path: "/reciter/1", crumbs: [["/reciter/1", "</script><b>"]] }, "eng"));
  assert.doesNotMatch(html, /<script>|<\/script><b>/);
});
