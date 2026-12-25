import { Fragment, memo } from "react";
import { PiCopy } from "react-icons/pi";
import { useT } from "../../i18n/useT";
import { toast } from "../../lib/toast";
import { IconButton } from "../ui/Button";
import SaveVerse from "./SaveVerse";
import VerseNumber from "./VerseNumber";
import VerseText from "./VerseText";

const PageMark = ({ page, juz }) => {
  const { t } = useT();
  return (
    <li className="flex items-center gap-3 pt-6 pb-1 text-sm text-muted">
      <span className="h-px flex-1 bg-line" />
      {t("page", { n: page })}
      {t("comma")}
      {t("juz", { n: juz })}
      <span className="h-px flex-1 bg-line" />
    </li>
  );
};

const onHover = "text-muted sm:opacity-0 sm:group-hover/verse:opacity-100 sm:focus-visible:opacity-100";

const Verse = memo(({ verse, surah, active, marked, word, meaning, about, onPlay }) => {
  const { t } = useT();
  const copy = () => {
    const text = [verse.text, meaning, `(${surah.name} ${verse.key})`].filter(Boolean).join("\n");
    navigator.clipboard.writeText(text).then(
      () => toast(t("copied")),
      () => toast(t("copyFailed")),
    );
  };
  return (
    <li
      data-verse={verse.number}
      aria-current={active ? "true" : undefined}
      className={`group/verse scroll-mt-36 border-b border-line px-1 py-5 transition-colors duration-500 sm:px-4 ${active ? "bg-mark" : marked ? "verse-found" : ""}`}
    >
      <div dir="rtl" className="flex items-start gap-3 sm:gap-5">
        <p lang="ar" className="quran min-w-0 flex-1">
          <VerseText text={verse.text} word={word} />
        </p>
        <VerseNumber n={verse.number} active={active} onPlay={onPlay} className="mt-3" />
      </div>
      <div className="flex items-end gap-3">
        <div className="min-w-0 flex-1">
          {meaning && (
            <p lang={about.language} dir={about.direction} className="mt-2 max-w-[70ch] leading-relaxed text-muted">
              {meaning}
            </p>
          )}
          {verse.sajdah && <p className="mt-2 text-sm font-medium text-teal">{t("sajdah")}</p>}
        </div>
        {/* The page as built keeps room for the two buttons, which need a script. */}
        <span className="-my-2 -me-2 flex h-11 w-22 shrink-0">
          {!import.meta.env.SSR && (
            <>
              <SaveVerse verse={verse.key} name={t("atVerse", { name: surah.name, n: verse.number })} className={onHover} />
              <IconButton label={t("copyVerse", { n: verse.number })} onClick={copy} className={onHover}>
                <PiCopy className="text-lg" />
              </IconButton>
            </>
          )}
        </span>
      </div>
    </li>
  );
});
Verse.displayName = "Verse";

// One verse under another, each with its meaning. A line marks where a page of the mushaf ends.
const VerseList = ({ verses, surah, meanings, recited, word, marked, onPlay }) => (
  <ol className="mt-2">
    {verses.map((v, i) => (
      <Fragment key={v.key}>
        {i > 0 && v.page !== verses[i - 1].page && <PageMark page={v.page} juz={v.juz} />}
        <Verse
          verse={v}
          surah={surah}
          active={recited === v.number}
          marked={marked === v.number}
          word={recited === v.number ? word : null}
          meaning={meanings?.texts[v.number]}
          about={meanings}
          onPlay={onPlay}
        />
      </Fragment>
    ))}
  </ol>
);
export default VerseList;
