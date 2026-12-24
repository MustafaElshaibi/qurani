import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { PiBookOpen, PiCheckBold, PiDotsThreeBold, PiDownloadSimple, PiPlus, PiUser } from "react-icons/pi";
import { useT } from "../../i18n/useT";
import { downloadTrack } from "../../lib/download";
import { toast } from "../../lib/toast";
import { libraryCreated, selectLibraries, trackToggled } from "../../store/librarySlice";
import { IconButton, Button } from "../ui/Button";
import { Dialog } from "../ui/Dialog";

const row = "flex min-h-12 w-full items-center gap-3 rounded-lg px-3 text-start hover:bg-sunken";

const TrackMenu = ({ track, className }) => {
  const { t } = useT();
  const dispatch = useDispatch();
  const libraries = useSelector(selectLibraries).filter((l) => l.type === "user");
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  const download = async () => {
    setBusy(true);
    toast(t("downloading"));
    try {
      await downloadTrack(track);
      toast(t("downloaded"));
    } catch {
      toast(t("downloadFailed"));
    }
    setBusy(false);
  };

  const create = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    dispatch(libraryCreated(name, track));
    setName("");
  };

  return (
    <>
      <IconButton label={t("more", { name: track.name })} aria-haspopup="dialog" onClick={() => setOpen(true)} className={className}>
        <PiDotsThreeBold />
      </IconButton>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        label={track.name}
        className="w-[min(24rem,calc(100vw-2rem))] rounded-2xl p-3 max-sm:mb-4"
      >
        <header className="px-3 pt-2 pb-3">
          <p className="font-display text-xl font-semibold">{track.name}</p>
          <p className="text-sm text-muted">{track.reciter.name}</p>
        </header>
        <button type="button" className={row} disabled={busy} onClick={download}>
          <PiDownloadSimple className="text-xl text-teal" /> {t(busy ? "downloading" : "download")}
        </button>
        <Link to={`/surah/${track.surahId}`} className={row} onClick={() => setOpen(false)}>
          <PiBookOpen className="text-xl text-teal" /> {t("openSurah")}
        </Link>
        <Link to={`/reciter/${track.reciter.id}`} className={row} onClick={() => setOpen(false)}>
          <PiUser className="text-xl text-teal" /> {t("openReciter")}
        </Link>
        <p className="mt-2 border-t border-line px-3 pt-4 pb-1 text-sm text-muted">{t("addToLibrary")}</p>
        {libraries.map((lib) => {
          const inside = lib.items.some((i) => i.id === track.id);
          return (
            <button
              key={lib.id}
              type="button"
              role="checkbox"
              aria-checked={inside}
              className={row}
              onClick={() => dispatch(trackToggled({ libraryId: lib.id, track }))}
            >
              <span className={`grid size-5 place-items-center rounded border ${inside ? "border-accent bg-accent text-on-accent" : "border-muted"}`}>
                {inside && <PiCheckBold className="text-xs" />}
              </span>
              {lib.name}
            </button>
          );
        })}
        <form onSubmit={create} className="flex items-center gap-2 p-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-label={t("newLibrary")}
            placeholder={t("newLibrary")}
            className="h-11 min-w-0 flex-1 rounded-full border border-line bg-ground px-4 text-base placeholder:text-muted"
          />
          <Button look="quiet" type="submit" aria-label={t("create")} className="px-3.5!">
            <PiPlus className="text-lg" />
          </Button>
        </form>
      </Dialog>
    </>
  );
};
export default TrackMenu;
