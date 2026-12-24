import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Button } from "../components/ui/Button";
import { Confirm } from "../components/ui/Dialog";
import ReadingSelect from "../components/quran/ReadingSelect";
import PageHead from "../components/ui/PageHead";
import { useInstall } from "../hooks/useInstall";
import { useReading } from "../hooks/useReading";
import { useSeo } from "../hooks/useSeo";
import { useT } from "../i18n/useT";
import { toast } from "../lib/toast";
import { historyReplaced } from "../store/playerSlice";
import { RATES } from "../lib/quran";
import { settingsChanged } from "../store/settingsSlice";

const Section = ({ title, children }) => (
  <section className="grid gap-x-10 gap-y-4 border-t border-line py-8 md:grid-cols-[14rem_1fr]">
    <h2 className="font-display text-xl font-semibold">{title}</h2>
    <div className="space-y-6">{children}</div>
  </section>
);

const Choice = ({ legend, name, value, options, onChange }) => (
  <fieldset>
    <legend className="mb-2 text-sm text-muted">{legend}</legend>
    <div className="flex flex-wrap gap-2">
      {options.map(([id, label, lang]) => (
        <label
          key={id}
          lang={lang}
          className="flex min-h-11 cursor-pointer items-center rounded-full bg-sunken px-5 text-sm font-medium hover:bg-line has-checked:bg-accent has-checked:text-on-accent has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-leaf"
        >
          <input type="radio" name={name} checked={value === id} onChange={() => onChange(id)} className="sr-only" />
          {label}
        </label>
      ))}
    </div>
  </fieldset>
);

const Switch = ({ label, checked, onChange }) => (
  <label className="flex min-h-11 cursor-pointer items-center justify-between gap-6">
    <span>{label}</span>
    <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
    <span
      aria-hidden="true"
      className="relative h-7 w-12 shrink-0 rounded-full bg-muted transition-colors peer-checked:bg-accent peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-leaf after:absolute after:start-1 after:top-1 after:size-5 after:rounded-full after:bg-surface after:transition-transform peer-checked:after:translate-x-5 rtl:peer-checked:after:-translate-x-5"
    />
  </label>
);

const Settings = () => {
  const { t, num } = useT();
  const dispatch = useDispatch();
  const s = useSelector((state) => state.settings);
  const [confirming, setConfirming] = useState(false);
  const install = useInstall();
  const { layout } = useReading();
  const set = (change) => dispatch(settingsChanged(change));
  useSeo({ title: t("settings"), noindex: true });

  return (
    <div className="shell">
      <div className="mx-auto max-w-3xl">
        <PageHead title={t("settings")} />
        <Section title={t("appearance")}>
          <Choice
            legend={t("language")}
            name="lang"
            value={s.lang}
            onChange={(lang) => set({ lang })}
            options={[
              ["ar", "العربية", "ar"],
              ["eng", "English", "en"],
            ]}
          />
          <Choice
            legend={t("theme")}
            name="theme"
            value={s.theme}
            onChange={(theme) => set({ theme })}
            options={[
              ["system", t("themeSystem")],
              ["light", t("themeLight")],
              ["dark", t("themeDark")],
            ]}
          />
        </Section>
        <Section title={t("reading")}>
          <label className="block">
            <span className="text-sm text-muted">{t("textSize")}</span>
            <input
              type="range"
              min={24}
              max={56}
              step={4}
              value={s.verseSize}
              onChange={(e) => set({ verseSize: Number(e.target.value) })}
              style={{ "--fill": `${((s.verseSize - 24) / 32) * 100}%` }}
              className="slider block w-full"
            />
          </label>
          <Choice
            legend={t("layout")}
            name="layout"
            value={layout}
            onChange={(next) => set({ layout: next })}
            options={[
              ["verses", t("layoutVerses")],
              ["pages", t("layoutPages")],
            ]}
          />
          <div>
            <p className="mb-2 text-sm text-muted">{t("underVerse")}</p>
            <ReadingSelect className="h-12 max-w-sm" />
          </div>
        </Section>
        <Section title={t("listening")}>
          <Choice legend={t("speed")} name="rate" value={s.rate} onChange={(rate) => set({ rate })} options={RATES.map((r) => [r, `${num(r)}×`])} />
          <Switch label={t("autoplay")} checked={s.autoplay} onChange={(autoplay) => set({ autoplay })} />
        </Section>
        {install && (
          <Section title={t("install")}>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="text-muted">{t("installBody")}</p>
              <Button onClick={install}>{t("install")}</Button>
            </div>
          </Section>
        )}
        <Section title={t("yourData")}>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p>{t("clearHistory")}</p>
            <Button look="quiet" onClick={() => setConfirming(true)}>
              {t("clear")}
            </Button>
          </div>
        </Section>
      </div>
      <Confirm
        open={confirming}
        title={`${t("clearHistory")}?`.replace("?", s.lang === "ar" ? "؟" : "?")}
        body={t("clearHistoryBody")}
        action={t("clear")}
        onClose={() => setConfirming(false)}
        onConfirm={() => {
          dispatch(historyReplaced([]));
          set({ lastRead: null });
          toast(t("cleared"));
        }}
      />
    </div>
  );
};
export default Settings;
