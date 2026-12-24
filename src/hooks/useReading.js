import { useSelector } from "react-redux";
import { defaultReading } from "../lib/quran";

// How the text is laid out and what stands under it, falling back to what suits the language.
export const useReading = () => {
  const { lang, reading, layout } = useSelector((s) => s.settings);
  return {
    reading: reading ?? defaultReading(lang),
    layout: layout ?? (lang === "ar" ? "pages" : "verses"),
  };
};
