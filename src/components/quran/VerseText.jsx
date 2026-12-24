import { memo, useMemo } from "react";
import { splitWords } from "../../lib/quran";

// One verse. Only while a word of it is being recited is it cut into words; the text itself is never changed.
const VerseText = ({ text, word }) => {
  const words = useMemo(() => (word ? splitWords(text) : null), [text, word]);
  if (!words) return text;
  return words.map((w, i) => (
    <span key={i}>
      {i > 0 && " "}
      <span className={w.word === word ? "word-now" : undefined}>{w.text}</span>
    </span>
  ));
};
export default memo(VerseText);
