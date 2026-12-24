import { useCallback, useEffect, useState } from "react";
import { LoadError, Message, SkeletonRows } from "../components/ui/Message";
import PageHead from "../components/ui/PageHead";
import { useSeo } from "../hooks/useSeo";
import { useT } from "../i18n/useT";
import { readJSON, writeJSON } from "../lib/storage";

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

const Live = () => {
  const { t, isArabic } = useT();
  const [state, setState] = useState({ status: "loading", streams: [] });
  const [chosen, setChosen] = useState(null);
  useSeo({
    title: t("liveTitle"),
    path: "/live",
    description: isArabic ? "البث المباشر من المسجد الحرام والمسجد النبوي." : "Live streams from the Grand Mosque in Makkah and the Prophet's Mosque in Madinah.",
  });

  const load = useCallback(() => {
    setState({ status: "loading", streams: [] });
    fetchStreams()
      .then((streams) => setState({ status: "ready", streams }))
      .catch(() => setState({ status: "error", streams: [] }));
  }, []);
  useEffect(() => {
    if (API_KEY) load();
  }, [load]);

  const { status, streams } = state;
  const stream = streams.find((s) => s.id === chosen) ?? streams[0];

  return (
    <div className="shell">
      <PageHead title={t("liveTitle")} />
      {!API_KEY ? (
        <Message>{t("liveOff")}</Message>
      ) : status === "loading" ? (
        <SkeletonRows count={1} className="aspect-video max-w-4xl" />
      ) : status === "error" ? (
        <LoadError message={t("liveError")} onRetry={load} />
      ) : !stream ? (
        <Message>{t("liveNone")}</Message>
      ) : (
        <div className="grid gap-8 lg:grid-cols-[1fr_20rem]">
          <div>
            <iframe
              key={stream.id}
              src={`https://www.youtube-nocookie.com/embed/${stream.id}`}
              title={stream.title}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              className="aspect-video w-full rounded-xl bg-lapis-deep"
            />
            <h2 className="mt-4 font-display text-xl font-semibold">{stream.title}</h2>
            <a href={`https://www.youtube.com/watch?v=${stream.id}`} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center text-sm font-medium text-accent hover:underline">
              {t("watchOnYouTube")}
            </a>
          </div>
          <ul className="space-y-2">
            {streams.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  aria-pressed={s.id === stream.id}
                  onClick={() => setChosen(s.id)}
                  className={`flex w-full items-center gap-3 rounded-xl p-2 text-start ${s.id === stream.id ? "bg-sunken" : "hover:bg-sunken"}`}
                >
                  <img src={s.image} alt="" loading="lazy" className="aspect-video w-28 rounded-lg object-cover" />
                  <span className="min-w-0">
                    <span className="line-clamp-2 text-sm font-medium">{s.title}</span>
                    <span className="block truncate text-xs text-muted">{s.channel}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
export default Live;
