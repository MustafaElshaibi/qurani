import { useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { PiMinus, PiPlus } from "react-icons/pi";
import { useActiveVerse } from "../../hooks/useActiveVerse";
import { useTiming } from "../../hooks/useQuran";
import { useGetTranslationQuery, useGetVersesQuery } from "../../services/api";
import { playTrack, seekTo } from "../../store/playerSlice";
import { settingsChanged } from "../../store/settingsSlice";
import { useT } from "../../i18n/useT";
import { IconButton } from "../ui/Button";
import Medallion from "../ui/Medallion";
import { LoadError, SkeletonRows } from "../ui/Message";

const SIZE = { min: 24, max: 56, step: 4 };
const FATIHAH = 1;
const TAWBAH = 9;

const Toolbar = () => {
  const { t, lang } = useT();
  const dispatch = useDispatch();
  const { verseSize, translation } = useSelector((s) => s.settings);
  const set = (change) => dispatch(settingsChanged(change));
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-1 border-b border-line py-2">
      <div role="group" aria-label={t("textSize")} className="flex items-center">
        <IconButton label={t("smaller")} disabled={verseSize <= SIZE.min} onClick={() => set({ verseSize: verseSize - SIZE.step })}>
          <PiMinus className="text-base" />
        </IconButton>
        <span className="px-1 text-sm text-muted">{t("textSize")}</span>
        <IconButton label={t("larger")} disabled={verseSize >= SIZE.max} onClick={() => set({ verseSize: verseSize + SIZE.step })}>
          <PiPlus className="text-base" />
        </IconButton>
      </div>
      <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm">
        <input type="checkbox" checked={translation} onChange={(e) => set({ translation: e.target.checked })} className="size-5 accent-(--accent)" />
        {t(lang === "ar" ? "showTranslation" : "translation")}
      </label>
    </div>
  );
};

// The surah as text. While it is being recited, the current verse is marked and kept in view.
const ReadingPane = ({ surah, track }) => {
  const { t } = useT();
  const dispatch = useDispatch();
  const { verseSize, translation, lastRead } = useSelector((s) => s.settings);
  const isCurrent = useSelector((s) => Boolean(track) && s.player.current?.id === track.id);

  const { data: verses, isError, refetch } = useGetVersesQuery(surah.id);
  const { data: opening } = useGetVersesQuery(FATIHAH);
  const { data: meanings } = useGetTranslationQuery(surah.id, { skip: !translation });
  const { timings, isLoading: timingLoading } = useTiming(track);
  const active = useActiveVerse(track, timings, isCurrent);

  const listRef = useRef(null);
  const openedAt = useRef(lastRead?.surah === surah.id ? lastRead.verse : null);
  const verseEl = (n) => listRef.current?.querySelector(`[data-verse="${n}"]`);

  // Return to the last verse read, once.
  useEffect(() => {
    if (!verses || !openedAt.current) return;
    if (openedAt.current > 1) verseEl(openedAt.current)?.scrollIntoView({ block: "start" });
    openedAt.current = null;
  }, [verses]);

  // Remember the verse at the top of the screen while reading.
  useEffect(() => {
    if (!verses) return;
    let timer;
    const io = new IntersectionObserver(
      (entries) => {
        const top = entries.filter((e) => e.isIntersecting).at(0);
        if (!top) return;
        clearTimeout(timer);
        timer = setTimeout(
          () => dispatch(settingsChanged({ lastRead: { surah: surah.id, verse: Number(top.target.dataset.verse) } })),
          800,
        );
      },
      { rootMargin: "-25% 0px -70% 0px" },
    );
    listRef.current.querySelectorAll("[data-verse]").forEach((el) => io.observe(el));
    return () => {
      clearTimeout(timer);
      io.disconnect();
    };
  }, [verses, surah.id, dispatch]);

  useEffect(() => {
    if (!active) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    verseEl(active)?.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" });
  }, [active]);

  if (isError) return <LoadError message={t("textError")} onRetry={refetch} />;
  if (!verses) return <SkeletonRows count={6} className="my-6 h-20" />;

  // The basmalah opens every surah but At-Tawbah, and in Al-Fatihah it is verse 1 itself.
  const basmalah = surah.id !== FATIHAH && surah.id !== TAWBAH && opening?.[0]?.text;
  const showMeanings = translation && meanings?.length === verses.length;

  const playFrom = (n) => {
    const seconds = (timings.find((v) => v.ayah === n)?.start_time ?? 0) / 1000;
    if (isCurrent) {
      dispatch(seekTo(seconds));
    } else dispatch(playTrack({ track, queue: [track], startAt: seconds }));
  };

  return (
    <div>
      <Toolbar />
      <p className="mt-4 text-sm text-muted">{timings ? t("followHint") : track && !timingLoading ? t("noTiming") : "\u00a0"}</p>
      {basmalah && (
        <p lang="ar" dir="rtl" className="quran pt-8 pb-2 text-center" style={{ fontSize: verseSize }}>
          {basmalah}
        </p>
      )}
      <ol ref={listRef} className="mt-4">
        {verses.map((v, i) => (
          <li
            key={v.key}
            data-verse={v.number}
            aria-current={active === v.number ? "true" : undefined}
            className={`scroll-mt-36 rounded-xl border-b border-line px-1 py-5 transition-colors sm:px-4 ${active === v.number ? "bg-mark" : ""}`}
          >
            <div dir="rtl" className="flex items-start gap-3 sm:gap-5">
              <p lang="ar" className="quran min-w-0 flex-1" style={{ fontSize: verseSize }}>
                {v.text}
              </p>
              {timings ? (
                <button
                  type="button"
                  onClick={() => playFrom(v.number)}
                  aria-label={t("playFromVerse", { n: v.number })}
                  title={t("playFromVerse", { n: v.number })}
                  className="mt-3 rounded-full transition-transform hover:scale-110"
                >
                  <Medallion n={v.number} />
                </button>
              ) : (
                <span className="mt-3">
                  <Medallion n={v.number} />
                </span>
              )}
            </div>
            {showMeanings && (
              <p lang="en" dir="ltr" className="mt-2 max-w-[70ch] leading-relaxed text-muted">
                {meanings[i]}
              </p>
            )}
          </li>
        ))}
      </ol>
      <p className="mt-6 text-sm text-muted">
        {t("textSource")} {showMeanings && t("translationSource")}
      </p>
    </div>
  );
};
export default ReadingPane;
