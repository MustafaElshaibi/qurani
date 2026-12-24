import { Link } from "./Link";

const looks = {
  primary: "bg-accent text-on-accent hover:opacity-90",
  quiet: "bg-sunken text-ink hover:bg-line",
  leaf: "bg-leaf text-lapis-deep hover:opacity-90",
  onLapis: "border border-sky/40 text-white hover:bg-white/10",
  danger: "bg-danger text-ground hover:opacity-90",
};
const base =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold transition active:scale-[0.97] disabled:opacity-50";

export const Button = ({ look = "primary", className = "", to, ...props }) =>
  to ? (
    <Link to={to} className={`${base} ${looks[look]} ${className}`} {...props} />
  ) : (
    <button type="button" className={`${base} ${looks[look]} ${className}`} {...props} />
  );

// Icon only, so a label for screen readers is required.
export const IconButton = ({ label, className = "", children, ...props }) => (
  <button
    type="button"
    aria-label={label}
    title={label}
    className={`inline-grid size-11 shrink-0 place-items-center rounded-full text-xl transition hover:bg-sunken active:scale-90 disabled:opacity-40 ${className}`}
    {...props}
  >
    {children}
  </button>
);
