import { useLocation } from "react-router-dom";
import { useT } from "../../i18n/useT";
import { nav } from "./nav";
import { NavLink } from "../ui/Link";

const TabBar = () => {
  const { t } = useT();
  const { pathname } = useLocation();
  return (
    <nav aria-label={t("mainNav")} className="grid grid-cols-5 border-t border-line bg-ground pb-[env(safe-area-inset-bottom)] md:hidden">
      {nav.filter((n) => !n.wide).map(({ to, key, Icon, end, also }) => (
        <NavLink
          key={key}
          to={to}
          end={end}
          className={({ isActive }) =>
            `flex h-15 flex-col items-center justify-center gap-1 text-[0.6875rem] font-medium ${
              isActive || (also && pathname.startsWith(also)) ? "text-accent" : "text-muted"
            }`
          }
        >
          <Icon className="text-[1.375rem]" />
          {t(key)}
        </NavLink>
      ))}
    </nav>
  );
};
export default TabBar;
