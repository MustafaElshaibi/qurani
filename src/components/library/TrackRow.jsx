import { memo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { PiPauseFill, PiPlayFill } from "react-icons/pi";
import { useT } from "../../i18n/useT";
import { isActive, playTrack, togglePlay } from "../../store/playerSlice";
import Bars from "../ui/Bars";
import FavoriteButton from "./FavoriteButton";
import TrackMenu from "./TrackMenu";

// One recitation in a list. `lead` is what stands before the text: a photo or a number.
const TrackRow = ({ track, queue, title, subtitle, lead }) => {
  const { t } = useT();
  const dispatch = useDispatch();
  const isCurrent = useSelector((s) => s.player.current?.id === track.id);
  const playing = useSelector((s) => s.player.current?.id === track.id && isActive(s.player));

  return (
    <li className="lazy-row flex items-center gap-1 border-b border-line last:border-0">
      <button
        type="button"
        onClick={() => dispatch(isCurrent ? togglePlay() : playTrack({ track, queue }))}
        aria-label={t(playing ? "pauseName" : "play", { name: `${title}${t("comma")}${subtitle}` })}
        className="group flex min-w-0 flex-1 items-center gap-4 rounded-lg py-3 text-start"
      >
        <span className="relative">
          {lead}
          {!import.meta.env.SSR && <span
            className={`absolute inset-0 grid place-items-center rounded-full bg-accent text-on-accent transition-opacity ${
              isCurrent ? "opacity-100" : "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"
            }`}
          >
            {playing ? (
              <>
                <span className="group-hover:hidden group-focus-visible:hidden">
                  <Bars />
                </span>
                <PiPauseFill className="hidden group-hover:block group-focus-visible:block" />
              </>
            ) : (
              <PiPlayFill />
            )}
          </span>}
        </span>
        <span className="min-w-0">
          <span className={`block truncate font-medium ${isCurrent ? "text-accent" : ""}`}>{title}</span>
          <span className="block truncate text-sm text-muted">{subtitle}</span>
        </span>
      </button>
      {import.meta.env.SSR ? (
        <span className="h-11 w-23 shrink-0" /> // the page as built keeps room for what needs a script
      ) : (
        <>
          <FavoriteButton track={track} />
          <TrackMenu track={track} className="text-muted" />
        </>
      )}
    </li>
  );
};
export default memo(TrackRow);
