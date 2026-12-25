import { useDispatch, useSelector } from "react-redux";
import { useLocation } from "react-router-dom";
import { inLang } from "../../lib/address";
import { setLanguage } from "../../store/settingsSlice";

// Shows the other language in its own script, so it can be found by someone who can't read this one.
// It is a real link to the same page in that language; a plain press changes over in place.
const LanguageSwitch = () => {
  const dispatch = useDispatch();
  const { pathname, search } = useLocation();
  const arabic = useSelector((s) => s.settings.lang) === "ar";
  const other = arabic ? "eng" : "ar";
  return (
    <a
      href={inLang(pathname, other) + search}
      hrefLang={arabic ? "en" : "ar"}
      lang={arabic ? "en" : "ar"}
      onClick={(event) => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        dispatch(setLanguage(other));
      }}
      className="inline-flex h-11 items-center rounded-full px-3 text-sm font-medium hover:bg-sunken"
    >
      {arabic ? "English" : "العربية"}
    </a>
  );
};
export default LanguageSwitch;
