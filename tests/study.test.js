import assert from "node:assert/strict";
import test from "node:test";
import { filterReciters, nextStep, segmentsOf, styleOf } from "../src/lib/quran.js";
import { addDays, addRange, countVerses, covers, daysBetween, joinRanges, khatmaToday, nextReview, removeRange, streak } from "../src/lib/study.js";

test("ranges of verses join, split and count", () => {
  assert.equal(addRange("", 1, 5), "1-5");
  assert.equal(addRange("1-5,9", 6, 8), "1-9");
  assert.equal(addRange("10-12", 2, 2), "2,10-12");
  assert.equal(removeRange("1-9", 4, 5), "1-3,6-9");
  assert.equal(removeRange("1-3", 1, 3), "");
  assert.equal(joinRanges("1-3", "3-6,8"), "1-6,8");
  assert.equal(countVerses("1-3,8"), 4);
  assert.ok(covers("1-9", 2, 9));
  assert.ok(!covers("1-3,5-9", 2, 6));
});

test("days are counted across months and clock changes", () => {
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(addDays("2028-02-28", 1), "2028-02-29");
  assert.equal(daysBetween("2026-03-01", "2026-11-01"), 245);
});

test("a remembered surah is reviewed later each time, a forgotten one tomorrow", () => {
  assert.deepEqual(nextReview(0, true, "2026-12-24"), { level: 1, due_on: "2026-12-27" });
  assert.deepEqual(nextReview(6, true, "2026-12-24").level, 6);
  assert.deepEqual(nextReview(4, false, "2026-12-24"), { level: 0, due_on: "2026-12-25" });
});

test("the khatma ends on its last day, and today's goal holds still while reading", () => {
  const k = { started_on: "2026-12-01", days: 30, page: 0 };
  assert.deepEqual([khatmaToday(k, 0, "2026-12-01").from, khatmaToday(k, 0, "2026-12-01").until], [1, 21]);
  const half = khatmaToday({ ...k, page: 10 }, 10, "2026-12-01");
  assert.deepEqual([half.from, half.until, half.done], [11, 21, false]);
  assert.ok(khatmaToday({ ...k, page: 21 }, 21, "2026-12-01").done);
  let page = 0;
  for (let d = 0; d < 30; d++) page = khatmaToday({ ...k, page }, 0, addDays("2026-12-01", d)).until;
  assert.equal(page, 604);
  const missed = khatmaToday(k, 0, "2027-01-10");
  assert.deepEqual([missed.late, missed.until], [true, 604]);
  assert.ok(khatmaToday({ ...k, page: 604 }, 0, "2026-12-20").finished);
});

test("a run of days isn't broken by a today that has only begun", () => {
  assert.equal(streak({ "2026-12-22": 1, "2026-12-23": 4 }, "2026-12-24"), 2);
  assert.equal(streak({ "2026-12-22": 1, "2026-12-24": 4 }, "2026-12-24"), 1);
  assert.equal(streak({}, "2026-12-24"), 0);
});

test("verses repeat, then the passage repeats, then it stops", () => {
  const seen = [];
  let at = { index: 0, pass: 1, round: 1 };
  while (at) {
    seen.push(`${at.index}.${at.pass}.${at.round}`);
    at = nextStep(at, { count: 2, each: 2, rounds: 2 });
  }
  assert.deepEqual(seen, ["0.1.1", "0.2.1", "1.1.1", "1.2.1", "0.1.2", "0.2.2", "1.1.2", "1.2.2"]);
});

test("segments leave out the opening and verses without a length", () => {
  const t = [0, 1, 2, 3].map((ayah) => ({ ayah, start_time: ayah * 1000, end_time: ayah === 2 ? 2000 : ayah * 1000 + 900 }));
  assert.deepEqual(segmentsOf(t, 1, 3), [
    { verse: 1, start: 1, end: 1.9 },
    { verse: 3, start: 3, end: 3.9 },
  ]);
});

test("styles are read from the names the service sends, in both languages", () => {
  const style = (name) => styleOf({ name });
  assert.equal(style("Rewayat Hafs A'n Assem - Almusshaf Al Mojawwad"), "mujawwad");
  assert.equal(style("Rewayat Hafs A'n Assem - Almusshaf Al Mo'lim"), "teaching");
  assert.equal(style("Rewayat Hafs A'n Assem - Murattal"), "murattal");
  assert.equal(style("حفص عن عاصم - المصحف المجود"), "mujawwad");
  assert.equal(style("حفص عن عاصم - المصحف المعلم"), "teaching");
  assert.equal(style("حفص عن عاصم - مرتل"), "murattal");
});

test("filters must all fit the same recitation", () => {
  const all = Array.from({ length: 114 }, (_, i) => i + 1).join(",");
  const reciters = [
    { id: 1, name: "A", moshaf: [{ name: "X - Murattal", rewaya_id: 1, surah_list: all }, { name: "Y - Murattal", rewaya_id: 2, surah_list: "1" }] },
    { id: 2, name: "B", moshaf: [{ name: "Y - Murattal", rewaya_id: 2, surah_list: all }] },
  ];
  assert.deepEqual(filterReciters(reciters, { riwayah: 2, complete: true }).map((r) => r.id), [2]);
  assert.deepEqual(filterReciters(reciters, { photos: new Set([1]) }).map((r) => r.id), [1]);
  assert.equal(filterReciters(reciters, {}).length, 2);
});
