import { memo } from "react";
import { surahIds } from "../../lib/quran";
import { useT } from "../../i18n/useT";
import Avatar from "../ui/Avatar";
import { Link } from "../ui/Link";

const ReciterCard = ({ reciter }) => {
  const { t } = useT();
  const count = Math.max(...reciter.moshaf.map((m) => surahIds(m).length));
  return (
    <li className="min-w-0">
      <Link to={`/reciter/${reciter.id}`} className="group flex items-center gap-3 rounded-xl p-2 transition-colors hover:bg-sunken">
        <span data-morph="reciter-photo" className="inline-grid shrink-0 rounded-full">
          <Avatar reciter={reciter} className="size-16 text-2xl transition-transform duration-300 group-hover:scale-105" />
        </span>
        <span className="min-w-0">
          <span className="line-clamp-2 leading-snug font-medium">{reciter.name}</span>
          <span className="block text-sm text-muted">{t("surahCount", { n: count })}</span>
        </span>
      </Link>
    </li>
  );
};
export default memo(ReciterCard);
