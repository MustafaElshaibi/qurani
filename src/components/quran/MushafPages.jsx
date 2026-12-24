import { memo, useMemo } from "react";
import { useT } from "../../i18n/useT";
import { groupByPage } from "../../lib/quran";
import VerseNumber from "./VerseNumber";
import VerseText from "./VerseText";

const Verse = memo(({ verse, active, marked, word, onPlay }) => (
  <>
    <span data-verse={verse.number} aria-current={active ? "true" : undefined} className={`verse-run ${active ? "verse-on" : marked ? "verse-found" : ""}`}>
      <VerseText text={verse.text} word={word} />
    </span>
    <VerseNumber n={verse.number} active={active} onPlay={onPlay} size="size-[1.35em] text-[0.42em]/none" className="mx-[0.15em] inline-block align-middle text-[0.95em] leading-none" />{" "}
  </>
));
Verse.displayName = "Verse";

// The verses run on as they do in print, cut where the pages of the Madinah mushaf are cut.
const MushafPages = ({ verses, recited, word, marked, onPlay }) => {
  const { t } = useT();
  const pages = useMemo(() => groupByPage(verses), [verses]);
  return pages.map((p) => (
    <section key={p.page ?? 0} className="border-b border-line py-6">
      <p lang="ar" dir="rtl" className="quran text-justify">
        {p.verses.map((v) => (
          <Verse key={v.key} verse={v} active={recited === v.number} marked={marked === v.number} word={recited === v.number ? word : null} onPlay={onPlay} />
        ))}
      </p>
      {p.page && (
        <p className="mt-4 text-center text-sm text-muted">
          {t("page", { n: p.page })}
          {t("comma")}
          {t("juz", { n: p.juz })}
        </p>
      )}
    </section>
  ));
};
export default MushafPages;
