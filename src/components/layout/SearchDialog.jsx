import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PiX } from "react-icons/pi";
import { useReciters, useSuwar } from "../../hooks/useQuran";
import { useGetAllRecitersQuery, useGetSuwarQuery } from "../../services/api";
import { matches } from "../../lib/quran";
import { useT } from "../../i18n/useT";
import Avatar from "../ui/Avatar";
import { IconButton } from "../ui/Button";
import { Dialog } from "../ui/Dialog";
import Medallion from "../ui/Medallion";

const LIMIT = 8;

const Search = ({ onClose }) => {
  const { t, lang } = useT();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  // Both languages are searched, whichever one the interface is in.
  const other = lang === "ar" ? "eng" : "ar";
  const { suwar } = useSuwar();
  const { reciters } = useReciters();
  const { data: otherSuwar } = useGetSuwarQuery(other);
  const { data: otherReciters } = useGetAllRecitersQuery(other);

  const results = useMemo(() => {
    const names = (list) => new Map((list ?? []).map((x) => [x.id, x.name]));
    const s2 = names(otherSuwar);
    const r2 = names(otherReciters);
    const latin = query.replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).trim();
    const byNumber = /^\d+$/.test(latin);
    const s = suwar.filter((x) => (byNumber ? String(x.id).startsWith(latin) : matches(query, x.name, x.arabic, s2.get(x.id))));
    const r = byNumber || !query.trim() ? [] : reciters.filter((x) => matches(query, x.name, r2.get(x.id)));
    return [
      ...s.slice(0, LIMIT).map((x) => ({ key: `s${x.id}`, to: `/surah/${x.id}`, title: x.name, kind: t("surah"), lead: <Medallion n={x.id} className="size-10 text-xs" /> })),
      ...r.slice(0, LIMIT).map((x) => ({ key: `r${x.id}`, to: `/reciter/${x.id}`, title: x.name, kind: t("reciters"), lead: <Avatar reciter={x} className="size-10" /> })),
    ];
  }, [query, suwar, reciters, otherSuwar, otherReciters, t]);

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
            {item.lead}
            <span className="min-w-0 flex-1 truncate font-medium">{item.title}</span>
            <span className="text-sm text-muted">{item.kind}</span>
          </li>
        ))}
        {!results.length && query.trim() && <li className="p-6 text-center text-muted">{t("noResults", { q: query.trim() })}</li>}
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
