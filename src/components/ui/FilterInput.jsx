import { PiMagnifyingGlass } from "react-icons/pi";

const FilterInput = ({ label, value, onChange }) => (
  <label className="relative block w-full sm:max-w-xs">
    <span className="sr-only">{label}</span>
    <PiMagnifyingGlass className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-lg text-muted" />
    <input
      type="search"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={label}
      className="h-12 w-full rounded-full border border-line bg-surface ps-11 pe-4 text-base placeholder:text-muted"
    />
  </label>
);
export default FilterInput;
