import { memo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { PiBookmarkSimple, PiBookmarkSimpleFill } from "react-icons/pi";
import { useT } from "../../i18n/useT";
import { verseRemoved, verseSaved } from "../../store/studySlice";
import { Button, IconButton } from "../ui/Button";
import { Dialog } from "../ui/Dialog";

// Keeps a verse, with a note if there is something to say about it.
export const VerseDialog = ({ verse, name, open, onClose }) => {
  const { t } = useT();
  const dispatch = useDispatch();
  const saved = useSelector((s) => s.study.notes[verse]);
  const submit = (e) => {
    e.preventDefault();
    dispatch(verseSaved(verse, new FormData(e.currentTarget).get("note")));
    onClose();
  };
  return (
    <Dialog open={open} onClose={onClose} label={name} className="w-[min(28rem,calc(100vw-2rem))] rounded-2xl p-6">
      <form onSubmit={submit}>
        <label className="block">
          <span className="font-display text-xl font-semibold">{name}</span>
          <textarea
            name="note"
            rows={4}
            maxLength={2000}
            dir="auto"
            defaultValue={saved?.note}
            placeholder={t("notePlaceholder")}
            className="mt-4 block w-full resize-y rounded-xl border border-line bg-ground p-4 text-base leading-relaxed placeholder:text-muted"
          />
        </label>
        <div className="mt-5 flex justify-end gap-2">
          {saved && (
            <Button
              look="quiet"
              className="me-auto"
              onClick={() => {
                dispatch(verseRemoved(verse));
                onClose();
              }}
            >
              {t("removeVerse")}
            </Button>
          )}
          <Button look="quiet" onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button type="submit">{t(saved ? "save" : "saveVerse")}</Button>
        </div>
      </form>
    </Dialog>
  );
};

const SaveVerse = ({ verse, name, className = "" }) => {
  const { t } = useT();
  const saved = useSelector((s) => Boolean(s.study.notes[verse]));
  const [open, setOpen] = useState(false);
  return (
    <>
      <IconButton
        label={t(saved ? "verseSaved" : "saveThisVerse", { name })}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className={saved ? "text-gold" : className}
      >
        {saved ? <PiBookmarkSimpleFill className="text-lg" /> : <PiBookmarkSimple className="text-lg" />}
      </IconButton>
      {open && <VerseDialog verse={verse} name={name} open onClose={() => setOpen(false)} />}
    </>
  );
};
export default memo(SaveVerse);
