import { createSlice } from "@reduxjs/toolkit";
import engine from "../services/audioEngine";
import { nextInQueue, previousInQueue, recitationCode, shuffled } from "../lib/quran";
import { readJSON, writeJSON } from "../lib/storage";
import { spareAddress } from "../services/api";
import loop from "../services/verseLoop";

const REPEAT = ["none", "playlist", "surah"];

const HISTORY = 60; // recitations remembered, the latest first

// Earlier versions kept places by id alone, and only the last recitation in full.
const savedHistory = () => {
  const history = readJSON("history", null);
  if (history) return history;
  const last = readJSON("lastTrack", null);
  return last ? [{ id: last.id, track: last, seconds: Math.floor(readJSON("playbackPositions", {})[last.id] ?? 0), at: new Date().toISOString() }] : [];
};

const initialState = {
  current: null,
  queue: [],
  originalQueue: [],
  status: "idle", // idle | loading | playing | paused | error
  currentTime: 0,
  duration: 0,
  volume: readJSON("volume", 0.8),
  muted: false,
  repeat: "none",
  shuffle: false,
  history: savedHistory(), // [{ id, track, seconds, at }]
  sleep: null, // { until: ms } or { until: "end" } for the end of the surah
  loop: null, // { trackId, verse, pass, each, round, rounds } while verses are being repeated
};

const slice = createSlice({
  name: "player",
  initialState,
  reducers: {
    trackLoaded(state, { payload }) {
      const { track, queue } = payload;
      state.current = track;
      state.status = "loading";
      state.currentTime = payload.startAt ?? 0;
      state.duration = 0;
      if (queue) {
        state.originalQueue = queue;
        state.queue = state.shuffle ? shuffled(queue, track) : queue;
      }
    },
    statusChanged(state, { payload }) {
      state.status = payload;
    },
    timeChanged(state, { payload }) {
      state.currentTime = payload;
    },
    durationChanged(state, { payload }) {
      state.duration = payload;
    },
    heard(state, { payload: { track, seconds, at } }) {
      state.history = [{ id: track.id, track, seconds, at }, ...state.history.filter((h) => h.id !== track.id)].slice(0, HISTORY);
    },
    historyReplaced(state, { payload }) {
      state.history = payload;
    },
    sleepSet(state, { payload }) {
      state.sleep = payload;
    },
    loopChanged(state, { payload }) {
      state.loop = payload;
    },
    volumeChanged(state, { payload }) {
      state.volume = Math.min(1, Math.max(0, payload));
      state.muted = false;
    },
    muteToggled(state) {
      state.muted = !state.muted;
    },
    repeatCycled(state) {
      state.repeat = REPEAT[(REPEAT.indexOf(state.repeat) + 1) % REPEAT.length];
    },
    shuffleToggled(state) {
      state.shuffle = !state.shuffle;
      state.queue = state.shuffle ? shuffled(state.originalQueue, state.current) : state.originalQueue;
    },
    playerClosed(state) {
      state.current = null;
      state.queue = [];
      state.originalQueue = [];
      state.status = "idle";
      state.currentTime = 0;
      state.duration = 0;
      state.sleep = null;
      state.loop = null;
    },
  },
});

const a = slice.actions;
export const { historyReplaced, repeatCycled, shuffleToggled, sleepSet } = a;
export default slice.reducer;

export const isActive = (player) => player.status === "playing" || player.status === "loading";

const placeOf = (player, id) => player.history.find((h) => h.id === id)?.seconds ?? 0;

const savePosition = () => (dispatch, getState) => {
  const { current, duration } = getState().player;
  if (!current || engine.trackId !== current.id) return;
  const seconds = Math.floor(engine.audio.currentTime);
  const finished = duration > 0 && seconds >= duration - 2;
  dispatch(a.heard({ track: current, seconds: finished ? 0 : seconds, at: new Date().toISOString() }));
};

// Plays `track`. Pass `queue` when it starts a new list, `startAt` (seconds) to skip the saved place.
export const playTrack = ({ track, queue, startAt }) => (dispatch, getState) => {
  dispatch(savePosition());
  loop.stop();
  const from = startAt ?? placeOf(getState().player, track.id);
  dispatch(a.trackLoaded({ track, queue, startAt: from }));
  engine.load(track, from, () => spareAddress(recitationCode(track.reciter.server), track.number));
  engine.play();
};

export const togglePlay = () => (dispatch, getState) => {
  const { player } = getState();
  if (!player.current) return;
  if (player.status === "error") {
    dispatch(playTrack({ track: player.current }));
  } else if (isActive(player)) {
    loop.hold();
    engine.pause();
    dispatch(a.statusChanged("paused")); // also when paused in the silence between two verses
  } else {
    dispatch(a.statusChanged("loading"));
    loop.resume();
    engine.play();
  }
};

export const pausePlayback = () => (dispatch, getState) => {
  if (isActive(getState().player)) dispatch(togglePlay());
};

// Repeats verses one after another: each `each` times, then the whole passage `rounds` times.
// `segments` is [{ verse, start, end }] in seconds; `gap` is the silence after each, to say it yourself.
export const repeatVerses = ({ track, segments, each, rounds, gap }) => (dispatch, getState) => {
  const { player } = getState();
  if (player.current?.id !== track.id || player.status === "error") dispatch(playTrack({ track, queue: [track], startAt: segments[0].start }));
  loop.start({
    segments,
    each,
    rounds,
    gap,
    onStep: (step) => dispatch(a.loopChanged(step && { trackId: track.id, ...step })),
  });
  engine.play();
};
export const stopRepeating = () => () => loop.stop();

export const seekTo = (seconds) => (dispatch) => {
  loop.stop();
  engine.seek(seconds);
  dispatch(a.timeChanged(Math.max(0, seconds)));
};

export const playNext = () => (dispatch, getState) => {
  const { queue, current, repeat } = getState().player;
  const track = nextInQueue({ queue, currentId: current?.id, repeat });
  if (track) dispatch(playTrack({ track }));
};

export const playPrevious = () => (dispatch, getState) => {
  const { queue, current } = getState().player;
  const track = previousInQueue({ queue, currentId: current?.id });
  if (engine.audio.currentTime > 3 || !track) dispatch(seekTo(0));
  else dispatch(playTrack({ track }));
};

export const changeVolume = (volume) => (dispatch, getState) => {
  dispatch(a.volumeChanged(volume));
  const v = getState().player.volume;
  engine.setVolume(v);
  writeJSON("volume", v);
};

export const toggleMute = () => (dispatch, getState) => {
  dispatch(a.muteToggled());
  const { muted, volume } = getState().player;
  engine.setVolume(muted ? 0 : volume);
};

export const closePlayer = () => (dispatch) => {
  dispatch(savePosition());
  loop.stop();
  engine.stop();
  dispatch(a.playerClosed());
};

export const connectPlayer = (store) => {
  const { dispatch, getState } = store;
  engine.setVolume(getState().player.volume);
  engine.setRate(getState().settings.rate);
  let shown = -1;
  let saved = 0;

  engine.connect({
    onDuration: (d) => dispatch(a.durationChanged(d)),
    onTime: (t) => {
      const second = Math.floor(t);
      if (second === shown) return;
      shown = second;
      dispatch(a.timeChanged(t));
      const { sleep } = getState().player;
      if (sleep && sleep.until !== "end" && Date.now() >= sleep.until) {
        dispatch(a.sleepSet(null));
        dispatch(pausePlayback());
      }
      if (Math.abs(second - saved) >= 15) {
        saved = second;
        dispatch(savePosition());
      }
    },
    onPlaying: () => dispatch(a.statusChanged("playing")),
    onWaiting: () => dispatch(a.statusChanged("loading")),
    onPause: () => {
      if (!getState().player.current || loop.waiting) return;
      dispatch(a.statusChanged("paused"));
      dispatch(savePosition());
    },
    onError: () => dispatch(a.statusChanged("error")),
    onEnded: () => {
      if (loop.active) return; // the last verse of a surah is being repeated
      const { repeat, current, queue, sleep } = getState().player;
      dispatch(a.heard({ track: current, seconds: 0, at: new Date().toISOString() }));
      if (sleep?.until === "end") {
        dispatch(a.sleepSet(null));
        dispatch(a.statusChanged("paused"));
      } else if (repeat === "surah") {
        engine.seek(0);
        engine.play();
      } else if (getState().settings.autoplay && nextInQueue({ queue, currentId: current.id, repeat })) {
        dispatch(playNext());
      } else {
        dispatch(a.statusChanged("paused"));
        dispatch(a.timeChanged(0));
      }
    },
  });

  connectMediaSession(store);
  window.addEventListener("pagehide", () => dispatch(savePosition()));

  let { history } = getState().player;
  let { rate } = getState().settings;
  store.subscribe(() => {
    const { player, settings } = getState();
    if (player.history !== history) writeJSON("history", player.history);
    if (settings.rate !== rate) engine.setRate(settings.rate);
    ({ history } = player);
    ({ rate } = settings);
  });
};

// Lock screen, headphones and car controls.
const connectMediaSession = (store) => {
  const session = navigator.mediaSession;
  if (!session) return;
  const { dispatch, getState, subscribe } = store;
  const actions = {
    play: () => !isActive(getState().player) && dispatch(togglePlay()),
    pause: () => isActive(getState().player) && dispatch(togglePlay()),
    nexttrack: () => dispatch(playNext()),
    previoustrack: () => dispatch(playPrevious()),
    seekto: (d) => dispatch(seekTo(d.seekTime)),
    seekbackward: (d) => dispatch(seekTo(engine.audio.currentTime - (d.seekOffset ?? 10))),
    seekforward: (d) => dispatch(seekTo(engine.audio.currentTime + (d.seekOffset ?? 10))),
  };
  for (const [name, handler] of Object.entries(actions)) {
    try {
      session.setActionHandler(name, handler);
    } catch {
      /* Older browsers support fewer actions. */
    }
  }
  let current = null;
  subscribe(() => {
    const { player } = getState();
    if (player.current !== current) {
      current = player.current;
      session.metadata = current
        ? new MediaMetadata({
            title: current.name,
            artist: current.reciter.name,
            album: "Qurani",
            artwork: [{ src: "/quranLogo.png", sizes: "546x558", type: "image/png" }],
          })
        : null;
    }
    session.playbackState = !current ? "none" : isActive(player) ? "playing" : "paused";
  });
};
