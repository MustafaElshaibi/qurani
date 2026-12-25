import { useDeferredValue, useMemo, useState } from "react";
import ReciterCard from "../components/reciters/ReciterCard";
import { Button } from "../components/ui/Button";
import FilterInput from "../components/ui/FilterInput";
import { LoadError, Message, SkeletonRows } from "../components/ui/Message";
import PageHead from "../components/ui/PageHead";
import { useReciterProfiles, useReciters } from "../hooks/useQuran";
import { useSeo } from "../hooks/useSeo";
import { useT } from "../i18n/useT";
import { filterReciters, riwayahName, surahIds } from "../lib/quran";

const STYLES = ["murattal", "mujawwad", "teaching"];
const NO_FILTERS = { query: "", riwayah: null, style: null, complete: false, withPhoto: false };

const Chip = ({ on, onClick, children }) => (
  <button
    type="button"
    aria-pressed={on}
    onClick={onClick}
    className={`min-h-11 shrink-0 rounded-full px-4 text-sm font-medium transition-colors ${on ? "bg-accent text-on-accent" : "bg-sunken hover:bg-line"}`}
  >
    {children}
  </button>
);

const Reciters = () => {
  const { t, lang, isArabic } = useT();
  const { reciters, isLoading, isError, refetch } = useReciters();
  const profiles = useReciterProfiles();
  const [filters, setFilters] = useState(NO_FILTERS);
  const used = useDeferredValue(filters); // typing stays quick while the long list catches up
  const set = (change) => setFilters((f) => ({ ...f, ...change }));
  useSeo({
    title: isArabic ? "قرّاء القرآن الكريم: استمع بأصواتهم" : "Qur’an reciters to listen to",
    path: "/reciters",
    crumbs: [["/reciters", t("reciters")]],
    description: isArabic ? "استمع إلى القرآن الكريم بأصوات أكثر من ٢٠٠ قارئ من أنحاء العالم، بروايات متعددة، مرتلًا ومجودًا." : "Listen to the Qur’an from more than 200 reciters around the world, in several riwayahs, murattal and mujawwad.",
  });

  const photos = useMemo(() => new Set(Object.values(profiles).filter((p) => p.photo).map((p) => p.reciter_id)), [profiles]);
  const riwayahs = useMemo(() => {
    const names = new Map();
    const count = new Map();
    for (const r of reciters)
      for (const m of r.moshaf) {
        if (!names.has(m.rewaya_id)) names.set(m.rewaya_id, riwayahName(m));
        count.set(m.rewaya_id, (count.get(m.rewaya_id) ?? 0) + 1);
      }
    return [...names].sort((a, b) => count.get(b[0]) - count.get(a[0]));
  }, [reciters]);
  const recordings = useMemo(() => reciters.reduce((n, r) => n + r.moshaf.reduce((k, m) => k + surahIds(m).length, 0), 0), [reciters]);

  const { groups, total } = useMemo(() => {
    const collator = new Intl.Collator(lang === "ar" ? "ar" : "en");
    const found = filterReciters(reciters, { ...used, photos: used.withPhoto ? photos : null }).sort((a, b) => collator.compare(a.name, b.name));
    const byLetter = new Map();
    for (const r of found) {
      const letter = (r.letter || r.name.charAt(0)).toUpperCase();
      if (!byLetter.has(letter)) byLetter.set(letter, []);
      byLetter.get(letter).push(r);
    }
    return { groups: [...byLetter].sort(([a], [b]) => collator.compare(a, b)), total: found.length };
  }, [reciters, used, photos, lang]);

  const filtered = JSON.stringify(used) !== JSON.stringify(NO_FILTERS);

  return (
    <div className="shell">
      <PageHead title={t("allReciters")} intro={reciters.length ? t("recitersIntro", { n: reciters.length, r: recordings }) : "\u00a0"}>
        <FilterInput label={t("filterReciters")} value={filters.query} onChange={(query) => set({ query })} />
      </PageHead>
      {isError ? (
        <LoadError onRetry={refetch} />
      ) : isLoading ? (
        <SkeletonRows count={10} className="h-20" />
      ) : (
        <>
          <div role="group" aria-label={t("filters")} className="flex flex-wrap items-center gap-2 pb-4">
            <label className="min-w-0 max-sm:w-full">
              <span className="sr-only">{t("riwayah")}</span>
              <select
                value={filters.riwayah ?? ""}
                onChange={(e) => set({ riwayah: Number(e.target.value) || null })}
                className="h-11 w-full max-w-full rounded-full border border-line bg-surface px-4 text-base sm:max-w-64 sm:text-sm"
              >
                <option value="">{t("everyRiwayah")}</option>
                {riwayahs.map(([id, name]) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            {STYLES.map((style) => (
              <Chip key={style} on={filters.style === style} onClick={() => set({ style: filters.style === style ? null : style })}>
                {t(style)}
              </Chip>
            ))}
            <Chip on={filters.complete} onClick={() => set({ complete: !filters.complete })}>
              {t("complete")}
            </Chip>
            {photos.size > 0 && (
              <Chip on={filters.withPhoto} onClick={() => set({ withPhoto: !filters.withPhoto })}>
                {t("withPhoto")}
              </Chip>
            )}
          </div>
          <p role="status" className="pb-3 text-sm text-muted empty:hidden">
            {filtered && total > 0 && t("shownOf", { n: total, all: reciters.length })}
          </p>
          {groups.length ? (
            groups.map(([letter, list]) => (
              <section
                key={letter}
                aria-label={letter}
                className="grid gap-4 border-t border-line py-5 sm:grid-cols-[4rem_1fr]"
                style={{ contentVisibility: "auto", containIntrinsicSize: `auto ${list.length * 5 + 3}rem` }}
              >
                <h2 className="font-display text-3xl font-semibold text-teal">{letter}</h2>
                <ul className="-mx-2 grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
                  {list.map((r) => (
                    <ReciterCard key={r.id} reciter={r} />
                  ))}
                </ul>
              </section>
            ))
          ) : (
            <Message action={<Button look="quiet" onClick={() => setFilters(NO_FILTERS)}>{t("clearFilters")}</Button>}>
              {used.query.trim() ? t("noReciter", { q: used.query.trim() }) : t("noReciterFits")}
            </Message>
          )}
        </>
      )}
    </div>
  );
};
export default Reciters;
