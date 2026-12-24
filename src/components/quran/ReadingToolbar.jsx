import { useDispatch, useSelector } from "react-redux";
import { PiBookOpen, PiListBullets, PiMinus, PiPlus } from "react-icons/pi";
import { useReading } from "../../hooks/useReading";
import { useT } from "../../i18n/useT";
import { settingsChanged } from "../../store/settingsSlice";
import { IconButton } from "../ui/Button";
import ReadingSelect from "./ReadingSelect";

const SIZE = { min: 24, max: 56, step: 4 };

const ReadingToolbar = () => {
  const { t } = useT();
  const dispatch = useDispatch();
  const verseSize = useSelector((s) => s.settings.verseSize);
  const { layout } = useReading();
  const set = (change) => dispatch(settingsChanged(change));
  const layouts = [
    ["verses", t("layoutVerses"), PiListBullets],
    ["pages", t("layoutPages"), PiBookOpen],
  ];
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line py-3">
      <div role="group" aria-label={t("layout")} className="relative grid grid-cols-2 rounded-full bg-sunken p-1">
        <span
          aria-hidden="true"
          className={`absolute inset-y-1 start-1 w-[calc(50%-0.25rem)] rounded-full bg-surface shadow-sm transition-transform duration-300 ease-out ${
            layout === "pages" ? "translate-x-full rtl:-translate-x-full" : ""
          }`}
        />
        {layouts.map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            aria-pressed={layout === id}
            onClick={() => set({ layout: id })}
            className={`relative flex min-h-10 items-center justify-center gap-2 rounded-full px-4 text-sm font-medium transition-colors max-sm:px-3 ${layout === id ? "text-accent" : "text-muted"}`}
          >
            <Icon className="text-lg" /> {label}
          </button>
        ))}
      </div>
      {layout === "verses" && <ReadingSelect className="order-last h-11 min-w-0 flex-1 basis-full sm:order-none sm:max-w-80 sm:basis-52" />}
      <div role="group" aria-label={t("textSize")} className="ms-auto flex items-center">
        <IconButton label={t("smaller")} disabled={verseSize <= SIZE.min} onClick={() => set({ verseSize: verseSize - SIZE.step })}>
          <PiMinus className="text-base" />
        </IconButton>
        <span className="hidden px-1 text-sm text-muted sm:inline">{t("textSize")}</span>
        <IconButton label={t("larger")} disabled={verseSize >= SIZE.max} onClick={() => set({ verseSize: verseSize + SIZE.step })}>
          <PiPlus className="text-base" />
        </IconButton>
      </div>
    </div>
  );
};
export default ReadingToolbar;
