import { test } from "node:test";
import assert from "node:assert/strict";
import * as q from "../src/lib/quran.js";

const moshaf = { id: 1, name: "Hafs", server: "https://cdn.example/a/", surah_list: "1,2,18" };
const second = { id: 9, name: "Warsh", server: "https://cdn.example/b", surah_list: "1" };
const reciter = { id: 5, name: "Reciter ", moshaf: [moshaf, second] };
const surah = { id: 18, name: "Al-Kahf ", makkia: 1 };

test("track keeps the id older versions saved, and pads the file name", () => {
  const t = q.buildTrack({ reciter, surah });
  assert.equal(t.id, "5-18");
  assert.equal(t.url, "https://cdn.example/a/018.mp3");
  assert.equal(t.name, "Al-Kahf");
});

test("a second recitation gets its own id and a slash is added", () => {
  const t = q.buildTrack({ reciter, moshaf: second, surah });
  assert.equal(t.id, "5-18-m9");
  assert.equal(t.url, "https://cdn.example/b/018.mp3");
});

test("pages resolve to the surah that begins there, else the one running through", () => {
  const suwar = [
    { id: 112, start_page: 604, end_page: 604 },
    { id: 113, start_page: 604, end_page: 604 },
    { id: 18, start_page: 293, end_page: 304 },
    { id: 19, start_page: 305, end_page: 312 },
  ];
  assert.equal(q.surahsOnPage(suwar, 604).length, 2);
  assert.equal(q.mainSurahOnPage(suwar, 300).id, 18);
  assert.equal(q.mainSurahOnPage(suwar, 305).id, 19);
});

test("verseAt follows the timing, including gaps between verses", () => {
  const t = [
    { ayah: 0, start_time: 0 },
    { ayah: 1, start_time: 6185 },
    { ayah: 2, start_time: 19145 },
  ];
  assert.equal(q.verseAt(t, 100), 0);
  assert.equal(q.verseAt(t, 6185), 1);
  assert.equal(q.verseAt(t, 999999), 2);
  assert.equal(q.verseAt([], 5), null);
});

test("timing is matched to a recitation by its folder", () => {
  const reads = [{ id: 7, folder_url: "https://www.cdn.example/b/" }];
  assert.equal(q.findTimingRead(reads, second.server).id, 7);
  assert.equal(q.findTimingRead(reads, moshaf.server), undefined);
});

test("queue ends, or starts again when the playlist repeats", () => {
  const queue = [{ id: "a" }, { id: "b" }];
  assert.equal(q.nextInQueue({ queue, currentId: "a", repeat: "none" }).id, "b");
  assert.equal(q.nextInQueue({ queue, currentId: "b", repeat: "none" }), null);
  assert.equal(q.nextInQueue({ queue, currentId: "b", repeat: "playlist" }).id, "a");
  assert.equal(q.previousInQueue({ queue, currentId: "a" }), null);
});

test("shuffle keeps the current track first and loses nothing", () => {
  const queue = [{ id: "a" }, { id: "b" }, { id: "c" }];
  const out = q.shuffled(queue, queue[1]);
  assert.equal(out[0].id, "b");
  assert.deepEqual(out.map((t) => t.id).sort(), ["a", "b", "c"]);
});

test("merging libraries drops nothing from either side", () => {
  const out = q.mergeLibraries(
    { favoritesItems: [{ id: "1" }], userLibraries: [{ id: "x", items: [{ id: "1" }] }] },
    { favoritesItems: [{ id: "1" }, { id: "2" }], userLibraries: [{ id: "x", items: [{ id: "3" }] }, { id: "y", items: [] }] },
  );
  assert.deepEqual(out.favoritesItems.map((i) => i.id), ["1", "2"]);
  assert.deepEqual(out.userLibraries.map((l) => l.id), ["x", "y"]);
  assert.deepEqual(out.userLibraries[0].items.map((i) => i.id), ["1", "3"]);
});

test("footnote markers never reach the reader", () => {
  assert.equal(q.plainTranslation("One<sup foot_note=1>1</sup> <i>two</i>"), "One two");
});

test("search forgives spelling and hamza", () => {
  assert.ok(q.matches("alkahf", "Al-Kahf"));
  assert.ok(q.matches("الاخلاص", "الإخلاص"));
  assert.ok(!q.matches("yasin", "Al-Kahf"));
});

test("time formatting", () => {
  assert.equal(q.formatTime(65), "1:05");
  assert.equal(q.formatTime(3725), "1:02:05");
  assert.equal(q.formatTime(NaN), "0:00");
});

test("the plain recitation is preferred, but only if it has the surah", () => {
  const r = {
    moshaf: [
      { id: 1, name: "Hafs - Mojawwad", surah_list: "1,2" },
      { id: 2, name: "Hafs - Murattal", surah_list: "1" },
    ],
  };
  assert.equal(q.defaultMoshaf(r).id, 2);
  assert.equal(q.defaultMoshaf(r, 2).id, 1);
  assert.equal(q.defaultMoshaf(r, 9), null);
});
