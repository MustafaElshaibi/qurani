import { useT } from "../../i18n/useT";
import Medallion from "../ui/Medallion";

// The number that closes a verse. Where the recitation has verse times, pressing it plays from there.
const VerseNumber = ({ n, active, onPlay, className = "", size }) => {
  const { t } = useT();
  const star = <Medallion n={n} active={active} className={size} />;
  if (!onPlay) return <span className={className}>{star}</span>;
  return (
    <button
      type="button"
      onClick={() => onPlay(n)}
      aria-label={t("playFromVerse", { n })}
      title={t("playFromVerse", { n })}
      className={`rounded-full transition-transform hover:scale-110 active:scale-95 ${className}`}
    >
      {star}
    </button>
  );
};
export default VerseNumber;
