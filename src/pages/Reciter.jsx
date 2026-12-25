import { useMemo, useState } from "react";
import { useDispatch } from "react-redux";
import { useParams } from "react-router-dom";
import { PiPlayFill } from "react-icons/pi";
import TrackRow from "../components/library/TrackRow";
import Avatar from "../components/ui/Avatar";
import { Button } from "../components/ui/Button";
import Medallion from "../components/ui/Medallion";
import { LoadError, Message, SkeletonRows } from "../components/ui/Message";
import { useReciterProfiles, useReciters, useSuwar } from "../hooks/useQuran";
import { useSeo } from "../hooks/useSeo";
import { useT } from "../i18n/useT";
import { buildTrack, defaultMoshaf, surahIds } from "../lib/quran";
import { playTrack } from "../store/playerSlice";

// Who took the photo and on what terms, with a link to where it came from.
const PhotoCredit = ({ profile }) => {
  const { t } = useT();
  if (!profile?.photo) return null;
  const link = "underline decoration-sky/40 underline-offset-2 hover:decoration-current";
  return (
    <p className="mt-3 text-xs text-sky/80">
      <a href={profile.photo_source} target="_blank" rel="noreferrer" className={link}>
        {t("photoBy", { name: profile.photo_author || t("unknownAuthor") })}
      </a>
      {t("comma")}
      {profile.photo_license_url ? (
        <a href={profile.photo_license_url} target="_blank" rel="noreferrer license" className={link}>
          {profile.photo_license}
        </a>
      ) : (
        profile.photo_license
      )}
    </p>
  );
};

const Reciter = () => {
  const { reciterId } = useParams();
  const { t, isArabic } = useT();
  const dispatch = useDispatch();
  const { reciters, isLoading, isError, refetch, partial } = useReciters({ first: true });
  const { suwar } = useSuwar();
  const reciter = reciters.find((r) => r.id === Number(reciterId));
  const waiting = isLoading || (partial && !reciter);
  const profile = useReciterProfiles()[reciterId];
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

  const recordings = reciter?.moshaf.reduce((n, m) => n + surahIds(m).length, 0);
  const facts = reciter && [t("recitationCount", { n: reciter.moshaf.length }), t("recordingCount", { n: recordings })];
  useSeo(
    reciter
      ? {
          title: isArabic ? `القرآن الكريم بصوت ${reciter.name}` : `${reciter.name}: Qur’an recitation`,
          path: `/reciter/${reciter.id}`,
          description: isArabic
            ? `استمع إلى القرآن الكريم بصوت ${reciter.name}: ${facts.join(t("comma"))}، أو نزّل التلاوات.`
            : `Listen to the Qur’an recited by ${reciter.name}: ${facts.join(t("comma"))}, to play or download.`,
          crumbs: [["/reciters", t("reciters")], [`/reciter/${reciter.id}`, reciter.name]],
        }
      : waiting || isError
        ? {}
        : { title: t("noSuchReciter"), noindex: true },
  );

  if (isError) return <LoadError onRetry={refetch} />;
  if (waiting)
    return (
      <div className="shell pt-10">
        <SkeletonRows count={8} />
      </div>
    );
  if (!reciter) return <Message title={t("noSuchReciter")} action={<Button to="/reciters">{t("allReciters")}</Button>} />;

  return (
    <article>
      <header className="bg-lapis text-white">
        <div className="shell flex flex-col gap-6 py-10 sm:flex-row sm:items-center sm:gap-8">
          <span className="inline-grid shrink-0 rounded-full" style={{ viewTransitionName: "reciter-photo" }}>
            <Avatar reciter={reciter} className="size-32 sm:size-40" />
          </span>
          <div className="min-w-0">
            <h1 className="font-display text-4xl leading-tight font-semibold sm:text-5xl">{reciter.name}</h1>
            <p className="mt-1 text-sky">{facts.join(t("comma"))}</p>
            <PhotoCredit profile={profile} />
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
