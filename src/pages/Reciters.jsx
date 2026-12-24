import { useMemo, useState } from "react";
import ReciterCard from "../components/reciters/ReciterCard";
import FilterInput from "../components/ui/FilterInput";
import { LoadError, Message, SkeletonRows } from "../components/ui/Message";
import PageHead from "../components/ui/PageHead";
import { useReciters } from "../hooks/useQuran";
import { useSeo } from "../hooks/useSeo";
import { useT } from "../i18n/useT";
import { matches } from "../lib/quran";

const Reciters = () => {
  const { t, lang, isArabic } = useT();
  const { reciters, isLoading, isError, refetch } = useReciters();
  const [query, setQuery] = useState("");
  useSeo({
    title: t("allReciters"),
    path: "/reciters",
    description: isArabic ? "استمع إلى القرآن الكريم بأصوات قرّاء من أنحاء العالم." : "Listen to the Qur'an from reciters around the world.",
  });

  const groups = useMemo(() => {
    const collator = new Intl.Collator(lang === "ar" ? "ar" : "en");
    const sorted = reciters.filter((r) => matches(query, r.name)).sort((a, b) => collator.compare(a.name.trim(), b.name.trim()));
    const byLetter = new Map();
    for (const r of sorted) {
      const letter = (r.letter || r.name.trim().charAt(0)).toUpperCase();
      if (!byLetter.has(letter)) byLetter.set(letter, []);
      byLetter.get(letter).push(r);
    }
    return [...byLetter].sort(([a], [b]) => collator.compare(a, b));
  }, [reciters, query, lang]);

  return (
    <div className="shell">
      <PageHead title={t("allReciters")} intro={reciters.length ? t("recitersIntro", { n: reciters.length }) : "\u00a0"}>
        <FilterInput label={t("filterReciters")} value={query} onChange={setQuery} />
      </PageHead>
      {isError ? (
        <LoadError onRetry={refetch} />
      ) : isLoading ? (
        <SkeletonRows count={10} className="h-20" />
      ) : groups.length ? (
        groups.map(([letter, list]) => (
          <section key={letter} aria-label={letter} className="grid gap-4 border-t border-line py-5 sm:grid-cols-[4rem_1fr]">
            <h2 className="font-display text-3xl font-semibold text-teal">{letter}</h2>
            <ul className="-mx-2 grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((r) => (
                <ReciterCard key={r.id} reciter={r} />
              ))}
            </ul>
          </section>
        ))
      ) : (
        <Message>{t("noReciter", { q: query.trim() })}</Message>
      )}
    </div>
  );
};
export default Reciters;
