import { useDispatch, useSelector } from "react-redux";
import { setLanguage } from "../../store/settingsSlice";

// Shows the other language in its own script, so it can be found by someone who can't read this one.
const LanguageSwitch = () => {
  const dispatch = useDispatch();
  const arabic = useSelector((s) => s.settings.lang) === "ar";
  return (
    <button
      type="button"
      lang={arabic ? "en" : "ar"}
      onClick={() => dispatch(setLanguage(arabic ? "eng" : "ar"))}
      className="h-11 rounded-full px-3 text-sm font-medium hover:bg-sunken"
    >
      {arabic ? "English" : "العربية"}
    </button>
  );
};
export default LanguageSwitch;
