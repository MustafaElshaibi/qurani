import { useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { PiCheckBold, PiFire, PiMinus, PiPlus } from "react-icons/pi";
import { Button, IconButton } from "../components/ui/Button";
import { Confirm } from "../components/ui/Dialog";
import { Link } from "../components/ui/Link";
import PageHead from "../components/ui/PageHead";
import { useSuwar } from "../hooks/useQuran";
import { useSeo } from "../hooks/useSeo";
import { useKhatma } from "../hooks/useStudy";
import { useT } from "../i18n/useT";
import { TOTAL_PAGES, mainSurahOnPage } from "../lib/quran";
import { addDays, countVerses, dayOf, streak } from "../lib/study";
import { khatmaEnded, khatmaMoved, khatmaStarted, surahReviewed } from "../store/studySlice";

const LENGTHS = [7, 15, 30, 60, 90, 180, 365];
const DAYS_SHOWN = 28;

const useDate = () => {
  const { lang } = useT();
  return (day, options = { day: "numeric", month: "long" }) =>
    new Intl.DateTimeFormat(lang === "ar" ? "ar-u-ca-gregory-nu-arab" : "en", options).format(new Date(`${day}T12:00:00`));
};

const Section = ({ title, aside, children }) => (
  <section className="border-t border-line py-8">
    <div className="mb-5 flex flex-wrap items-baseline justify-between gap-3">
      <h2 className="font-display text-2xl font-semibold">{title}</h2>
      {aside && <p className="text-sm text-muted">{aside}</p>}
    </div>
    {children}
  </section>
);

const Start = () => {
  const { t } = useT();
  const dispatch = useDispatch();
  const date = useDate();
  const [days, setDays] = useState(30);
  return (
    <div>
      <p className="max-w-[60ch] text-muted">{t("khatmaIntro")}</p>
      <div role="group" aria-label={t("khatmaLength")} className="mt-5 flex flex-wrap gap-2">
        {LENGTHS.map((n) => (
          <button
            key={n}
            type="button"
            aria-pressed={days === n}
            onClick={() => setDays(n)}
            className={`min-h-11 rounded-full px-5 text-sm font-medium transition-colors ${days === n ? "bg-accent text-on-accent" : "bg-sunken hover:bg-line"}`}
          >
            {t("dayCount", { n })}
          </button>
        ))}
      </div>
      <p className="mt-5">{t("khatmaPreview", { n: Math.ceil(TOTAL_PAGES / days), date: date(addDays(dayOf(), days - 1)) })}</p>
      <Button className="mt-5 h-12" onClick={() => dispatch(khatmaStarted({ days }))}>
        {t("startKhatma")}
      </Button>
    </div>
  );
};

const Khatma = ({ plan, suwar }) => {
  const { t, num } = useT();
  const dispatch = useDispatch();
  const date = useDate();
  const [ending, setEnding] = useState(false);
  const move = (page) => dispatch(khatmaMoved(Math.min(TOTAL_PAGES, Math.max(0, page))));
  const next = suwar.length ? mainSurahOnPage(suwar, plan.from) : null;
  const percent = Math.round((plan.page / TOTAL_PAGES) * 100);
  return (
    <div>
      <div className="rounded-3xl bg-lapis p-6 text-white sm:p-8">
        <p className="text-sky">{t(plan.finished ? "khatmaDone" : plan.done ? "todayDone" : "today")}</p>
        <p className="mt-1 font-display text-3xl font-semibold sm:text-4xl">
          {plan.finished ? t("khatmaPraise") : plan.done ? t("tomorrowFrom", { n: plan.from }) : t("todayPages", { a: plan.from, b: plan.until })}
        </p>
        <div
          role="progressbar"
          aria-label={t("khatma")}
          aria-valuemin={0}
          aria-valuemax={TOTAL_PAGES}
          aria-valuenow={plan.page}
          className="mt-6 h-3 overflow-hidden rounded-full bg-white/15"
        >
          <div className="h-full rounded-full bg-leaf transition-[width] duration-700" style={{ width: `${(plan.page / TOTAL_PAGES) * 100}%` }} />
        </div>
        <p className="mt-3 flex flex-wrap justify-between gap-x-6 gap-y-1 text-sm text-sky">
          <span>{t("pagesRead", { n: plan.page, all: TOTAL_PAGES, p: percent })}</span>
          {!plan.finished && <span>{plan.late ? t("khatmaLate", { date: date(plan.last) }) : t("khatmaEnds", { date: date(plan.last), n: plan.daysLeft })}</span>}
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          {plan.finished ? (
            <Button look="leaf" onClick={() => dispatch(khatmaStarted({ days: plan.days }))}>
              {t("startAgain")}
            </Button>
          ) : (
            <>
              {next && (
                <Button look="leaf" to={`/surah/${next.id}?p=${plan.from}`}>
                  {t("readFrom", { name: next.name })}
                </Button>
              )}
              {!plan.done && (
                <Button look="onLapis" onClick={() => move(plan.until)}>
                  <PiCheckBold /> {t("readToday")}
                </Button>
              )}
            </>
          )}
        </div>
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
        <div role="group" aria-label={t("lastPage")} className="flex items-center gap-1">
          <span className="pe-2 text-sm text-muted">{t("lastPage")}</span>
          <IconButton label={t("pageBack")} disabled={plan.page <= 0} onClick={() => move(plan.page - 1)}>
            <PiMinus className="text-base" />
          </IconButton>
          <output className="min-w-10 text-center font-medium tabular-nums">{num(plan.page)}</output>
          <IconButton label={t("pageOn")} disabled={plan.finished} onClick={() => move(plan.page + 1)}>
            <PiPlus className="text-base" />
          </IconButton>
        </div>
        <button type="button" onClick={() => setEnding(true)} className="min-h-11 text-sm font-medium text-accent hover:underline">
          {t("endKhatma")}
        </button>
      </div>
      <Confirm open={ending} title={t("endKhatmaAsk")} body={t("endKhatmaBody")} action={t("endKhatma")} onClose={() => setEnding(false)} onConfirm={() => dispatch(khatmaEnded())} />
    </div>
  );
};

// The last four weeks, one square a day, darker where more was read.
const Days = ({ days }) => {
  const { t, num } = useT();
  const date = useDate();
  const today = dayOf();
  const run = streak(days, today);
  const shown = Array.from({ length: DAYS_SHOWN }, (_, i) => addDays(today, i - DAYS_SHOWN + 1));
  const most = Math.max(1, ...shown.map((d) => days[d] ?? 0));
  return (
    <div>
      <p className="mb-4 flex items-center gap-2 font-medium">
        <PiFire className={`text-xl ${run ? "text-danger" : "text-muted"}`} /> {t(run ? "streak" : "noStreak", { n: run })}
      </p>
      <ul className="grid max-w-md grid-cols-7 gap-2">
        {shown.map((d) => {
          const read = days[d] ?? 0;
          return (
            <li
              key={d}
              title={`${date(d)}: ${t("pageCount", { n: read })}`}
              className={`relative grid aspect-square place-items-center overflow-hidden rounded-lg bg-sunken text-xs ${d === today ? "outline-2 outline-accent" : ""}`}
            >
              <span aria-hidden="true" className="absolute inset-0 bg-gold" style={{ opacity: read ? 0.2 + 0.5 * (read / most) : 0 }} />
              <span className="relative">
                {num(Number(d.slice(8)))}
                <span className="sr-only">{`${t("comma")}${t("pageCount", { n: read })}`}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
};

const Memorized = ({ memorized, suwar }) => {
  const { t } = useT();
  const dispatch = useDispatch();
  const date = useDate();
  const today = dayOf();
  const rows = useMemo(
    () =>
      Object.entries(memorized)
        .map(([id, m]) => ({ ...m, surah: suwar.find((s) => s.id === Number(id)), count: countVerses(m.verses) }))
        .filter((r) => r.surah)
        .sort((a, b) => (a.due_on < b.due_on ? -1 : a.due_on > b.due_on ? 1 : a.surah.id - b.surah.id)),
    [memorized, suwar],
  );
  if (!rows.length)
    return (
      <div>
        <p className="max-w-[60ch] text-muted">{t("memorizeIntro")}</p>
        <Button to="/surah/112?tab=memorize" className="mt-5">
          {t("memorizeStart")}
        </Button>
      </div>
    );
  return (
    <ul>
      {rows.map(({ surah, count, due_on }) => {
        const due = due_on <= today;
        return (
          <li key={surah.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-line py-4 last:border-0">
            <Link to={`/surah/${surah.id}?tab=memorize`} className="min-w-0 rounded-lg hover:text-accent">
              <span className="block font-medium">{surah.name}</span>
              <span className="block text-sm text-muted">
                {t("verseCount", { n: count })}
                {t("comma")}
                {due ? t("reviewNow") : t("reviewOn", { date: date(due_on) })}
              </span>
            </Link>
            {due && (
              <span className="flex gap-2">
                <Button look="quiet" onClick={() => dispatch(surahReviewed({ surah: surah.id, remembered: false }))}>
                  {t("needsWork")}
                </Button>
                <Button onClick={() => dispatch(surahReviewed({ surah: surah.id, remembered: true }))}>
                  <PiCheckBold /> {t("remembered")}
                </Button>
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
};

const Plan = () => {
  const { t } = useT();
  const { suwar } = useSuwar();
  const { memorized, days } = useSelector((s) => s.study);
  const plan = useKhatma();
  const known = Object.values(memorized).reduce((n, m) => n + countVerses(m.verses), 0);
  useSeo({ title: t("plan"), noindex: true });
  return (
    <div className="shell">
      <div className="mx-auto max-w-4xl">
        <PageHead title={t("plan")} intro={t("planIntro")} />
        <Section title={t("khatma")} aside={plan?.completed ? t("khatmaCount", { n: plan.completed }) : null}>
          {plan ? <Khatma plan={plan} suwar={suwar} /> : <Start />}
        </Section>
        {(plan || Object.keys(days).length > 0) && (
          <Section title={t("readingDays")}>
            <Days days={days} />
          </Section>
        )}
        <Section title={t("knownByHeart")} aside={known ? t("verseCount", { n: known }) : null}>
          <Memorized memorized={memorized} suwar={suwar} />
        </Section>
      </div>
    </div>
  );
};
export default Plan;
