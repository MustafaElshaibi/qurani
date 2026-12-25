import { useCallback, useEffect, useMemo, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useSearchParams } from "react-router-dom";
import { useTiming } from "../../hooks/useQuran";
import { useReading } from "../../hooks/useReading";
import { useRecited } from "../../hooks/useRecited";
import { useT } from "../../i18n/useT";
import { READING, countWords } from "../../lib/quran";
import { useGetMeaningsQuery, useGetVersesQuery } from "../../services/api";
import { playTrack, seekTo } from "../../store/playerSlice";
import { settingsChanged } from "../../store/settingsSlice";
import { LoadError, SkeletonRows } from "../ui/Message";
import MushafPages from "./MushafPages";
import ReadingToolbar from "./ReadingToolbar";
import VerseList from "./VerseList";

const FATIHAH = 1;
const TAWBAH = 9;
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// The surah as text. While it is being recited, the current verse is marked and kept in view.
const ReadingPane = ({ surah, track }) => {
  const { t, lang } = useT();
  const dispatch = useDispatch();
  const [params] = useSearchParams();
  const { verseSize, lastRead } = useSelector((s) => s.settings);
  const { reading, choiceHidden, layout } = useReading();
  const isCurrent = useSelector((s) => Boolean(track) && s.player.current?.id === track.id);

  const { data: verses, isError, refetch } = useGetVersesQuery(surah.id);
  // The address can name a verse (?v=255) or a page of the mushaf (?p=42).
  const page = Number(params.get("p")) || null;
  const asked = Number(params.get("v")) || (page && verses?.find((v) => v.page >= page)?.number) || null;
  const { data: opening } = useGetVersesQuery(FATIHAH);
  const showMeanings = layout === "verses" && reading !== READING.none;
  const meanings = useGetMeaningsQuery({ surah: surah.id, count: verses?.length, reading }, { skip: !showMeanings || !verses });
  const { timings, words, isLoading: timingLoading, isHafs } = useTiming(track);
  const recited = useRecited(track, timings, words, isCurrent);

  // Words light up only in verses that both sources cut into the same number of words.
  const followable = useMemo(() => {
    if (!verses || !words) return null;
    const last = new Map();
    for (const w of words) last.set(w.ayah, Math.max(last.get(w.ayah) ?? 0, w.word));
    return new Set(verses.filter((v) => last.get(v.number) === countWords(v.text)).map((v) => v.number));
  }, [verses, words]);
  const word = recited.word && followable?.has(recited.verse) ? recited.word : null;

  const listRef = useRef(null);
  const openedAt = useRef(asked ?? (lastRead?.surah === surah.id ? lastRead.verse : null));
  const verseEl = (n) => listRef.current?.querySelector(`[data-verse="${n}"]`);

  // Go to the verse in the address, or return to the last verse read, once.
  useEffect(() => {
    if (asked) openedAt.current = asked;
  }, [asked]);
  useEffect(() => {
    if (!verses || !openedAt.current) return;
    if (openedAt.current > 1) verseEl(openedAt.current)?.scrollIntoView({ block: asked ? "center" : "start" });
    openedAt.current = null;
  }, [verses, asked]);

  // Remember the verse at the top of the screen while reading, and stay there when the layout changes.
  const place = useRef(null);
  useEffect(() => {
    if (!verses) return;
    if (place.current?.layout !== layout && place.current?.verse > 1) verseEl(place.current.verse)?.scrollIntoView({ block: "start" });
    let timer;
    const io = new IntersectionObserver(
      (entries) => {
        const top = entries.find((e) => e.isIntersecting);
        if (!top) return;
        const verse = Number(top.target.dataset.verse);
        place.current = { layout, verse };
        clearTimeout(timer);
        timer = setTimeout(() => dispatch(settingsChanged({ lastRead: { surah: surah.id, verse } })), 800);
      },
      { rootMargin: "-25% 0px -70% 0px" },
    );
    listRef.current.querySelectorAll("[data-verse]").forEach((el) => io.observe(el));
    return () => {
      clearTimeout(timer);
      io.disconnect();
    };
  }, [verses, surah.id, layout, dispatch]);

  useEffect(() => {
    if (recited.verse > 0) verseEl(recited.verse)?.scrollIntoView({ block: "center", behavior: calm() ? "auto" : "smooth" });
  }, [recited.verse]);

  const playFrom = useCallback(
    (n) => {
      // A hair past the start, so that rounding never lands on the end of the verse before.
      const seconds = (timings.find((v) => v.ayah === n)?.start_time ?? 0) / 1000 + 0.03;
      dispatch(isCurrent ? seekTo(seconds) : playTrack({ track, queue: [track], startAt: seconds }));
    },
    [timings, isCurrent, track, dispatch],
  );

  if (isError) return <LoadError message={t("textError")} onRetry={refetch} />;
  if (!verses) return <SkeletonRows count={6} className="my-6 h-20" />;

  // The basmalah opens every surah but At-Tawbah, and in Al-Fatihah it is verse 1 itself.
  const basmalah = surah.id !== FATIHAH && surah.id !== TAWBAH && opening?.[0]?.text;
  const shown = {
    verses,
    recited: recited.verse,
    word,
    marked: asked,
    onPlay: timings ? playFrom : null,
  };
  const about = showMeanings && meanings.currentData;

  return (
    <div>
      <ReadingToolbar />
      <p className="mt-4 text-sm text-muted">
        {!isHafs ? t("notHafs") : timings ? t("followHint") : track && !timingLoading ? t("noTiming") : "\u00a0"}
      </p>
      {layout === "verses" && choiceHidden && (
        <p className="mt-2 text-sm">
          {t("choiceHidden")}{" "}
          <button type="button" onClick={() => dispatch(settingsChanged({ reading }))} className="min-h-11 font-medium underline">
            {t("gotIt")}
          </button>
        </p>
      )}
      {showMeanings && meanings.isError && (
        <p className="mt-2 text-sm text-danger">
          {t("meaningError")}{" "}
          <button type="button" onClick={meanings.refetch} className="min-h-11 font-medium underline">
            {t("retry")}
          </button>
        </p>
      )}
      <div ref={listRef} key={layout} className="fade-in" style={{ "--verse-size": `${verseSize}px` }}>
        {basmalah && (
          <p lang="ar" dir="rtl" data-basmalah className={`quran pt-8 pb-2 text-center ${recited.verse === 0 ? "text-accent" : ""}`}>
            {basmalah}
          </p>
        )}
        {layout === "pages" ? <MushafPages {...shown} /> : <VerseList {...shown} surah={surah} meanings={about || null} />}
      </div>
      <p className="mt-6 text-sm text-muted">
        {t("textSource")} {about && t("meaningSource", { name: about.name[lang] ?? about.name.eng, source: about.source ?? "Quranpedia" })}
      </p>
    </div>
  );
};
export default ReadingPane;
