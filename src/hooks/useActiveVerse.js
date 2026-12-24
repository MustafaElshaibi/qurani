import { useEffect, useState } from "react";
import engine from "../services/audioEngine";
import { verseAt } from "../lib/quran";

// The verse being recited, updated only when it changes.
export const useActiveVerse = (track, timings, isCurrent) => {
  const [verse, setVerse] = useState(null);
  useEffect(() => {
    if (!isCurrent || !timings) return;
    const update = () => setVerse(verseAt(timings, engine.audio.currentTime * 1000));
    update();
    engine.audio.addEventListener("timeupdate", update);
    return () => {
      engine.audio.removeEventListener("timeupdate", update);
      setVerse(null);
    };
  }, [track?.id, timings, isCurrent]);
  return verse;
};
