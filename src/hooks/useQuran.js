import { useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useGetAllRecitersQuery, useGetSuwarQuery, useGetTimingQuery, useGetTimingReadsQuery } from "../services/api";
import { buildTrack, defaultMoshaf, findTimingRead, hasSurah } from "../lib/quran";
import { settingsChanged } from "../store/settingsSlice";

const FIRST_CHOICE = 102; // Maher Al Meaqli, until the listener picks someone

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

export const useReciters = () => {
  const lang = useSelector((s) => s.settings.lang);
  const { data = [], isLoading, isError, refetch } = useGetAllRecitersQuery(lang);
  return { reciters: data, isLoading, isError, refetch };
};

// Which recitation to use for a surah, and how to change it.
export const useRecitation = (surah) => {
  const dispatch = useDispatch();
  const { reciters } = useReciters();
  const chosen = useSelector((s) => s.settings.reciter);

  const available = useMemo(
    () =>
      surah
        ? reciters.filter((r) => r.moshaf?.some((m) => hasSurah(m, surah.id))).sort((a, b) => a.name.localeCompare(b.name))
        : [],
    [reciters, surah],
  );
  const reciter =
    available.find((r) => r.id === chosen?.reciterId) ?? available.find((r) => r.id === FIRST_CHOICE) ?? available[0] ?? null;
  const moshafs = reciter?.moshaf.filter((m) => hasSurah(m, surah.id)) ?? [];
  const moshaf = moshafs.find((m) => m.id === chosen?.moshafId) ?? (reciter && defaultMoshaf(reciter, surah.id));
  const track = reciter && moshaf ? buildTrack({ reciter, moshaf, surah }) : null;

  const choose = (reciterId, moshafId = null) => dispatch(settingsChanged({ reciter: { reciterId, moshafId } }));
  return { available, reciter, moshafs, moshaf, track, choose };
};

// Start and end of every verse in a recitation, or null when the source has none.
export const useTiming = (track) => {
  const { data: reads, isLoading } = useGetTimingReadsQuery(undefined, { skip: !track });
  const read = track && findTimingRead(reads, track.reciter.server);
  const { data, isFetching } = useGetTimingQuery({ surah: track?.surahId, read: read?.id }, { skip: !read });
  const timings = read && !isFetching && data?.length ? data : null;
  return { timings, isLoading: isLoading || isFetching };
};
