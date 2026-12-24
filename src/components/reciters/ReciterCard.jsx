import { memo } from "react";
import { Link } from "react-router-dom";
import { surahIds } from "../../lib/quran";
import { useT } from "../../i18n/useT";
import Avatar from "../ui/Avatar";

const ReciterCard = ({ reciter }) => {
  const { t } = useT();
  const count = Math.max(...reciter.moshaf.map((m) => surahIds(m).length));
  return (
    <li className="min-w-0">
      <Link to={`/reciter/${reciter.id}`} className="group flex items-center gap-3 rounded-xl p-2 hover:bg-sunken">
        <Avatar reciter={reciter} className="size-16 text-2xl" />
        <span className="min-w-0">
          <span className="line-clamp-2 leading-snug font-medium">{reciter.name}</span>
          <span className="block text-sm text-muted">{t("surahCount", { n: count })}</span>
        </span>
      </Link>
    </li>
  );
};
export default memo(ReciterCard);
