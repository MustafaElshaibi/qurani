import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { PiPauseFill, PiPlayFill } from "react-icons/pi";
import { useRecitation } from "../../hooks/useQuran";
import { built } from "../../lib/built";
import { mainSurahOnPage, surahsOnPage } from "../../lib/quran";
import { useT } from "../../i18n/useT";
import { isActive, playTrack, togglePlay } from "../../store/playerSlice";
import { Button } from "../ui/Button";
import MushafEdge from "./MushafEdge";

const KAHF = 18;
const isFriday = () => (import.meta.env.SSR ? built.friday : new Date().getDay() === 5);

const HomeHero = ({ suwar }) => {
  const { t, isArabic } = useT();
  const dispatch = useDispatch();
  const [page, setPage] = useState(null);
  const [picked, setPicked] = useState(null); // a surah chosen from a page that holds several

  const friday = isFriday();
  const start = suwar.find((s) => s.id === (friday ? KAHF : 1));
  const shownPage = page ?? start.start_page;
  const onPage = surahsOnPage(suwar, shownPage);
  const surah = onPage.find((s) => s.id === picked) ?? mainSurahOnPage(suwar, shownPage);
  const { track } = useRecitation(surah);
  const player = useSelector((s) => s.player);
  const playing = player.current?.surahId === String(surah.id) && isActive(player);

  const listen = () =>
    dispatch(player.current?.surahId === String(surah.id) ? togglePlay() : playTrack({ track, queue: [track] }));

  return (
    <section data-morph-group className="bg-lapis text-white">
      <div className="shell pt-10 pb-8 sm:pt-14">
        <h1 className="max-w-xl font-display text-3xl leading-tight font-semibold text-balance sm:text-4xl">{t("homeTitle")}</h1>
        <div className="mt-8 grid items-end gap-x-10 gap-y-6 md:grid-cols-[1fr_auto]">
          <p
            lang="ar"
            dir="rtl"
            className={`font-display text-[clamp(4rem,15vw,10rem)] leading-[1.25] font-semibold text-leaf ${isArabic ? "" : "md:order-2"} text-start`}
          >
            <span key={surah.id} data-morph="surah-name" className="ink-in inline-block">
              {surah.arabic || surah.name}
            </span>
          </p>
          <div className={isArabic ? "" : "md:order-1"}>
            {!isArabic && <p className="font-display text-3xl font-semibold">{surah.name}</p>}
            <p className="mt-1 text-sky">
              {page === null && friday ? t("friday") : [t("page", { n: shownPage }), t(surah.makkia ? "makki" : "madani")].join(t("comma"))}
            </p>
            <div className="mt-5 flex gap-3">
              <Button look="leaf" to={`/surah/${surah.id}`}>
                {t("read")}
              </Button>
              <Button look="onLapis" onClick={listen} disabled={!track}>
                {playing ? <PiPauseFill /> : <PiPlayFill />} {t(playing ? "pause" : "listen")}
              </Button>
            </div>
          </div>
        </div>

        <div className="mt-10">
          <MushafEdge
            suwar={suwar}
            page={shownPage}
            onChange={(p) => {
              setPage(p);
              setPicked(null);
            }}
          />
        </div>
        <div className="mt-3 flex min-h-11 flex-wrap items-center gap-2 text-sm text-sky">
          {onPage.length > 1 && page !== null ? (
            onPage.map((s) => (
              <button
                key={s.id}
                type="button"
                aria-pressed={s.id === surah.id}
                onClick={() => setPicked(s.id)}
                className={`min-h-11 rounded-full px-4 ${s.id === surah.id ? "bg-white text-lapis" : "border border-sky/40 text-white hover:bg-white/10"}`}
              >
                {s.name}
              </button>
            ))
          ) : (
            <>
              <p className="me-auto">{t("spineHint")}</p>
              {[
                ["makki", "bg-[#3fb4c2]"],
                ["madani", "bg-sky"],
              ].map(([key, colour]) => (
                <span key={key} className="inline-flex items-center gap-2 pe-2">
                  <span className={`h-4 w-1 ${colour}`} aria-hidden="true" /> {t(key)}
                </span>
              ))}
            </>
          )}
        </div>
      </div>
    </section>
  );
};
export default HomeHero;
