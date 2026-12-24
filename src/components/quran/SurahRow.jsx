import { memo } from "react";
import { Link } from "react-router-dom";
import { useT } from "../../i18n/useT";
import Medallion from "../ui/Medallion";

const SurahRow = ({ surah }) => {
  const { t, isArabic } = useT();
  const pages =
    surah.start_page === surah.end_page
      ? t("page", { n: surah.start_page })
      : t("pages", { a: surah.start_page, b: surah.end_page });
  return (
    <li className="lazy-row border-b border-line">
      <Link to={`/surah/${surah.id}`} className="group flex items-center gap-4 rounded-lg py-3">
        <Medallion n={surah.id} />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium group-hover:text-accent">{surah.name}</span>
          <span className="block truncate text-sm text-muted">
            {t(surah.makkia ? "makki" : "madani")}
            {t("comma")}
            {pages.toLowerCase()}
          </span>
        </span>
        {!isArabic && (
          <span lang="ar" dir="rtl" className="font-display text-2xl text-ink">
            {surah.arabic}
          </span>
        )}
      </Link>
    </li>
  );
};
export default memo(SurahRow);
