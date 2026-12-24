import { useEffect, useState } from "react";
import LivePlayer from "../components/live/LivePlayer";
import { LoadError, SkeletonRows } from "../components/ui/Message";
import PageHead from "../components/ui/PageHead";
import { useSeo } from "../hooks/useSeo";
import { useT } from "../i18n/useT";
import { readJSON, writeJSON } from "../lib/storage";
import { useGetLiveTvQuery } from "../services/api";

const API_KEY = import.meta.env.VITE_NEXT_PUBLIC_YOUTUBE_API_KEY;
const CHANNELS = ["UCqDUJp6Z4wyFkDJGqd0EP4Q", "UCfBw_uwZb_oFLyVsjWk6owQ", "UCWainKMJPyXikjekccFf3NA", "UCmMcOjsVehVlEOteyrhjI2Q"];

// Each search costs 100 of the 10,000 free daily YouTube units, so a visitor's list is kept for a while.
const CACHE_KEY = "liveStreams";
const CACHE_MS = 30 * 60 * 1000;

const decode = (html) => new DOMParser().parseFromString(html, "text/html").body.textContent;

const fetchStreams = async () => {
  const saved = readJSON(CACHE_KEY, null);
  if (saved && Date.now() - saved.at < CACHE_MS) return saved.streams;
  const results = await Promise.allSettled(
    CHANNELS.map(async (channelId) => {
      const query = new URLSearchParams({ part: "snippet", channelId, eventType: "live", type: "video", order: "date", maxResults: "2", key: API_KEY });
      const res = await fetch(`https://www.googleapis.com/youtube/v3/search?${query}`);
      if (!res.ok) throw new Error(`youtube ${res.status}`);
      return (await res.json()).items ?? [];
    }),
  );
  if (results.every((r) => r.status === "rejected")) throw new Error("streams");
  const streams = results
    .flatMap((r) => r.value ?? [])
    .map((v) => ({
      id: v.id.videoId,
      title: decode(v.snippet.title),
      channel: decode(v.snippet.channelTitle),
      image: v.snippet.thumbnails.medium.url,
    }));
  writeJSON(CACHE_KEY, { at: Date.now(), streams });
  return streams;
};

// Streams found on the mosques' YouTube channels, where the site has a YouTube key.
const YouTubeStreams = () => {
  const { t } = useT();
  const [streams, setStreams] = useState([]);
  const [chosen, setChosen] = useState(null);
  useEffect(() => {
    let gone = false;
    fetchStreams()
      .then((list) => !gone && setStreams(list))
      .catch(() => {}); // An extra: the streams above still work without it.
    return () => {
      gone = true;
    };
  }, []);
  if (!streams.length) return null;
  const stream = streams.find((s) => s.id === chosen);
  return (
    <section className="mt-14">
      <h2 className="mb-4 font-display text-2xl font-semibold">{t("onYouTube")}</h2>
      {stream && (
        <div className="mb-6 max-w-4xl">
          <iframe
            key={stream.id}
            src={`https://www.youtube-nocookie.com/embed/${stream.id}`}
            title={stream.title}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            className="aspect-video w-full rounded-xl bg-lapis-deep"
          />
          <a href={`https://www.youtube.com/watch?v=${stream.id}`} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center text-sm font-medium text-accent hover:underline">
            {t("watchOnYouTube")}
          </a>
        </div>
      )}
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {streams.map((s) => (
          <li key={s.id}>
            <button type="button" aria-pressed={s.id === chosen} onClick={() => setChosen(s.id)} className="group w-full rounded-xl text-start">
              <img src={s.image} alt="" loading="lazy" className="aspect-video w-full rounded-xl object-cover" />
              <span className={`mt-2 line-clamp-2 text-sm font-medium group-hover:text-accent ${s.id === chosen ? "text-accent" : ""}`}>{s.title}</span>
              <span className="block truncate text-xs text-muted">{s.channel}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
};

const PLACES = [
  { place: "makkah", mosque: "liveFrom", match: /quran/ },
  { place: "madinah", mosque: "liveFromMadinah", match: /sunnah/ },
];

const Live = () => {
  const { t, lang, isArabic } = useT();
  const { data, isLoading, isError, refetch } = useGetLiveTvQuery(lang);
  const [chosen, setChosen] = useState("makkah");
  useSeo({
    title: t("liveTitle"),
    path: "/live",
    description: isArabic ? "البث المباشر من المسجد الحرام والمسجد النبوي." : "Live streams from the Grand Mosque in Makkah and the Prophet's Mosque in Madinah.",
  });
  const places = PLACES.map((p) => ({ ...p, url: data?.find((x) => p.match.test(x.url))?.url })).filter((p) => p.url);
  const now = places.find((p) => p.place === chosen) ?? places[0];

  return (
    <div className="shell">
      <PageHead title={t("liveTitle")} />
      {isLoading ? (
        <SkeletonRows count={1} className="aspect-video max-w-4xl" />
      ) : isError || !now ? (
        <LoadError message={t("liveError")} onRetry={refetch} />
      ) : (
        <div className="max-w-4xl">
          <div role="group" aria-label={t("liveTitle")} className="mb-5 flex gap-2">
            {places.map((p) => (
              <button
                key={p.place}
                type="button"
                aria-pressed={p === now}
                onClick={() => setChosen(p.place)}
                className={`min-h-12 rounded-full px-6 font-medium transition-colors ${p === now ? "bg-accent text-on-accent" : "bg-sunken hover:bg-line"}`}
              >
                {t(p.place)}
              </button>
            ))}
          </div>
          <LivePlayer key={now.url} url={now.url} title={t(now.mosque)} />
          <h2 className="mt-4 font-display text-xl font-semibold">{t(now.mosque)}</h2>
          <p className="text-sm text-muted">{t("liveSource")}</p>
        </div>
      )}
      {API_KEY && <YouTubeStreams />}
    </div>
  );
};
export default Live;
