import { useEffect, useState } from "react";
import engine from "../services/audioEngine";
import { verseAt, wordAt } from "../lib/quran";

const NOTHING = { verse: null, word: null };

// The verse and word being recited, updated only when they change.
export const useRecited = (track, timings, words, isCurrent) => {
  const [recited, setRecited] = useState(NOTHING);
  useEffect(() => {
    if (!isCurrent || !timings) return;
    const { audio } = engine;
    let frame = 0;
    const update = () => {
      const ms = audio.currentTime * 1000;
      const verse = verseAt(timings, ms);
      const at = wordAt(words, ms);
      const word = at && at.ayah === verse ? at.word : null;
      setRecited((r) => (r.verse === verse && r.word === word ? r : { verse, word }));
    };
    // Words are short, so they are followed on every frame; verses need only the audio's own ticks.
    const follow = () => {
      update();
      frame = audio.paused ? 0 : requestAnimationFrame(follow);
    };
    const start = () => {
      if (words && !frame) frame = requestAnimationFrame(follow);
    };
    update();
    if (!audio.paused) start();
    audio.addEventListener("timeupdate", update);
    audio.addEventListener("playing", start);
    return () => {
      cancelAnimationFrame(frame);
      audio.removeEventListener("timeupdate", update);
      audio.removeEventListener("playing", start);
      setRecited(NOTHING);
    };
  }, [track?.id, timings, words, isCurrent]);
  return recited;
};
