// The one <audio> element. The store decides what plays; this only drives it.
class AudioEngine {
  constructor() {
    this.audio = new Audio();
    this.audio.preload = "metadata";
    this.trackId = null;
    this.startAt = 0;
    this.retried = false;
  }

  connect(handlers) {
    const { audio } = this;
    audio.addEventListener("loadedmetadata", () => {
      // Resume, unless the saved place is the very end of the recording.
      if (this.startAt > 0 && this.startAt < audio.duration - 2) audio.currentTime = this.startAt;
      this.startAt = 0;
      handlers.onDuration(audio.duration);
    });
    audio.addEventListener("timeupdate", () => handlers.onTime(audio.currentTime));
    audio.addEventListener("playing", () => {
      this.retried = false;
      handlers.onPlaying();
    });
    audio.addEventListener("waiting", handlers.onWaiting);
    audio.addEventListener("pause", () => {
      if (!audio.ended) handlers.onPause();
    });
    audio.addEventListener("ended", handlers.onEnded);
    audio.addEventListener("error", () => {
      if (!audio.getAttribute("src")) return;
      if (this.retried) return handlers.onError();
      this.retried = true;
      this.startAt = audio.currentTime || this.startAt;
      audio.load();
      this.play();
    });
  }

  load(track, startAt = 0) {
    this.trackId = track.id;
    this.startAt = startAt;
    this.retried = false;
    this.audio.src = track.url;
  }

  play() {
    // A rejected play() is either an interrupted load or a real failure, which "error" reports.
    return this.audio.play().catch((e) => {
      if (e.name === "NotAllowedError") this.audio.dispatchEvent(new Event("pause"));
    });
  }

  pause() {
    this.audio.pause();
  }

  seek(seconds) {
    if (this.audio.readyState === 0) this.startAt = Math.max(0, seconds);
    else this.audio.currentTime = Math.min(Math.max(0, seconds), this.audio.duration || seconds);
  }

  setVolume(volume) {
    this.audio.volume = Math.min(1, Math.max(0, volume));
  }

  stop() {
    this.audio.pause();
    this.audio.removeAttribute("src");
    this.audio.load();
    this.trackId = null;
  }
}

export default new AudioEngine();
