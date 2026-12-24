import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useLocation } from "react-router-dom";
import {
  PiCaretDown,
  PiPauseFill,
  PiPlayFill,
  PiRepeat,
  PiRepeatOnce,
  PiShuffle,
  PiSkipBackFill,
  PiSkipForwardFill,
  PiSpeakerHigh,
  PiSpeakerSlash,
  PiX,
} from "react-icons/pi";
import { useT } from "../../i18n/useT";
import { formatTime } from "../../lib/quran";
import {
  changeVolume,
  closePlayer,
  isActive,
  playNext,
  playPrevious,
  repeatCycled,
  seekTo,
  shuffleToggled,
  toggleMute,
  togglePlay,
} from "../../store/playerSlice";
import FavoriteButton from "../library/FavoriteButton";
import TrackMenu from "../library/TrackMenu";
import Avatar from "../ui/Avatar";
import { IconButton } from "../ui/Button";
import { Dialog } from "../ui/Dialog";
import SpeedAndSleep from "./SpeedAndSleep";
import StarRing from "./StarRing";
import { Link } from "../ui/Link";

const usePlayer = () => useSelector((s) => s.player);

const PlayPause = ({ className = "size-12 text-xl" }) => {
  const { t } = useT();
  const dispatch = useDispatch();
  const player = usePlayer();
  const on = isActive(player);
  return (
    <button
      type="button"
      onClick={() => dispatch(togglePlay())}
      aria-label={t(player.status === "error" ? "retry" : on ? "pause" : "listen")}
      className={`relative grid shrink-0 place-items-center rounded-full bg-accent text-on-accent ${className}`}
    >
      {on ? <PiPauseFill /> : <PiPlayFill />}
      {player.status === "loading" && (
        <span className="absolute -inset-1 rounded-full border-2 border-accent border-t-transparent motion-safe:animate-spin" />
      )}
    </button>
  );
};

const Controls = ({ big = false }) => {
  const { t } = useT();
  const dispatch = useDispatch();
  const { shuffle, repeat } = usePlayer();
  const repeatKey = { none: "repeatNone", playlist: "repeatPlaylist", surah: "repeatSurah" }[repeat];
  return (
    <div className={`flex items-center justify-center ${big ? "gap-3" : "gap-1"}`}>
      <IconButton label={t("shuffle")} aria-pressed={shuffle} onClick={() => dispatch(shuffleToggled())} className={shuffle ? "text-accent" : "text-muted"}>
        <PiShuffle />
      </IconButton>
      <IconButton label={t("previous")} onClick={() => dispatch(playPrevious())}>
        <PiSkipBackFill className="rtl:-scale-x-100" />
      </IconButton>
      <PlayPause className={big ? "size-16 text-3xl" : undefined} />
      <IconButton label={t("next")} onClick={() => dispatch(playNext())}>
        <PiSkipForwardFill className="rtl:-scale-x-100" />
      </IconButton>
      <IconButton label={t(repeatKey)} aria-pressed={repeat !== "none"} onClick={() => dispatch(repeatCycled())} className={repeat === "none" ? "text-muted" : "text-accent"}>
        {repeat === "surah" ? <PiRepeatOnce /> : <PiRepeat />}
      </IconButton>
    </div>
  );
};

const Seek = () => {
  const { t, digits } = useT();
  const dispatch = useDispatch();
  const { currentTime, duration } = usePlayer();
  const time = "w-13 text-xs text-muted tabular-nums";
  return (
    <div className="flex w-full items-center gap-2">
      <span className={`${time} text-end`}>{digits(formatTime(currentTime))}</span>
      <input
        type="range"
        min={0}
        max={duration || 1}
        step={1}
        value={Math.min(currentTime, duration || 1)}
        disabled={!duration}
        onChange={(e) => dispatch(seekTo(Number(e.target.value)))}
        aria-label={t("seek")}
        aria-valuetext={`${formatTime(currentTime)} / ${formatTime(duration)}`}
        style={{ "--fill": `${duration ? (currentTime / duration) * 100 : 0}%` }}
        className="slider min-w-0 flex-1"
      />
      <span className={time}>{digits(formatTime(duration))}</span>
    </div>
  );
};

const Volume = () => {
  const { t } = useT();
  const dispatch = useDispatch();
  const { volume, muted } = usePlayer();
  const level = muted ? 0 : volume;
  return (
    <div className="hidden items-center lg:flex">
      <IconButton label={t(muted ? "unmute" : "mute")} onClick={() => dispatch(toggleMute())}>
        {level ? <PiSpeakerHigh /> : <PiSpeakerSlash />}
      </IconButton>
      <input
        type="range"
        min={0}
        max={1}
        step={0.05}
        value={level}
        onChange={(e) => dispatch(changeVolume(Number(e.target.value)))}
        aria-label={t("volume")}
        style={{ "--fill": `${level * 100}%` }}
        className="slider w-24"
      />
    </div>
  );
};

const FullPlayer = ({ open, onClose }) => {
  const { t } = useT();
  const { current, status } = usePlayer();
  return (
    <Dialog open={open} onClose={onClose} label={t("player")} className="sheet h-dvh max-h-none w-screen max-w-none bg-ground">
      <div className="mx-auto flex h-full max-w-md flex-col px-6 pt-3 pb-8">
        <div className="flex justify-between">
          <IconButton label={t("collapse")} onClick={onClose}>
            <PiCaretDown />
          </IconButton>
          <span className="flex">
            <SpeedAndSleep />
            <FavoriteButton track={current} />
            <TrackMenu track={current} />
          </span>
        </div>
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <StarRing turning={status === "playing"}>
            <Avatar reciter={current.reciter} className="size-[min(48vw,28dvh)]" />
          </StarRing>
          <Link to={`/surah/${current.surahId}`} onClick={onClose} className="mt-14 font-display text-4xl font-semibold">
            {current.name}
          </Link>
          <Link to={`/reciter/${current.reciter.id}`} onClick={onClose} className="mt-2 text-muted">
            {current.reciter.name}
          </Link>
          {status === "error" && <p className="mt-3 text-sm text-danger">{t("playError")}</p>}
        </div>
        <Seek />
        <div className="mt-6">
          <Controls big />
        </div>
      </div>
    </Dialog>
  );
};

const useShortcuts = (current) => {
  const dispatch = useDispatch();
  useEffect(() => {
    if (!current) return;
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      // Leave keys to whatever is focused; arrows up and down always scroll the page.
      if (e.target.closest("input, textarea, select, button, a, dialog")) return;
      if (e.key === " ") {
        e.preventDefault();
        dispatch(togglePlay());
      } else if (e.key.toLowerCase() === "m") dispatch(toggleMute());
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [current, dispatch]);
};

const Player = () => {
  const { t } = useT();
  const dispatch = useDispatch();
  const { current, currentTime, duration, status } = usePlayer();
  const [full, setFull] = useState(false);
  const { pathname } = useLocation();
  useShortcuts(current);
  useEffect(() => setFull(false), [pathname]);

  if (!current) return null;
  const line = status === "error" ? <span className="text-danger">{t("playError")}</span> : current.reciter.name;

  return (
    <section aria-label={t("player")} className="rise relative border-t border-line bg-surface">
      {/* Phone */}
      <div className="flex items-center gap-1 p-2 md:hidden">
        <button type="button" onClick={() => setFull(true)} aria-label={t("expand")} className="flex min-w-0 flex-1 items-center gap-3 text-start">
          <Avatar reciter={current.reciter} />
          <span className="min-w-0">
            <span className="block truncate font-medium">{current.name}</span>
            <span className="block truncate text-sm text-muted">{line}</span>
          </span>
        </button>
        <PlayPause className="size-11 text-lg" />
        <IconButton label={t("stop")} onClick={() => dispatch(closePlayer())} className="text-muted">
          <PiX />
        </IconButton>
        <span className="absolute inset-x-0 top-0 h-0.5 bg-line">
          <span className="block h-full bg-accent" style={{ width: `${duration ? (currentTime / duration) * 100 : 0}%` }} />
        </span>
      </div>
      {/* Wider screens */}
      <div className="shell hidden h-24 grid-cols-[1fr_minmax(20rem,34rem)_1fr] items-center gap-6 md:grid">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar reciter={current.reciter} className="size-14 text-xl" />
          <span className="min-w-0">
            <Link to={`/surah/${current.surahId}`} className="block truncate font-medium hover:text-accent">
              {current.name}
            </Link>
            <span className="block truncate text-sm text-muted">{line}</span>
          </span>
          <FavoriteButton track={current} />
        </div>
        <div>
          <Controls />
          <Seek />
        </div>
        <div className="flex items-center justify-end">
          <Volume />
          <SpeedAndSleep />
          <TrackMenu track={current} className="text-muted" />
          <IconButton label={t("stop")} onClick={() => dispatch(closePlayer())} className="text-muted">
            <PiX />
          </IconButton>
        </div>
      </div>
      <FullPlayer open={full} onClose={() => setFull(false)} />
    </section>
  );
};
export default Player;
