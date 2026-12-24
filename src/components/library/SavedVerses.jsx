import { useState } from "react";
import { useSelector } from "react-redux";
import { PiPencilSimple } from "react-icons/pi";
import { useT } from "../../i18n/useT";
import { useGetVersesQuery } from "../../services/api";
import { VerseDialog } from "../quran/SaveVerse";
import { Button, IconButton } from "../ui/Button";
import { Link } from "../ui/Link";
import { Message } from "../ui/Message";

const Saved = ({ verse, note, surah, number }) => {
  const { t } = useT();
  const { data } = useGetVersesQuery(surah.id);
  const [open, setOpen] = useState(false);
  const name = t("atVerse", { name: surah.name, n: number });
  const text = data?.find((v) => v.number === number)?.text;
  return (
    <li className="border-b border-line py-5 last:border-0">
      <div className="flex items-center justify-between gap-3">
        <Link to={`/surah/${surah.id}?v=${number}`} className="min-h-11 content-center font-medium text-accent hover:underline">
          {name}
        </Link>
        <IconButton label={t("editNote", { name })} onClick={() => setOpen(true)} className="text-muted">
          <PiPencilSimple className="text-lg" />
        </IconButton>
      </div>
      {text ? (
        <p lang="ar" dir="rtl" className="quran line-clamp-3" style={{ "--verse-size": "1.75rem" }}>
          {text}
        </p>
      ) : (
        <div className="skeleton my-3 h-12" />
      )}
      {note && (
        <p dir="auto" className="mt-2 max-w-[70ch] leading-relaxed whitespace-pre-line text-muted">
          {note}
        </p>
      )}
      {open && <VerseDialog verse={verse} name={name} open onClose={() => setOpen(false)} />}
    </li>
  );
};

const SavedVerses = ({ suwar }) => {
  const { t } = useT();
  const notes = useSelector((s) => s.study.notes);
  const list = Object.entries(notes)
    .map(([verse, n]) => {
      const [surah, number] = verse.split(":").map(Number);
      return { verse, note: n.note, at: n.at, number, surah: suwar.find((s) => s.id === surah) };
    })
    .filter((x) => x.surah)
    .sort((a, b) => (a.at < b.at ? 1 : -1));
  if (!Object.keys(notes).length) return <Message action={<Button to="/chapters">{t("allSurahs")}</Button>}>{t("emptyVerses")}</Message>;
  return (
    <ul className="max-w-4xl">
      {list.map((x) => (
        <Saved key={x.verse} {...x} />
      ))}
    </ul>
  );
};
export default SavedVerses;
