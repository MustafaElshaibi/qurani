import { useDispatch, useSelector } from "react-redux";
import { PiBookOpen, PiBroadcast, PiFlag, PiPlayFill } from "react-icons/pi";
import HomeHero from "../components/quran/HomeHero";
import SurahRow from "../components/quran/SurahRow";
import ReciterCard from "../components/reciters/ReciterCard";
import AdSlot from "../components/ui/AdSlot";
import { LoadError, SkeletonRows } from "../components/ui/Message";
import { useReciterProfiles, useReciters, useSuwar } from "../hooks/useQuran";
import { WELL_KNOWN } from "../lib/quran";
import { useKhatma } from "../hooks/useStudy";
import { useSeo } from "../hooks/useSeo";
import { useT } from "../i18n/useT";
import { playTrack } from "../store/playerSlice";
import { Link } from "../components/ui/Link";

const OFTEN_READ = [18, 36, 55, 56, 67, 1];

const SectionHead = ({ title, to, more }) => (
  <div className="mb-4 flex items-baseline justify-between gap-4">
    <h2 className="font-display text-2xl font-semibold">{title}</h2>
    <Link to={to} className="py-2 text-sm font-medium text-accent hover:underline">
      {more}
    </Link>
  </div>
);

const Resume = ({ suwar }) => {
  const { t } = useT();
  const dispatch = useDispatch();
  const lastRead = useSelector((s) => s.settings.lastRead);
  const last = useSelector((s) => s.player.history[0]?.track);
  const plan = useKhatma();
  const playing = useSelector((s) => Boolean(s.player.current));
  const read = lastRead && suwar.find((s) => s.id === lastRead.surah);
  const heard = !playing && last;
  const card = "flex w-full min-h-18 items-center gap-4 rounded-2xl bg-surface p-4 text-start hover:bg-sunken";
  return (
    <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {read && (
        <Link to={`/surah/${read.id}`} className={card}>
          <PiBookOpen className="shrink-0 text-2xl text-teal" />
          <span>
            <span className="block text-sm text-muted">{t("continueReading")}</span>
            <span className="font-medium">{t("atVerse", { name: read.name, n: lastRead.verse })}</span>
          </span>
        </Link>
      )}
      {heard && (
        <button type="button" className={card} onClick={() => dispatch(playTrack({ track: last, queue: [last] }))}>
          <PiPlayFill className="shrink-0 text-2xl text-teal" />
          <span className="min-w-0">
            <span className="block text-sm text-muted">{t("continueListening")}</span>
            <span className="block truncate font-medium">
              {suwar.find((s) => String(s.id) === last.surahId)?.name ?? last.name}
              {t("comma")}
              {last.reciter.name}
            </span>
          </span>
        </button>
      )}
      <Link to="/plan" className={card}>
        <PiFlag className="shrink-0 text-2xl text-teal" />
        <span>
          <span className="block text-sm text-muted">{t("plan")}</span>
          <span className="font-medium">
            {!plan ? t("planInvite") : plan.finished ? t("khatmaDone") : plan.done ? t("todayDone") : t("todayPages", { a: plan.from, b: plan.until })}
          </span>
        </span>
      </Link>
      <Link to="/live" className={card}>
        <PiBroadcast className="shrink-0 text-2xl text-teal" />
        <span>
          <span className="block text-sm text-muted">{t("live")}</span>
          <span className="font-medium">{t("liveTitle")}</span>
        </span>
      </Link>
    </div>
  );
};

const Home = () => {
  const { t, isArabic } = useT();
  const { suwar, isError, refetch } = useSuwar();
  const { reciters, isLoading, isError: recitersFailed, refetch: refetchReciters } = useReciters({ first: true });
  useSeo({
    title: isArabic ? "قراءة القرآن الكريم والاستماع إليه" : "Read and listen to the Qur’an online",
    path: "/",
    description: isArabic
      ? "اقرأ القرآن الكريم واستمع إليه بأصوات أشهر القرّاء، مع تتبّع الآيات أثناء التلاوة."
      : "Read the Qur’an and listen to well-known reciters, with each verse marked as it is recited.",
  });

  const profiles = useReciterProfiles();
  const chosen = Object.values(profiles)
    .filter((p) => p.featured !== null)
    .sort((a, b) => a.featured - b.featured)
    .map((p) => p.reciter_id);

  const pick = (ids, list) => ids.map((id) => list.find((x) => x.id === id)).filter(Boolean);

  return (
    <>
      {suwar.length ? <HomeHero suwar={suwar} /> : isError ? <LoadError onRetry={refetch} /> : <div className="h-[34rem] bg-lapis" />}
      <div className="shell">
        {suwar.length > 0 && <Resume suwar={suwar} />}
        <div className="mt-14 grid gap-x-14 gap-y-14 lg:grid-cols-2">
          <section>
            <SectionHead title={t("oftenRead")} to="/chapters" more={t("allSurahs")} />
            {suwar.length ? (
              <ul className="border-t border-line">
                {pick(OFTEN_READ, suwar).map((s) => (
                  <SurahRow key={s.id} surah={s} />
                ))}
              </ul>
            ) : (
              <SkeletonRows count={6} />
            )}
          </section>
          <section>
            <SectionHead title={t("popularReciters")} to="/reciters" more={t("allReciters")} />
            {isLoading ? (
              <SkeletonRows count={6} />
            ) : recitersFailed ? (
              <LoadError onRetry={refetchReciters} />
            ) : (
              <ul className="-mx-2 grid gap-1 sm:grid-cols-2">
                {pick([...new Set([...chosen, ...WELL_KNOWN])].slice(0, 12), reciters).map((r) => (
                  <ReciterCard key={r.id} reciter={r} />
                ))}
              </ul>
            )}
          </section>
        </div>
        <AdSlot slot="6590166258" />
      </div>
    </>
  );
};
export default Home;
