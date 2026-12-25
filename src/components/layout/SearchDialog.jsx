import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PiX } from "react-icons/pi";
import { useReciters, useSuwar } from "../../hooks/useQuran";
import { useHiddenTranslations } from "../../hooks/useReading";
import { useGetAllRecitersQuery, useGetSuwarQuery, useSearchVersesQuery } from "../../services/api";
import { READING, latinDigits, matches, verseReference } from "../../lib/quran";
import { useT } from "../../i18n/useT";
import Avatar from "../ui/Avatar";
import { IconButton } from "../ui/Button";
import { Dialog } from "../ui/Dialog";
import Medallion from "../ui/Medallion";

const LIMIT = 5;
const LONG_ENOUGH = 3; // letters before the verses are searched too

// What was typed, once typing has paused.
const useSettled = (value, ms = 350) => {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return settled;
};

const Search = ({ onClose }) => {
  const { t, lang } = useT();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  // Both languages are searched, whichever one the interface is in.
  const other = lang === "ar" ? "eng" : "ar";
  const { suwar } = useSuwar();
  const { reciters } = useReciters();
  const showMeaning = !useHiddenTranslations().includes(READING.saheeh) && lang !== "ar";
  const { data: otherSuwar } = useGetSuwarQuery(other);
  const { data: otherReciters } = useGetAllRecitersQuery(other);

  const typed = query.trim();
  const settled = useSettled(typed);
  const canSearch = (q) => q.length >= LONG_ENOUGH && /\p{L}/u.test(q);
  const verses = useSearchVersesQuery(settled, { skip: !canSearch(settled) });
  const verseData = canSearch(typed) && settled === typed ? verses.currentData : null;
  const searching = canSearch(typed) && (settled !== typed || verses.isFetching);

  const results = useMemo(() => {
    const names = (list) => new Map((list ?? []).map((x) => [x.id, x.name]));
    const s2 = names(otherSuwar);
    const r2 = names(otherReciters);
    const nameOf = (id) => suwar.find((x) => x.id === id)?.name ?? "";
    const at = verseReference(query);
    if (at)
      return [
        {
          key: "at",
          to: `/surah/${at.surah}?v=${at.verse}`,
          title: t("atVerse", { name: nameOf(at.surah), n: at.verse }),
          kind: t("goToVerse"),
          lead: <Medallion n={at.verse} className="size-10 text-xs" />,
        },
      ];
    const latin = latinDigits(query).trim();
    const byNumber = /^\d+$/.test(latin);
    const s = suwar.filter((x) => (byNumber ? String(x.id).startsWith(latin) : matches(query, x.name, x.arabic, s2.get(x.id))));
    const r = byNumber || !query.trim() ? [] : reciters.filter((x) => matches(query, x.name, r2.get(x.id)));
    return [
      ...s.slice(0, LIMIT).map((x) => ({ key: `s${x.id}`, to: `/surah/${x.id}`, title: x.name, kind: t("surah"), lead: <Medallion n={x.id} className="size-10 text-xs" /> })),
      ...r.slice(0, LIMIT).map((x) => ({ key: `r${x.id}`, to: `/reciter/${x.id}`, title: x.name, kind: t("reciters"), lead: <Avatar reciter={x} className="size-10" /> })),
      ...(verseData?.verses ?? []).map((v) => ({ key: `v${v.key}`, to: `/surah/${v.surah}?v=${v.number}`, title: t("atVerse", { name: nameOf(v.surah), n: v.number }), verse: v })),
    ];
  }, [query, suwar, reciters, otherSuwar, otherReciters, verseData, t]);

  const go = (item) => {
    if (!item) return;
    onClose();
    navigate(item.to);
  };

  const onKeyDown = (e) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (step && results.length) {
      e.preventDefault();
      const next = (active + step + results.length) % results.length;
      setActive(next);
      document.getElementById(`result-${next}`)?.scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter") {
      e.preventDefault();
      go(results[active]);
    }
  };

  return (
    <div className="flex max-h-[inherit] flex-col">
      <div className="flex items-center gap-1 border-b border-line p-2">
        <input
          autoFocus
          type="search"
          role="combobox"
          aria-expanded="true"
          aria-controls="search-results"
          aria-activedescendant={results.length ? `result-${active}` : undefined}
          aria-label={t("searchHint")}
          placeholder={t("searchHint")}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          onKeyDown={onKeyDown}
          className="h-12 min-w-0 flex-1 bg-transparent px-3 text-lg outline-none placeholder:text-muted"
        />
        <IconButton label={t("close")} onClick={onClose}>
          <PiX />
        </IconButton>
      </div>
      <ul id="search-results" role="listbox" aria-label={t("search")} className="overflow-y-auto p-2">
        {results.map((item, i) => (
          <li
            key={item.key}
            id={`result-${i}`}
            role="option"
            aria-selected={i === active}
            onClick={() => go(item)}
            onPointerMove={() => setActive(i)}
            className={`flex cursor-pointer items-center gap-3 rounded-lg p-2.5 ${i === active ? "bg-sunken" : ""}`}
          >
            {item.verse ? (
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium text-teal">{item.title}</span>
                <span lang="ar" dir="rtl" className="quran block truncate text-xl leading-loose [--verse-size:1.25rem]">
                  {item.verse.text}
                </span>
                {showMeaning && (
                  <span lang="en" className="line-clamp-2 text-sm text-muted">
                    {item.verse.meaning}
                  </span>
                )}
              </span>
            ) : (
              <>
                {item.lead}
                <span className="min-w-0 flex-1 truncate font-medium">{item.title}</span>
                <span className="text-sm text-muted">{item.kind}</span>
              </>
            )}
          </li>
        ))}
        {searching && (
          <li role="status" className="p-4 text-center text-sm text-muted">
            {t("searchingVerses")}
          </li>
        )}
        {!searching && verses.isError && canSearch(typed) && <li className="p-4 text-center text-sm text-muted">{t("verseSearchFailed")}</li>}
        {!results.length && !searching && query.trim() && <li className="p-6 text-center text-muted">{t("noResults", { q: query.trim() })}</li>}
      </ul>
    </div>
  );
};

const SearchDialog = ({ open, onClose }) => {
  const { t } = useT();
  return (
    <Dialog
      open={open}
      onClose={onClose}
      label={t("search")}
      className="mt-[8vh] max-h-[70dvh] w-[min(38rem,calc(100vw-1.5rem))] overflow-hidden rounded-2xl"
    >
      <Search onClose={onClose} />
    </Dialog>
  );
};
export default SearchDialog;
