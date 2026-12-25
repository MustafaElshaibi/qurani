import { useMemo } from "react";
import { useDispatch } from "react-redux";
import { useHiddenTranslations, useReading } from "../../hooks/useReading";
import { useT } from "../../i18n/useT";
import { READING } from "../../lib/quran";
import { useGetTranslationsQuery } from "../../services/api";
import { settingsChanged } from "../../store/settingsSlice";

const FIRST = { ar: ["ar", "en"], eng: ["en", "ar"] };

// Chooses what stands under each verse. The two usual answers are there before the full list arrives.
const ReadingSelect = ({ className = "" }) => {
  const { t, lang } = useT();
  const dispatch = useDispatch();
  const { reading } = useReading();
  const { data: translations } = useGetTranslationsQuery();
  const hidden = useHiddenTranslations();

  const groups = useMemo(() => {
    const known = [
      { reading: READING.muyassar, name: { ar: "التفسير الميسر", eng: "Al-Tafsir al-Muyassar" }, language: "ar", languageName: { ar: "العربية", eng: "Arabic" }, native: "العربية" },
      { reading: READING.saheeh, name: { ar: "صحيح إنترناشيونال", eng: "Saheeh International" }, language: "en", languageName: { ar: "English", eng: "English" }, native: "English" },
    ];
    const byLanguage = new Map();
    for (const x of [...known, ...(translations ?? []).filter((x) => x.reading !== READING.saheeh)]) {
      const name = x.languageName[lang] || x.language;
      if (hidden.includes(x.reading)) continue;
      if (!byLanguage.has(x.language))
        byLanguage.set(x.language, { language: x.language, label: x.native && x.native !== name ? `${name} (${x.native})` : name, items: [] });
      byLanguage.get(x.language).items.push(x);
    }
    const rank = (g) => (FIRST[lang].indexOf(g.language) + 1 || 9);
    return [...byLanguage.values()].sort((a, b) => rank(a) - rank(b) || a.label.localeCompare(b.label));
  }, [translations, hidden, lang]);

  // A saved choice stays selected while the list is loading.
  const listed = reading === READING.none || groups.some((g) => g.items.some((x) => x.reading === reading));
  return (
    <label className={`block ${className}`}>
      <span className="sr-only">{t("underVerse")}</span>
      <select
        value={reading}
        onChange={(e) => dispatch(settingsChanged({ reading: e.target.value }))}
        className="size-full min-w-0 rounded-full border border-line bg-surface px-4 text-base transition-colors hover:border-accent sm:text-sm"
      >
        <option value={READING.none}>{t("arabicOnly")}</option>
        {!listed && <option value={reading}>{t("loading")}</option>}
        {groups.map((g) => (
          <optgroup key={g.language} label={g.label}>
            {g.items.map((x) => (
              <option key={x.reading} value={x.reading}>
                {x.name[lang]}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </label>
  );
};
export default ReadingSelect;
