import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { PiMoonStars, PiSpeedometer } from "react-icons/pi";
import { useT } from "../../i18n/useT";
import { RATES } from "../../lib/quran";
import { sleepSet } from "../../store/playerSlice";
import { settingsChanged } from "../../store/settingsSlice";
import { IconButton } from "../ui/Button";
import { Dialog } from "../ui/Dialog";

const MINUTES = [15, 30, 45, 60];

const Options = ({ title, options, value, onPick }) => (
  <fieldset>
    <legend className="mb-3 font-display text-lg font-semibold">{title}</legend>
    <div className="flex flex-wrap gap-2">
      {options.map(([id, label]) => (
        <button
          key={id}
          type="button"
          aria-pressed={value === id}
          onClick={() => onPick(id)}
          className={`min-h-11 rounded-full px-4 text-sm font-medium tabular-nums transition-colors ${value === id ? "bg-accent text-on-accent" : "bg-sunken hover:bg-line"}`}
        >
          {label}
        </button>
      ))}
    </div>
  </fieldset>
);

// Minutes until the player stops, kept current while the timer runs.
const useMinutesLeft = (until) => {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (typeof until !== "number") return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 10000);
    return () => clearInterval(timer);
  }, [until]);
  return typeof until === "number" ? Math.max(1, Math.ceil((until - now) / 60000)) : null;
};

const SpeedAndSleep = ({ className = "" }) => {
  const { t, num } = useT();
  const dispatch = useDispatch();
  const rate = useSelector((s) => s.settings.rate);
  const sleep = useSelector((s) => s.player.sleep);
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState(null);
  const left = useMinutesLeft(sleep?.until);

  const setSleep = (id) => {
    setPicked(id);
    dispatch(sleepSet(id === "off" ? null : { until: id === "end" ? "end" : Date.now() + id * 60000 }));
  };

  return (
    <>
      <IconButton label={t("speedAndSleep")} aria-haspopup="dialog" onClick={() => setOpen(true)} className={`${sleep || rate !== 1 ? "text-accent" : "text-muted"} ${className}`}>
        {sleep ? <PiMoonStars /> : <PiSpeedometer />}
      </IconButton>
      <Dialog open={open} onClose={() => setOpen(false)} label={t("speedAndSleep")} className="w-[min(24rem,calc(100vw-2rem))] rounded-2xl p-6 text-start">
        <div className="space-y-6">
          <Options title={t("speed")} value={rate} onPick={(r) => dispatch(settingsChanged({ rate: r }))} options={RATES.map((r) => [r, `${num(r)}×`])} />
          <Options
            title={t("sleepTimer")}
            value={sleep ? (sleep.until === "end" ? "end" : picked) : "off"}
            onPick={setSleep}
            options={[["off", t("off")], ...MINUTES.map((m) => [m, t("minutes", { n: m })]), ["end", t("endOfSurah")]]}
          />
          <p role="status" className="text-sm text-muted empty:hidden">
            {left && t("stopsIn", { n: left })}
          </p>
        </div>
      </Dialog>
    </>
  );
};
export default SpeedAndSleep;
