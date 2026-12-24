import { useT } from "../../i18n/useT";

// The eight-pointed star that marks sections in a printed mushaf, holding a number.
const Medallion = ({ n, active = false, className = "size-11 text-sm" }) => {
  const { num } = useT();
  return (
    <span className={`relative inline-grid shrink-0 place-items-center font-medium text-gold ${className}`}>
      <svg viewBox="0 0 48 48" className={`absolute inset-0 size-full transition-transform duration-700 ease-out ${active ? "rotate-45" : ""}`} fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
        <rect x="9" y="9" width="30" height="30" />
        <rect x="9" y="9" width="30" height="30" transform="rotate(45 24 24)" />
      </svg>
      <span className="relative tabular-nums">{num(n)}</span>
    </span>
  );
};
export default Medallion;
