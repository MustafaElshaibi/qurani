import assert from "node:assert/strict";
import test from "node:test";
import { changes, merge, same } from "../src/lib/sync.js";
import { rowsOf, stateOf } from "../src/lib/rows.js";

const row = (id, v = 1) => ({ id, v });
const rows = (...list) => Object.fromEntries(list.map((r) => [r.id, r]));

test("first sign-in joins both sides and saves what only the device had", () => {
  const r = merge({ local: rows(row("a")), remote: rows(row("b")) });
  assert.deepEqual(Object.keys(r.rows).sort(), ["a", "b"]);
  assert.deepEqual(r.push, [row("a")]);
  assert.deepEqual(r.drop, []);
});

test("something deleted on another device stays deleted here", () => {
  const r = merge({ base: rows(row("a")), local: rows(row("a")), remote: {} });
  assert.deepEqual(r, { rows: {}, push: [], drop: [] });
});

test("something deleted here is deleted in the account", () => {
  const r = merge({ base: rows(row("a")), local: {}, remote: rows(row("a")) });
  assert.deepEqual(r, { rows: {}, push: [], drop: [row("a")] });
});

test("a change beats a deletion on the other side", () => {
  assert.deepEqual(merge({ base: rows(row("a")), local: rows(row("a", 2)), remote: {} }).push, [row("a", 2)]);
  const theirs = merge({ base: rows(row("a")), local: {}, remote: rows(row("a", 2)) });
  assert.deepEqual([theirs.rows.a, theirs.drop], [row("a", 2), []]);
});

test("when both sides changed, the account wins unless a rule joins them", () => {
  const sides = { base: rows(row("a")), local: rows(row("a", 5)), remote: rows(row("a", 3)) };
  assert.equal(merge(sides).rows.a.v, 3);
  assert.equal(merge({ ...sides, join: (l, r) => (l.v > r.v ? l : r) }).rows.a.v, 5);
});

test("the order of an object's keys is not a change", () => {
  assert.ok(same({ a: 1, b: { c: 2, d: 3 } }, { b: { d: 3, c: 2 }, a: 1 }));
  assert.deepEqual(changes(rows({ id: "a", t: { x: 1, y: 2 } }), rows({ id: "a", t: { y: 2, x: 1 } })), { push: [], drop: [] });
});

const track = (id) => ({ id, name: "n", reciter: { id: 1, name: "r" } });
const state = {
  libraries: {
    libraries: [
      { id: "favorites", type: "system", items: [track("1-1"), { ...track("1-2"), savedAt: "2026-12-24T10:00:00.000Z" }] },
      { id: "lib-1", type: "user", name: "Mine", createdAt: 1700000000000, items: [track("1-3"), track("1-1")] },
    ],
  },
  player: { history: [{ id: "1-2", track: track("1-2"), seconds: 40, at: "2026-12-24T11:00:00.000Z" }] },
  study: {
    notes: { "2:255": { note: "x", at: "2026-12-01T00:00:00.000Z" } },
    memorized: { 112: { verses: "1-4", level: 1, due_on: "2026-12-30" } },
    khatma: { started_on: "2026-12-01", days: 30, page: 40, completed: 1 },
    days: { "2026-12-24": 12 },
  },
  settings: { lang: "ar", theme: "dark", rate: 1.25, reciter: null },
};

test("what is on the device survives the way to the account and back", () => {
  const back = stateOf(rowsOf(state));
  assert.deepEqual(back.study, state.study);
  assert.deepEqual(back.history, state.player.history);
  assert.deepEqual(back.libraries.favoritesItems.map((x) => x.id), ["1-1", "1-2"]);
  assert.deepEqual(back.libraries.userLibraries[0].items.map((x) => x.id), ["1-3", "1-1"]);
  assert.equal(back.settings.lang, "ar");
});

test("sending nothing new after a round trip", () => {
  const first = rowsOf(state);
  const back = stateOf(first);
  const again = rowsOf({
    libraries: {
      libraries: [
        { id: "favorites", type: "system", items: back.libraries.favoritesItems },
        ...back.libraries.userLibraries.map((l) => ({ ...l, type: "user" })),
      ],
    },
    player: { history: back.history },
    study: back.study,
    settings: { ...state.settings, ...back.settings },
  });
  assert.ok(same(first, again));
});
