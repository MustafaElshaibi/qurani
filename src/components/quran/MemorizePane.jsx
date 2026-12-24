import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { PiCheckCircle, PiCheckCircleFill, PiEye, PiEyeSlash, PiPlayFill, PiStopFill } from "react-icons/pi";
import { useTiming } from "../../hooks/useQuran";
import { useT } from "../../i18n/useT";
import { segmentsOf } from "../../lib/quran";
import { countVerses, covers } from "../../lib/study";
import { toast } from "../../lib/toast";
import { useGetVersesQuery } from "../../services/api";
import { repeatVerses, stopRepeating } from "../../store/playerSlice";
import { versesForgotten, versesMemorized } from "../../store/studySlice";
import { Button } from "../ui/Button";
import { LoadError, SkeletonRows } from "../ui/Message";
import VerseNumber from "./VerseNumber";

const field = "mt-1.5 h-12 w-full rounded-full border border-line bg-surface px-4 text-base";
const START_WITH = 5; // verses offered at first

const Pick = ({ label, value, onChange, options }) => (
  <label className="block min-w-0">
    <span className="text-sm text-muted">{label}</span>
    <select value={value} onChange={(e) => onChange(e.target.value)} className={field}>
      {options.map(([id, text]) => (
        <option key={id} value={id}>
          {text}
        </option>
      ))}
    </select>
  </label>
);

// Repeats a passage verse by verse, with the text hidden if wanted, and keeps what is known by heart.
const MemorizePane = ({ surah, track }) => {
  const { t, num } = useT();
  const dispatch = useDispatch();
  const { data: verses, isError, refetch } = useGetVersesQuery(surah.id);
  const { timings, isLoading: timingLoading } = useTiming(track);
  const verseSize = useSelector((s) => s.settings.verseSize);
  const known = useSelector((s) => s.study.memorized[surah.id]?.verses ?? "");
  const loop = useSelector((s) => (track && s.player.loop?.trackId === track.id ? s.player.loop : null));
  const [range, setRange] = useState({ from: 1, to: START_WITH });
  const [each, setEach] = useState(3);
  const [rounds, setRounds] = useState(1);
  const [gap, setGap] = useState("0");
  const [hidden, setHidden] = useState(false);
  const [peeked, setPeeked] = useState(() => new Set());
  const listRef = useRef(null);

  useEffect(() => {
    if (loop?.verse) listRef.current?.querySelector(`[data-verse="${loop.verse}"]`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [loop?.verse]);

  if (isError) return <LoadError message={t("textError")} onRetry={refetch} />;
  if (!verses) return <SkeletonRows count={4} className="my-6 h-20" />;

  const last = verses.length;
  const from = Math.min(range.from, last);
  const to = Math.min(Math.max(range.to, from), last);
  const passage = verses.slice(from - 1, to);
  const segments = timings ? segmentsOf(timings, from, to) : [];
  const learned = covers(known, from, to);
  const count = countVerses(known);

  const pickRange = (change) => {
    dispatch(stopRepeating());
    setPeeked(new Set());
    setRange({ from, to, ...change });
  };
  const start = () => dispatch(repeatVerses({ track, segments, each, rounds, gap: gap === "verse" ? "verse" : Number(gap) }));
  const mark = () => {
    dispatch(learned ? versesForgotten({ surah: surah.id, from, to }) : versesMemorized({ surah: surah.id, from, to }));
    toast(t(learned ? "unmarked" : "marked"));
  };
  const peek = (n) =>
    setPeeked((set) => {
      const next = new Set(set);
      if (!next.delete(n)) next.add(n);
      return next;
    });

  const numbers = Array.from({ length: last }, (_, i) => [i + 1, num(i + 1)]);
  const times = [1, 2, 3, 5, 7, 10, 20].map((n) => [n, t("times", { n })]);

  return (
    <div className="pt-6">
      <div className="flex items-center gap-4">
        <div
          role="progressbar"
          aria-label={t("knownByHeart")}
          aria-valuemin={0}
          aria-valuemax={last}
          aria-valuenow={count}
          className="h-2 flex-1 overflow-hidden rounded-full bg-sunken"
        >
          <div className="h-full rounded-full bg-gold transition-[width] duration-500" style={{ width: `${(count / last) * 100}%` }} />
        </div>
        <p className="text-sm text-muted">{t("knownOf", { n: count, all: last })}</p>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-5">
        <Pick label={t("fromVerse")} value={from} onChange={(v) => pickRange({ from: Number(v), to: Math.max(to, Number(v)) })} options={numbers} />
        <Pick label={t("toVerse")} value={to} onChange={(v) => pickRange({ to: Number(v) })} options={numbers.slice(from - 1)} />
        <Pick label={t("eachVerse")} value={each} onChange={(v) => setEach(Number(v))} options={times} />
        <Pick label={t("wholePassage")} value={rounds} onChange={(v) => setRounds(Number(v))} options={times} />
        <div className="col-span-2 sm:col-span-1">
          <Pick
            label={t("silence")}
            value={gap}
            onChange={setGap}
            options={[["0", t("noSilence")], ["2", t("seconds", { n: 2 })], ["5", t("seconds", { n: 5 })], ["verse", t("asLongAsVerse")]]}
          />
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        {loop ? (
          <Button onClick={() => dispatch(stopRepeating())} className="h-12">
            <PiStopFill /> {t("stopRepeating")}
          </Button>
        ) : (
          <Button onClick={start} disabled={!segments.length} className="h-12">
            <PiPlayFill /> {t("startRepeating")}
          </Button>
        )}
        <Button look="quiet" aria-pressed={hidden} onClick={() => setHidden((h) => !h)} className="h-12">
          {hidden ? <PiEye /> : <PiEyeSlash />} {t(hidden ? "showText" : "hideText")}
        </Button>
        <Button look="quiet" aria-pressed={learned} onClick={mark} className="h-12">
          {learned ? <PiCheckCircleFill className="text-gold" /> : <PiCheckCircle />} {t(learned ? "knownAlready" : "iKnowThese")}
        </Button>
      </div>
      <p role="status" className="mt-3 min-h-6 text-sm text-muted">
        {loop
          ? t("repeating", { v: loop.verse, a: loop.pass, b: loop.each, c: loop.round, d: loop.rounds })
          : !timings && !timingLoading
            ? t("noRepeatTiming")
            : hidden && t("peekHint")}
      </p>

      <ol ref={listRef} className="mt-2 border-t border-line" style={{ "--verse-size": `${verseSize}px` }}>
        {passage.map((v) => {
          const covered = hidden && !peeked.has(v.number);
          const now = loop?.verse === v.number;
          return (
            <li
              key={v.key}
              data-verse={v.number}
              aria-current={now ? "true" : undefined}
              dir="rtl"
              className={`flex scroll-my-40 items-start gap-3 border-b border-line px-1 py-5 transition-colors duration-500 sm:gap-5 sm:px-4 ${now ? "bg-mark" : ""}`}
            >
              {hidden ? (
                <button type="button" onClick={() => peek(v.number)} aria-label={t(covered ? "peek" : "cover", { n: v.number })} className="min-w-0 flex-1 rounded-lg text-start">
                  <span lang="ar" aria-hidden={covered} className={`quran block transition-[filter,opacity] duration-300 ${covered ? "opacity-60 blur-md select-none" : ""}`}>
                    {v.text}
                  </span>
                </button>
              ) : (
                <p lang="ar" className="quran min-w-0 flex-1">
                  {v.text}
                </p>
              )}
              <VerseNumber n={v.number} active={now} className="mt-3" />
            </li>
          );
        })}
      </ol>
    </div>
  );
};
export default MemorizePane;
