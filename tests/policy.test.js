import assert from "node:assert/strict";
import { test } from "node:test";
import { pages, parts } from "../src/content/policy.js";

const texts = Object.values(pages).flatMap((p) => [
  p.title,
  p.description,
  p.intro,
  ...p.sections.flatMap((s) => [s.title, ...s.body.flatMap((b) => (Array.isArray(b) ? [b] : (b.list ?? b.steps)))]),
]);

test("every text of the privacy pages stands in both languages, with the same links", () => {
  const links = (s) => parts(s).filter((p) => p.href && !p.href.startsWith("mailto:")).map((p) => p.href);
  for (const [en, ar] of texts) {
    assert.match(ar, /[\u0600-\u06ff]/, en);
    assert.doesNotMatch(en, /[\u0600-\u06ff]/);
    assert.deepEqual(links(en), links(ar), en);
    assert.equal(en.includes("{contact}"), ar.includes("{contact}"), en);
  }
});

test("links inside the site lead to pages that exist", async () => {
  const { readFile } = await import("node:fs/promises");
  const app = await readFile(new URL("../src/App.jsx", import.meta.url), "utf8");
  const inside = texts.flat().flatMap(parts).filter((p) => p.href?.startsWith("/"));
  assert.ok(inside.length > 0);
  for (const { href } of inside) assert.ok(app.includes(`path="${href}"`), href);
});

test("the privacy pages name the app and hold no unfinished marks", () => {
  for (const [i, name] of ["Qurani", "قرآني"].entries()) assert.ok(texts.some((x) => x[i].includes(name)));
  for (const p of texts.flat().flatMap(parts)) assert.doesNotMatch(p.text ?? p, /\{contact\}|\]\(/);
});
