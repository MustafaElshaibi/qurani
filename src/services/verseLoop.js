import engine from "./audioEngine";
import { nextStep } from "../lib/quran";

const CHECK_MS = 40; // the audio's own ticks come four times a second, too few to stop between verses

// Repeats verses of the recording that is loaded.
class VerseLoop {
  active = false;
  waiting = false; // in the silence after a verse

  start({ segments, each, rounds, gap, onStep }) {
    this.stop();
    Object.assign(this, { segments, each, rounds, gap, onStep, active: true, at: { index: 0, pass: 1, round: 1 } });
    this.enter();
    this.timer = setInterval(() => this.check(), CHECK_MS);
  }

  enter() {
    const { verse, start } = this.segments[this.at.index];
    engine.seek(start);
    this.arrived = false;
    this.onStep({ verse, pass: this.at.pass, each: this.each, round: this.at.round, rounds: this.rounds });
  }

  check() {
    const { audio } = engine;
    if (this.waiting || audio.readyState === 0 || audio.seeking) return;
    const { start, end } = this.segments[this.at.index];
    // Until the jump to this verse has landed, the clock still shows the place before it.
    if (!this.arrived) this.arrived = audio.currentTime >= start - 0.3 && audio.currentTime < end;
    if (!this.arrived || (audio.currentTime < end - 0.03 && !audio.ended)) return;
    this.verseEnded(end - start);
  }

  verseEnded(seconds) {
    const next = nextStep(this.at, { count: this.segments.length, each: this.each, rounds: this.rounds });
    if (!next) {
      this.stop();
      engine.pause();
      return;
    }
    this.at = next;
    if (!this.gap) {
      this.enter();
      if (engine.audio.paused) engine.play();
      return;
    }
    this.waiting = true;
    engine.pause();
    this.pauseTimer = setTimeout(() => this.resume(), this.gap === "verse" ? (seconds * 1000) / engine.audio.playbackRate : this.gap * 1000);
  }

  // Pressing pause during the silence keeps it silent.
  hold() {
    clearTimeout(this.pauseTimer);
  }

  resume() {
    clearTimeout(this.pauseTimer);
    if (!this.waiting) return;
    this.enter();
    engine.play();
    setTimeout(() => {
      this.waiting = false;
    });
  }

  stop() {
    clearInterval(this.timer);
    clearTimeout(this.pauseTimer);
    if (!this.active) return;
    this.active = false;
    this.waiting = false;
    this.onStep(null);
  }
}

export default new VerseLoop();
