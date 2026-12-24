import { createSlice } from "@reduxjs/toolkit";
import engine from "../services/audioEngine";
import { nextInQueue, previousInQueue, shuffled } from "../lib/quran";
import { readJSON, writeJSON } from "../lib/storage";

const REPEAT = ["none", "playlist", "surah"];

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
  positions: readJSON("playbackPositions", {}),
  last: readJSON("lastTrack", null),
};

const slice = createSlice({
  name: "player",
  initialState,
  reducers: {
    trackLoaded(state, { payload }) {
      const { track, queue } = payload;
      state.current = track;
      state.last = track;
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
    positionSaved(state, { payload }) {
      if (payload.seconds > 0) state.positions[payload.id] = payload.seconds;
      else delete state.positions[payload.id];
    },
    positionsReplaced(state, { payload }) {
      state.positions = payload;
    },
    historyCleared(state) {
      state.positions = {};
      state.last = null;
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
    },
  },
});

const a = slice.actions;
export const { historyCleared, positionsReplaced, repeatCycled, shuffleToggled } = a;
export default slice.reducer;

export const isActive = (player) => player.status === "playing" || player.status === "loading";

const savePosition = () => (dispatch, getState) => {
  const { current, duration } = getState().player;
  if (!current || engine.trackId !== current.id) return;
  const seconds = Math.floor(engine.audio.currentTime);
  const finished = duration > 0 && seconds >= duration - 2;
  dispatch(a.positionSaved({ id: current.id, seconds: finished ? 0 : seconds }));
};

// Plays `track`. Pass `queue` when it starts a new list, `startAt` (seconds) to skip the saved place.
export const playTrack = ({ track, queue, startAt }) => (dispatch, getState) => {
  dispatch(savePosition());
  const from = startAt ?? getState().player.positions[track.id] ?? 0;
  dispatch(a.trackLoaded({ track, queue, startAt: from }));
  engine.load(track, from);
  engine.play();
};

export const togglePlay = () => (dispatch, getState) => {
  const { player } = getState();
  if (!player.current) return;
  if (player.status === "error") {
    dispatch(playTrack({ track: player.current }));
  } else if (isActive(player)) {
    engine.pause();
  } else {
    dispatch(a.statusChanged("loading"));
    engine.play();
  }
};

export const pausePlayback = () => (dispatch, getState) => {
  if (isActive(getState().player)) engine.pause();
};

export const seekTo = (seconds) => (dispatch) => {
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
  engine.stop();
  dispatch(a.playerClosed());
};

export const connectPlayer = (store) => {
  const { dispatch, getState } = store;
  engine.setVolume(getState().player.volume);
  let shown = -1;
  let saved = 0;

  engine.connect({
    onDuration: (d) => dispatch(a.durationChanged(d)),
    onTime: (t) => {
      const second = Math.floor(t);
      if (second === shown) return;
      shown = second;
      dispatch(a.timeChanged(t));
      if (Math.abs(second - saved) >= 15) {
        saved = second;
        dispatch(savePosition());
      }
    },
    onPlaying: () => dispatch(a.statusChanged("playing")),
    onWaiting: () => dispatch(a.statusChanged("loading")),
    onPause: () => {
      if (!getState().player.current) return;
      dispatch(a.statusChanged("paused"));
      dispatch(savePosition());
    },
    onError: () => dispatch(a.statusChanged("error")),
    onEnded: () => {
      const { repeat, current, queue } = getState().player;
      dispatch(a.positionSaved({ id: current.id, seconds: 0 }));
      if (repeat === "surah") {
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

  let last = getState().player;
  store.subscribe(() => {
    const now = getState().player;
    if (now.positions !== last.positions) writeJSON("playbackPositions", now.positions);
    if (now.last !== last.last) writeJSON("lastTrack", now.last);
    last = now;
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
