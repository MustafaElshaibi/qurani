import { useSelector } from "react-redux";
import { offeredReading } from "../lib/quran";
import { readJSON } from "../lib/storage";
import { HIDDEN_KEY, useGetHiddenTranslationsQuery } from "../services/api";
import { accountsEnabled } from "../services/supabase";

const lastKnown = readJSON(HIDDEN_KEY, []);

// The translations an administrator has hidden. Until the answer comes, and without a connection, the last one counts.
export const useHiddenTranslations = () => useGetHiddenTranslationsQuery(undefined, { skip: !accountsEnabled }).data ?? lastKnown;

// How the text is laid out and what stands under it, falling back to what suits the language.
// A choice that was hidden since stays saved, so it returns if it is shown again.
export const useReading = () => {
  const { lang, reading, layout } = useSelector((s) => s.settings);
  const hidden = useHiddenTranslations();
  return {
    reading: offeredReading(reading, lang, hidden),
    choiceHidden: hidden.includes(reading),
    layout: layout ?? (lang === "ar" ? "pages" : "verses"),
  };
};
