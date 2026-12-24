import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useLocation } from "react-router-dom";
import { PiGearSix, PiMagnifyingGlass, PiUserCircle } from "react-icons/pi";
import { useT } from "../../i18n/useT";
import { accountsEnabled } from "../../services/supabase";
import { IconButton } from "../ui/Button";
import LanguageSwitch from "./LanguageSwitch";
import SearchDialog from "./SearchDialog";
import { nav } from "./nav";
import { Link, NavLink } from "../ui/Link";

const iconLink = "inline-grid size-11 place-items-center rounded-full text-xl hover:bg-sunken";

const Header = () => {
  const { t, isArabic } = useT();
  const user = useSelector((s) => s.auth.user);
  const [searching, setSearching] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => setSearching(false), [pathname]);
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.target.closest("input, textarea, select, dialog")) return;
      e.preventDefault();
      setSearching(true);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <header className="site-header sticky top-0 z-30 border-b border-line bg-ground">
      <div className="shell flex h-16 items-center gap-2">
        <Link to="/" className="me-auto flex items-center gap-2.5 rounded-lg md:me-6">
          <img src="/quranLogo.svg" alt="" width="40" height="40" className="size-10" />
          <span className="font-display text-2xl font-semibold">{isArabic ? "قرآني" : "Qurani"}</span>
        </Link>
        <nav aria-label={t("mainNav")} className="me-auto hidden gap-1 md:flex">
          {nav.map(({ to, key, end, also }) => (
            <NavLink
              key={key}
              to={to}
              end={end}
              className={({ isActive }) =>
                `rounded-full px-3.5 py-2 text-sm font-medium transition-colors hover:bg-sunken ${
                  isActive || (also && pathname.startsWith(also)) ? "bg-sunken text-accent" : "text-muted"
                }`
              }
            >
              {t(key)}
            </NavLink>
          ))}
        </nav>
        <LanguageSwitch />
        <IconButton label={t("search")} aria-haspopup="dialog" onClick={() => setSearching(true)}>
          <PiMagnifyingGlass />
        </IconButton>
        <Link to="/settings" aria-label={t("settings")} title={t("settings")} className={iconLink}>
          <PiGearSix />
        </Link>
        {accountsEnabled && (
          <Link to={user ? "/profile" : "/login"} aria-label={t(user ? "account" : "signIn")} title={t(user ? "account" : "signIn")} className={iconLink}>
            {user?.photoURL ? (
              <img src={user.photoURL} alt="" referrerPolicy="no-referrer" className="size-7 rounded-full object-cover" />
            ) : (
              <PiUserCircle className={user ? "text-accent" : ""} />
            )}
          </Link>
        )}
      </div>
      <SearchDialog open={searching} onClose={() => setSearching(false)} />
    </header>
  );
};
export default Header;
