// Rules for memorizing and for reading the whole Qur'an. Pure: no browser code.
import { TOTAL_PAGES } from "./quran.js";

// Verses known by heart are kept as text: "1-7,12"
export const parseRanges = (text = "") =>
  text
    .split(",")
    .filter(Boolean)
    .map((part) => {
      const [a, b = a] = part.split("-").map(Number);
      return [a, b];
    });

export const formatRanges = (ranges) => ranges.map(([a, b]) => (a === b ? `${a}` : `${a}-${b}`)).join(",");

const tidy = (ranges) => {
  const out = [];
  for (const [a, b] of [...ranges].sort((x, y) => x[0] - y[0])) {
    const last = out.at(-1);
    if (last && a <= last[1] + 1) last[1] = Math.max(last[1], b);
    else out.push([a, b]);
  }
  return out;
};

export const addRange = (text, from, to) => formatRanges(tidy([...parseRanges(text), [from, to]]));
export const joinRanges = (a, b) => formatRanges(tidy([...parseRanges(a), ...parseRanges(b)]));
export const removeRange = (text, from, to) =>
  formatRanges(
    parseRanges(text).flatMap(([a, b]) =>
      [
        [a, Math.min(b, from - 1)],
        [Math.max(a, to + 1), b],
      ].filter(([x, y]) => x <= y),
    ),
  );
export const countVerses = (text) => parseRanges(text).reduce((n, [a, b]) => n + b - a + 1, 0);
export const covers = (text, from, to) => parseRanges(text).some(([a, b]) => a <= from && to <= b);

// Days as "2026-12-24" in the reader's own time zone.
export const dayOf = (date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
export const addDays = (day, n) => {
  const [y, m, d] = day.split("-").map(Number);
  return dayOf(new Date(y, m - 1, d + n));
};
const utc = (day) => Date.UTC(...day.split("-").map((x, i) => Number(x) - (i === 1 ? 1 : 0)));
export const daysBetween = (from, to) => Math.round((utc(to) - utc(from)) / 86400000);

// Each time a surah is recalled without help, the next review moves further away.
const REVIEW_AFTER = [1, 3, 7, 14, 30, 60, 120];
export const nextReview = (level, remembered, today) => {
  const next = remembered ? Math.min(level + 1, REVIEW_AFTER.length - 1) : 0;
  return { level: next, due_on: addDays(today, REVIEW_AFTER[next]) };
};

// What today asks for so that the last page falls on the last day, shared evenly over the days
// left. Pages already read today count towards it, so the goal stays still while reading.
export const khatmaToday = (khatma, readToday, today) => {
  const last = addDays(khatma.started_on, khatma.days - 1);
  const daysLeft = Math.max(1, daysBetween(today, last) + 1);
  const start = Math.max(0, khatma.page - readToday);
  const goal = Math.ceil((TOTAL_PAGES - start) / daysLeft);
  const until = Math.min(TOTAL_PAGES, start + goal);
  return {
    last,
    daysLeft,
    goal,
    from: Math.min(TOTAL_PAGES, khatma.page + 1),
    until,
    done: khatma.page >= until,
    finished: khatma.page >= TOTAL_PAGES,
    late: daysBetween(last, today) > 0,
  };
};

// Days in a row with something read, counting today only once it has something.
export const streak = (days, today) => {
  let day = days[today] ? today : addDays(today, -1);
  let n = 0;
  while (days[day]) {
    n += 1;
    day = addDays(day, -1);
  }
  return n;
};
