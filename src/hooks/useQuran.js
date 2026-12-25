import { useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  useGetAllRecitersQuery,
  useGetReciterProfilesQuery,
  useGetSuwarQuery,
  useGetTimingQuery,
  useGetTimingReadsQuery,
  useGetVerseTimesQuery,
  useGetWordTimesQuery,
} from "../services/api";
import { HAFS, buildTrack, defaultMoshaf, findTimingRead, hasSurah, recitationCode } from "../lib/quran";
import { accountsEnabled } from "../services/supabase";
import { settingsChanged } from "../store/settingsSlice";

const FIRST_CHOICE = 102; // Maher Al Meaqli, until the listener picks someone
export const firstChoice = (available) => available.find((r) => r.id === FIRST_CHOICE) ?? available[0];

// Surah names in the interface language, with the Arabic name always alongside.
export const useSuwar = () => {
  const lang = useSelector((s) => s.settings.lang);
  const main = useGetSuwarQuery(lang);
  const arabic = useGetSuwarQuery("ar");
  const suwar = useMemo(() => {
    const ar = new Map((arabic.data ?? []).map((s) => [s.id, s.name]));
    return (main.data ?? []).map((s) => ({ ...s, arabic: ar.get(s.id) ?? "" }));
  }, [main.data, arabic.data]);
  return { suwar, isLoading: main.isLoading, isError: main.isError, refetch: main.refetch };
};

// Photos and credits from this site's own database, by reciter id. Without it, letters stand in.
const NONE = {};
export const useReciterProfiles = () => {
  const early = useSelector((s) => s.early.profiles);
  return useGetReciterProfilesQuery(undefined, { skip: !accountsEnabled }).data ?? early ?? NONE;
};

// With `first`, the few reciters that came with the page stand in until the whole list is here,
// and `partial` says so.
export const useReciters = ({ withHidden = false, first = false } = {}) => {
  const lang = useSelector((s) => s.settings.lang);
  const early = useSelector((s) => (first && s.early.lang === s.settings.lang ? s.early.reciters : null));
  const whole = useGetAllRecitersQuery(lang);
  const partial = !whole.data && Boolean(early);
  const data = whole.data ?? early;
  const { refetch } = whole;
  const isLoading = whole.isLoading && !partial;
  const isError = whole.isError && !partial;
  const profiles = useReciterProfiles();
  const reciters = useMemo(
    () => (data ?? []).map((r) => ({ ...r, name: r.name.trim() })).filter((r) => withHidden || !profiles[r.id]?.hidden),
    [data, profiles, withHidden],
  );
  return { reciters, isLoading, isError, refetch, partial };
};

// Which recitation to use for a surah, and how to change it.
export const useRecitation = (surah) => {
  const dispatch = useDispatch();
  const { reciters, partial } = useReciters({ first: true });
  const early = useSelector((s) => s.early.count);
  const chosen = useSelector((s) => s.settings.reciter);

  const available = useMemo(
    () =>
      surah
        ? reciters.filter((r) => r.moshaf?.some((m) => hasSurah(m, surah.id))).sort((a, b) => a.name.localeCompare(b.name))
        : [],
    [reciters, surah],
  );
  // Nobody stands in for a reciter the listener picked: until the list is here, it may well hold them.
  const picked = available.find((r) => r.id === chosen?.reciterId);
  const reciter = picked ?? (partial && chosen ? null : (firstChoice(available) ?? null));
  const moshafs = reciter?.moshaf.filter((m) => hasSurah(m, surah.id)) ?? [];
  const moshaf = moshafs.find((m) => m.id === chosen?.moshafId) ?? (reciter && defaultMoshaf(reciter, surah.id));
  const track = reciter && moshaf ? buildTrack({ reciter, moshaf, surah }) : null;

  const choose = (reciterId, moshafId = null) => dispatch(settingsChanged({ reciter: { reciterId, moshafId } }));
  return { available, count: partial ? early : available.length, reciter, moshafs, moshaf, track, choose };
};

// When each verse, and where known each word, is recited. The text shown is Hafs, so a
// recitation in another riwayah is never matched to it.
export const useTiming = (track) => {
  const isHafs = !track || track.reciter.riwayah === HAFS;
  const code = track && isHafs ? recitationCode(track.reciter.server) : null;
  const ask = { code, surah: track?.surahId };
  const verses = useGetVerseTimesQuery(ask, { skip: !code });
  const words = useGetWordTimesQuery(ask, { skip: !code });

  // Recitations the current service has no times for may still have them in the older one.
  const useOlder = Boolean(track) && isHafs && (!code || verses.isError);
  const reads = useGetTimingReadsQuery(undefined, { skip: !useOlder });
  const read = useOlder ? findTimingRead(reads.data, track.reciter.server) : null;
  const older = useGetTimingQuery({ surah: track?.surahId, read: read?.id }, { skip: !read });

  const list = useOlder ? read && older.currentData : verses.currentData;
  return {
    timings: list?.length ? list : null,
    words: code && words.currentData?.length ? words.currentData : null,
    isLoading: verses.isFetching || reads.isFetching || older.isFetching,
    isHafs,
  };
};
