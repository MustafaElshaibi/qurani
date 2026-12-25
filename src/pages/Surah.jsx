import { useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useParams, useSearchParams } from "react-router-dom";
import { PiCaretLeft, PiCaretRight, PiPauseFill, PiPlayFill } from "react-icons/pi";
import FavoriteButton from "../components/library/FavoriteButton";
import TrackMenu from "../components/library/TrackMenu";
import TrackRow from "../components/library/TrackRow";
import MemorizePane from "../components/quran/MemorizePane";
import MushafEdge from "../components/quran/MushafEdge";
import ReadingPane from "../components/quran/ReadingPane";
import Avatar from "../components/ui/Avatar";
import { Button } from "../components/ui/Button";
import FilterInput from "../components/ui/FilterInput";
import { LoadError, Message, SkeletonRows } from "../components/ui/Message";
import { useRecitation, useSuwar } from "../hooks/useQuran";
import { useSeo } from "../hooks/useSeo";
import { useT } from "../i18n/useT";
import { useHiddenTranslations } from "../hooks/useReading";
import { READING, buildTrack, defaultMoshaf, matches } from "../lib/quran";
import { useGetVersesQuery } from "../services/api";
import { isActive, playTrack, togglePlay } from "../store/playerSlice";
import { Link } from "../components/ui/Link";

const select = "h-12 w-full min-w-0 rounded-full border border-line bg-surface px-4 text-base";

const Picker = ({ recitation }) => {
  const { t } = useT();
  const { available, reciter, moshafs, moshaf, choose } = recitation;
  if (!reciter) return <div className="skeleton h-12 flex-1" />;
  return (
    <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-2">
      <label className="min-w-0">
        <span className="sr-only">{t("recitedBy")}</span>
        <select value={reciter.id} onChange={(e) => choose(Number(e.target.value))} className={select}>
          {available.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
      </label>
      {moshafs.length > 1 && (
        <label className="min-w-0">
          <span className="sr-only">{t("recitation")}</span>
          <select value={moshaf.id} onChange={(e) => choose(reciter.id, Number(e.target.value))} className={select}>
            {moshafs.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </label>
      )}
    </div>
  );
};

const RecitersTab = ({ surah, available }) => {
  const { t } = useT();
  const [query, setQuery] = useState("");
  const tracks = useMemo(
    () => available.map((r) => buildTrack({ reciter: r, moshaf: defaultMoshaf(r, surah.id), surah })),
    [available, surah],
  );
  const shown = tracks.filter((x) => matches(query, x.reciter.name));
  return (
    <div className="pt-5">
      <FilterInput label={t("filterReciters")} value={query} onChange={setQuery} />
      <ul className="mt-4">
        {shown.map((track) => (
          <TrackRow
            key={track.id}
            track={track}
            queue={tracks}
            title={track.reciter.name}
            subtitle={track.reciter.moshaf}
            lead={<Avatar reciter={track.reciter} />}
          />
        ))}
      </ul>
      {!shown.length && <Message>{t("noReciter", { q: query.trim() })}</Message>}
    </div>
  );
};

const Surah = () => {
  const { surahId } = useParams();
  const { t, isArabic } = useT();
  const dispatch = useDispatch();
  const { suwar, isError, refetch } = useSuwar();
  const surah = suwar.find((s) => s.id === Number(surahId));
  const recitation = useRecitation(surah);
  const { track, available, count } = recitation;
  const verses = useGetVersesQuery(Number(surahId), { skip: !surah }).data;
  const [params] = useSearchParams();
  const [tab, setTab] = useState(params.get("tab") === "memorize" ? "memorize" : "text");
  const isCurrent = useSelector((s) => Boolean(track) && s.player.current?.id === track.id);
  const playing = useSelector((s) => Boolean(track) && s.player.current?.id === track.id && isActive(s.player));

  const translated = !useHiddenTranslations().includes(READING.saheeh);
  const length = verses && t(verses.length % 100 >= 3 && verses.length % 100 <= 10 ? "versesFew" : "versesMany", { n: verses.length });
  useSeo(
    surah
      ? {
          title: isArabic ? `سورة ${surah.name} مكتوبة كاملة، قراءة واستماع` : `Surah ${surah.name} (${surah.arabic}): read and listen${translated ? ", with translation" : ""}`,
          path: `/surah/${surah.id}`,
          description: isArabic
            ? `اقرأ سورة ${surah.name} كاملة بالرسم العثماني${length ? `، ${length}` : ""}، واستمع إليها بأصوات أشهر القرّاء مع تتبّع الآيات والتفسير الميسر.`
            : `Read Surah ${surah.name}${length ? `, ${length},` : ""} in Arabic${translated ? " with the Saheeh International translation" : ""}, and listen to it from well-known reciters.`,
          crumbs: [["/chapters", t("surahs")], [`/surah/${surah.id}`, surah.name]],
        }
      : suwar.length
        ? { title: t("noSuchSurah"), noindex: true }
        : {},
  );

  if (isError) return <LoadError onRetry={refetch} />;
  if (!suwar.length)
    return (
      <div className="shell pt-10">
        <SkeletonRows count={6} className="h-20" />
      </div>
    );
  if (!surah) return <Message title={t("noSuchSurah")} action={<Button to="/chapters">{t("allSurahs")}</Button>} />;

  const before = suwar.find((s) => s.id === surah.id - 1);
  const after = suwar.find((s) => s.id === surah.id + 1);
  const tabs = [
    ["text", t("textTab")],
    ["memorize", t("memorize")],
    ["reciters", t("recitersTab", { n: count })],
  ];

  return (
    <article>
      <header className="bg-lapis text-white">
        <div className="shell pt-8 pb-6">
          <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-2">
            <div className={isArabic ? "hidden" : ""}>
              <h1 className="font-display text-4xl font-semibold sm:text-5xl">{surah.name}</h1>
            </div>
            <p
              role={isArabic ? "heading" : undefined}
              aria-level={isArabic ? 1 : undefined}
              lang="ar"
              dir="rtl"
              className="font-display text-6xl leading-[1.35] font-semibold text-leaf sm:text-7xl"
            >
              <span className="inline-block" style={{ viewTransitionName: "surah-name" }}>
                {surah.arabic || surah.name}
              </span>
            </p>
            <p className="w-full text-sky">
              {t(surah.makkia ? "makki" : "madani")}
              {t("comma")}
              {surah.start_page === surah.end_page
                ? t("page", { n: surah.start_page }).toLowerCase()
                : t("pages", { a: surah.start_page, b: surah.end_page }).toLowerCase()}
            </p>
          </div>
          <MushafEdge suwar={suwar} page={surah.start_page} range={[surah.start_page, surah.end_page]} className="mt-5 h-9" />
        </div>
      </header>

      <div className="shell">
        <div className="mx-auto max-w-4xl">
          <div className="flex items-start gap-2 pt-6">
            <Button onClick={() => dispatch(isCurrent ? togglePlay() : playTrack({ track, queue: [track] }))} disabled={!track} className="h-12">
              {playing ? <PiPauseFill /> : <PiPlayFill />} {t(playing ? "pause" : "listen")}
            </Button>
            <Picker recitation={recitation} />
            {track && (
              <span className="hidden sm:flex">
                <FavoriteButton track={track} />
                <TrackMenu track={track} />
              </span>
            )}
          </div>

          <div role="tablist" className="mt-6 flex gap-5 border-b border-line sm:gap-6">
            {tabs.map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                id={`tab-${id}`}
                aria-selected={tab === id}
                aria-controls="tab-panel"
                onClick={() => setTab(id)}
                className={`relative min-h-12 font-medium transition-colors after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:bg-accent after:transition-transform after:duration-300 ${tab === id ? "text-accent" : "text-muted after:scale-x-0"}`}
              >
                {label}
              </button>
            ))}
          </div>
          <div role="tabpanel" id="tab-panel" aria-labelledby={`tab-${tab}`}>
            {tab === "text" ? (
              <ReadingPane key={surah.id} surah={surah} track={track} />
            ) : tab === "memorize" ? (
              <MemorizePane key={surah.id} surah={surah} track={track} />
            ) : (
              <RecitersTab surah={surah} available={available} />
            )}
          </div>

          <nav className="mt-10 flex justify-between gap-4">
            {before ? (
              <Link to={`/surah/${before.id}`} className="flex min-h-12 items-center gap-2 rounded-lg font-medium hover:text-accent">
                <PiCaretLeft className="rtl:-scale-x-100" />
                <span>
                  <span className="block text-sm font-normal text-muted">{t("previousSurah")}</span>
                  {before.name}
                </span>
              </Link>
            ) : (
              <span />
            )}
            {after && (
              <Link to={`/surah/${after.id}`} className="flex min-h-12 items-center gap-2 rounded-lg text-end font-medium hover:text-accent">
                <span>
                  <span className="block text-sm font-normal text-muted">{t("nextSurah")}</span>
                  {after.name}
                </span>
                <PiCaretRight className="rtl:-scale-x-100" />
              </Link>
            )}
          </nav>
        </div>
      </div>
    </article>
  );
};
export default Surah;
