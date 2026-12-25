import { useMemo, useState } from "react";
import SurahRow from "../components/quran/SurahRow";
import FilterInput from "../components/ui/FilterInput";
import { LoadError, Message, SkeletonRows } from "../components/ui/Message";
import PageHead from "../components/ui/PageHead";
import { useSuwar } from "../hooks/useQuran";
import { useSeo } from "../hooks/useSeo";
import { useT } from "../i18n/useT";
import { matches } from "../lib/quran";

const Surahs = () => {
  const { t, isArabic } = useT();
  const { suwar, isError, refetch } = useSuwar();
  const [query, setQuery] = useState("");
  useSeo({
    title: isArabic ? "فهرس سور القرآن الكريم كاملة" : "All 114 surahs of the Qur’an",
    path: "/chapters",
    crumbs: [["/chapters", t("surahs")]],
    description: isArabic ? "سور القرآن الكريم كلها، ١١٤ سورة، للقراءة بالرسم العثماني والاستماع بأصوات أشهر القرّاء." : "Every surah of the Qur’an, to read in Arabic and in translation, and to listen to from well-known reciters.",
  });
  const shown = useMemo(() => {
    const latin = query.replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).trim();
    return suwar.filter((s) => (/^\d+$/.test(latin) ? s.id === Number(latin) : matches(query, s.name, s.arabic)));
  }, [suwar, query]);

  return (
    <div className="shell">
      <PageHead title={t("allSurahs")} intro={suwar.length ? t("surahsIntro", { n: suwar.length }) : "\u00a0"}>
        <FilterInput label={t("filterSurahs")} value={query} onChange={setQuery} />
      </PageHead>
      {isError ? (
        <LoadError onRetry={refetch} />
      ) : !suwar.length ? (
        <SkeletonRows count={12} />
      ) : shown.length ? (
        <ul className="grid gap-x-12 border-t border-line md:grid-cols-2 xl:grid-cols-3">
          {shown.map((s) => (
            <SurahRow key={s.id} surah={s} />
          ))}
        </ul>
      ) : (
        <Message>{t("noSurah", { q: query.trim() })}</Message>
      )}
    </div>
  );
};
export default Surahs;
