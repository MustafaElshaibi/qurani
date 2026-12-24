import { useEffect, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import { useT } from "../../i18n/useT";
import { pausePlayback } from "../../store/playerSlice";
import { Button } from "../ui/Button";

const HLS = "application/vnd.apple.mpegurl";

// Plays one live stream. Safari and newer browsers can on their own; the rest load a small player for it.
const LivePlayer = ({ url, title }) => {
  const { t } = useT();
  const dispatch = useDispatch();
  const ref = useRef(null);
  const [state, setState] = useState("loading"); // loading | ready | failed
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const video = ref.current;
    let hls;
    let gone = false;
    const fail = () => !gone && setState("failed");
    const ready = () => !gone && setState("ready");
    setState("loading");
    video.addEventListener("loadedmetadata", ready);
    if (video.canPlayType(HLS)) {
      video.addEventListener("error", fail);
      video.src = url;
    } else {
      import("hls.js/light")
        .then(({ default: Hls }) => {
          if (gone) return;
          if (!Hls.isSupported()) return fail();
          hls = new Hls();
          hls.on(Hls.Events.ERROR, (_, data) => data.fatal && fail());
          hls.loadSource(url);
          hls.attachMedia(video);
        })
        .catch(fail);
    }
    return () => {
      gone = true;
      video.removeEventListener("loadedmetadata", ready);
      video.removeEventListener("error", fail);
      hls?.destroy();
      video.removeAttribute("src");
      video.load();
    };
  }, [url, attempt]);

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-lapis-deep">
      {/* The recitation in the player stops, so the two never sound together. */}
      <video ref={ref} controls={state === "ready"} playsInline preload="metadata" aria-label={title} onPlay={() => dispatch(pausePlayback())} className="size-full" />
      {state !== "ready" && (
        <div role="status" className="absolute inset-0 grid place-items-center p-6 text-center text-white">
          {state === "loading" ? (
            <span className="size-10 rounded-full border-2 border-sky border-t-transparent motion-safe:animate-spin" aria-label={t("loading")} />
          ) : (
            <div>
              <p className="mb-4">{t("liveStopped")}</p>
              <Button look="onLapis" onClick={() => setAttempt(attempt + 1)}>
                {t("retry")}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
export default LivePlayer;
