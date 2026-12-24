import { useEffect, useMemo, useState } from "react";
import { useDispatch } from "react-redux";
import { useParams } from "react-router-dom";
import { PiPlayFill } from "react-icons/pi";
import TrackRow from "../components/library/TrackRow";
import Avatar from "../components/ui/Avatar";
import { Button } from "../components/ui/Button";
import Medallion from "../components/ui/Medallion";
import { LoadError, Message, SkeletonRows } from "../components/ui/Message";
import { useReciters, useSuwar } from "../hooks/useQuran";
import { useSeo } from "../hooks/useSeo";
import { useT } from "../i18n/useT";
import { buildTrack, defaultMoshaf, surahIds } from "../lib/quran";
import { countVisit, countryName, getFullInfo } from "../services/reciterInfo";
import { playTrack } from "../store/playerSlice";

const VISIT_AFTER = 5000;

// Photo, description and visit count, all optional.
const useProfile = (reciter, lang) => {
  const [info, setInfo] = useState(null);
  const [visits, setVisits] = useState(null);
  const id = reciter?.id;
  useEffect(() => {
    if (!id) return;
    let live = true;
    setInfo(null);
    setVisits(null);
    getFullInfo(reciter, lang).then((x) => live && setInfo(x ?? {}));
    const timer = setTimeout(() => countVisit(reciter).then((n) => live && setVisits(n)), VISIT_AFTER);
    return () => {
      live = false;
      clearTimeout(timer);
    };
    // The profile belongs to the reciter, not to the language or a new copy of the object.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  return { info, visits };
};

// The address comes from a web search, so only plain https links are shown.
const sourceHost = (url) => {
  try {
    const u = new URL(url);
    return u.protocol === "https:" ? u.hostname.replace(/^www\./, "") : null;
  } catch {
    return null;
  }
};

const Reciter = () => {
  const { reciterId } = useParams();
  const { t, lang, isArabic } = useT();
  const dispatch = useDispatch();
  const { reciters, isLoading, isError, refetch } = useReciters();
  const { suwar } = useSuwar();
  const reciter = reciters.find((r) => r.id === Number(reciterId));
  const { info, visits } = useProfile(reciter, lang);
  const [moshafId, setMoshafId] = useState(null);
  const moshaf = reciter?.moshaf.find((m) => m.id === moshafId) ?? defaultMoshaf(reciter);

  const tracks = useMemo(() => {
    if (!reciter || !moshaf) return [];
    const byId = new Map(suwar.map((s) => [s.id, s]));
    return surahIds(moshaf)
      .map((id) => byId.get(id))
      .filter(Boolean)
      .map((surah) => buildTrack({ reciter, moshaf, surah }));
  }, [reciter, moshaf, suwar]);

  useSeo({
    title: reciter?.name,
    path: `/reciter/${reciterId}`,
    description:
      reciter &&
      (info?.description?.slice(0, 150) ||
        (isArabic ? `استمع إلى القرآن الكريم بصوت ${reciter.name}.` : `Listen to the Qur'an recited by ${reciter.name}.`)),
  });

  if (isError) return <LoadError onRetry={refetch} />;
  if (isLoading)
    return (
      <div className="shell pt-10">
        <SkeletonRows count={8} />
      </div>
    );
  if (!reciter) return <Message title={t("noSuchReciter")} action={<Button to="/reciters">{t("allReciters")}</Button>} />;

  const host = sourceHost(info?.url);
  const facts = [info?.country && countryName(info.country, lang), visits && t("visits", { n: visits })].filter(Boolean);

  return (
    <article>
      <header className="bg-lapis text-white">
        <div className="shell flex flex-col gap-6 py-10 sm:flex-row sm:items-center sm:gap-8">
          <span className="inline-grid shrink-0 rounded-full" style={{ viewTransitionName: "reciter-photo" }}>
            <Avatar reciter={reciter} src={info ? (info.img ?? null) : null} className="size-32 text-5xl sm:size-40" />
          </span>
          <div className="min-w-0">
            <h1 className="font-display text-4xl leading-tight font-semibold sm:text-5xl">{reciter.name}</h1>
            <p className="mt-1 text-sky">{facts.join(t("comma")) || "\u00a0"}</p>
            {info?.description && (
              <p className="mt-3 max-w-[65ch] text-sm leading-relaxed text-sky">
                {info.description}{" "}
                {host && (
                  <a href={info.url} target="_blank" rel="noreferrer nofollow" className="underline">
                    {t("aboutSource")}: {host}
                  </a>
                )}
              </p>
            )}
          </div>
        </div>
      </header>
      <div className="shell">
        <div className="mx-auto max-w-4xl">
          <div className="flex flex-wrap items-center gap-3 py-6">
            <Button onClick={() => dispatch(playTrack({ track: tracks[0], queue: tracks }))} disabled={!tracks.length} className="h-12">
              <PiPlayFill /> {t("playAll")}
            </Button>
            {reciter.moshaf.length > 1 ? (
              <label className="min-w-0 flex-1 sm:max-w-md">
                <span className="sr-only">{t("recitation")}</span>
                <select
                  value={moshaf.id}
                  onChange={(e) => setMoshafId(Number(e.target.value))}
                  className="h-12 w-full rounded-full border border-line bg-surface px-4 text-base"
                >
                  {reciter.moshaf.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <p className="text-muted">{moshaf?.name}</p>
            )}
          </div>
          {tracks.length ? (
            <ul className="border-t border-line">
              {tracks.map((track) => (
                <TrackRow
                  key={track.id}
                  track={track}
                  queue={tracks}
                  title={track.name}
                  subtitle={t(track.makkia ? "makki" : "madani")}
                  lead={<Medallion n={track.number} />}
                />
              ))}
            </ul>
          ) : (
            <SkeletonRows />
          )}
        </div>
      </div>
    </article>
  );
};
export default Reciter;
