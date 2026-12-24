import { useMemo } from "react";
import { TOTAL_PAGES, mainSurahOnPage } from "../../lib/quran";
import { useT } from "../../i18n/useT";

// The edge of a closed mushaf: one line per page, 604 in all, read right to left in both
// languages. Teal pages are Makkan, sky pages Madinan; the first page of a surah stands taller.
const usePaths = (suwar) =>
  useMemo(() => {
    const makki = [];
    const madani = [];
    for (let page = 1; page <= TOTAL_PAGES; page++) {
      const s = mainSurahOnPage(suwar, page);
      const x = TOTAL_PAGES - page + 0.5;
      const top = s?.start_page === page ? 4 : 16;
      (s?.makkia ? makki : madani).push(`M${x} ${top}V60`);
    }
    return { makki: makki.join(""), madani: madani.join("") };
  }, [suwar]);

const MushafEdge = ({ suwar, page, range, onChange, className = "h-24" }) => {
  const { t, num } = useT();
  const paths = usePaths(suwar);
  const surah = mainSurahOnPage(suwar, page);
  const [from, to] = range ?? [page, page];
  const width = Math.max(to - from + 1, 2.5);

  return (
    <div dir="ltr" className={`relative ${className}`}>
      <svg viewBox={`0 0 ${TOTAL_PAGES} 64`} preserveAspectRatio="none" className="edge-open size-full" aria-hidden="true">
        <path d={paths.makki} stroke="#3fb4c2" strokeWidth="0.55" />
        <path d={paths.madani} stroke="#c5dbef" strokeWidth="0.55" />
        <rect y="0" width={width} height="64" fill="#ffb000" className="transition-transform duration-200 ease-out" style={{ transform: `translateX(${TOTAL_PAGES - from + 1 - width}px)` }} />
      </svg>
      {onChange && (
        <input
          type="range"
          dir="rtl"
          min={1}
          max={TOTAL_PAGES}
          value={page}
          onChange={(e) => onChange(Number(e.target.value))}
          aria-label={t("spineLabel")}
          aria-valuetext={`${t("page", { n: page })}${t("comma")}${surah?.name ?? ""}`}
          title={num(page)}
          className="edge-input absolute inset-0 size-full cursor-ew-resize opacity-0"
        />
      )}
    </div>
  );
};
export default MushafEdge;
