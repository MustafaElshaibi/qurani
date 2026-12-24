import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { PiPlayFill, PiPlus } from "react-icons/pi";
import SavedVerses from "../components/library/SavedVerses";
import TrackRow from "../components/library/TrackRow";
import Avatar from "../components/ui/Avatar";
import { Button } from "../components/ui/Button";
import { Confirm, Dialog } from "../components/ui/Dialog";
import { Message } from "../components/ui/Message";
import PageHead from "../components/ui/PageHead";
import { useSeo } from "../hooks/useSeo";
import { useSuwar } from "../hooks/useQuran";
import { useT } from "../i18n/useT";
import { accountsEnabled } from "../services/supabase";
import { libraryCreated, libraryDeleted, libraryRenamed, selectLibraries } from "../store/librarySlice";
import { playTrack } from "../store/playerSlice";
import { NavLink } from "../components/ui/Link";

const NameDialog = ({ open, initial = "", title, action, onSave, onClose }) => {
  const { t } = useT();
  const submit = (e) => {
    e.preventDefault();
    const name = new FormData(e.currentTarget).get("name").trim();
    if (!name) return;
    onSave(name);
    onClose();
  };
  return (
    <Dialog open={open} onClose={onClose} label={title} className="w-[min(26rem,calc(100vw-2rem))] rounded-2xl p-6">
      <form onSubmit={submit}>
        <label className="block">
          <span className="font-display text-xl font-semibold">{title}</span>
          <input
            name="name"
            autoFocus
            required
            maxLength={60}
            defaultValue={initial}
            placeholder={t("libraryName")}
            className="mt-4 h-12 w-full rounded-full border border-line bg-ground px-4 text-base placeholder:text-muted"
          />
        </label>
        <div className="mt-6 flex justify-end gap-2">
          <Button look="quiet" onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button type="submit">{action}</Button>
        </div>
      </form>
    </Dialog>
  );
};

// Beside the libraries people make: what was played lately, and the verses they kept.
const EXTRA = ["recent", "verses"];

const Library = () => {
  const { libraryId } = useParams();
  const { t } = useT();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const libraries = useSelector(selectLibraries);
  const user = useSelector((s) => s.auth.user);
  const { suwar } = useSuwar();
  const [dialog, setDialog] = useState(null); // "new" | "rename" | "delete"
  const history = useSelector((s) => s.player.history);
  const extra = EXTRA.find((id) => id === libraryId);
  const library = extra ? { id: extra, type: "extra", items: extra === "recent" ? history.map((h) => h.track) : [] } : libraries.find((l) => l.id === libraryId);
  useSeo({ title: t("library"), noindex: true });

  if (!libraryId) return <Navigate to="/library/favorites" replace />;
  if (!library) return <Message title={t("noSuchLibrary")} action={<Button to="/library/favorites">{t("library")}</Button>} />;

  const nameOf = (l) => (l.type === "system" ? t("favorites") : l.type === "extra" ? t(l.id === "recent" ? "recent" : "savedVerses") : l.name);
  const [favorites, ...made] = libraries;
  const tabs = [favorites, ...EXTRA.map((id) => ({ id, type: "extra" })), ...made];
  const surahName = (track) => suwar.find((s) => String(s.id) === String(track.surahId))?.name ?? track.name;
  const { items } = library;

  return (
    <div className="shell">
      <PageHead title={t("library")} intro={accountsEnabled && !user ? t("savedHere") : t("libraryIntro")}>
        <Button look="quiet" onClick={() => setDialog("new")}>
          <PiPlus /> {t("newLibrary")}
        </Button>
      </PageHead>
      <nav aria-label={t("library")} className="flex gap-2 overflow-x-auto pb-4">
        {tabs.map((l) => (
          <NavLink
            key={l.id}
            to={`/library/${l.id}`}
            className={({ isActive }) =>
              `flex min-h-11 shrink-0 items-center rounded-full px-5 text-sm font-medium ${isActive ? "bg-accent text-on-accent" : "bg-sunken hover:bg-line"}`
            }
          >
            {nameOf(l)}
          </NavLink>
        ))}
      </nav>

      <section aria-label={nameOf(library)} className="border-t border-line pt-4">
        {(items.length > 0 || library.type === "user") && (
          <div className="flex flex-wrap gap-2 pb-2">
            {items.length > 0 && !extra && (
              <Button onClick={() => dispatch(playTrack({ track: items[0], queue: items }))}>
                <PiPlayFill /> {t("playAll")}
              </Button>
            )}
            {library.type === "user" && (
              <>
                <Button look="quiet" onClick={() => setDialog("rename")}>
                  {t("rename")}
                </Button>
                <Button look="quiet" onClick={() => setDialog("delete")}>
                  {t("delete")}
                </Button>
              </>
            )}
          </div>
        )}
        {extra === "verses" ? (
          <SavedVerses suwar={suwar} />
        ) : items.length ? (
          <ul className="max-w-4xl">
            {items.map((track) => (
              <TrackRow
                key={track.id}
                track={track}
                queue={items}
                title={surahName(track)}
                subtitle={track.reciter.name}
                lead={<Avatar reciter={track.reciter} />}
              />
            ))}
          </ul>
        ) : (
          <Message action={<Button to="/reciters">{t("browseReciters")}</Button>}>
            {t(extra ? "emptyRecent" : library.type === "system" ? "emptyFavorites" : "emptyLibrary")}
          </Message>
        )}
      </section>

      <NameDialog
        open={dialog === "new"}
        title={t("newLibrary")}
        action={t("create")}
        onClose={() => setDialog(null)}
        onSave={(name) => navigate(`/library/${dispatch(libraryCreated(name)).payload.id}`)}
      />
      <NameDialog
        open={dialog === "rename"}
        title={t("rename")}
        action={t("save")}
        initial={library.name}
        onClose={() => setDialog(null)}
        onSave={(name) => dispatch(libraryRenamed({ id: library.id, name }))}
      />
      <Confirm
        open={dialog === "delete"}
        title={t("deleteLibrary", { name: library.name })}
        body={t("deleteLibraryBody")}
        action={t("delete")}
        onClose={() => setDialog(null)}
        onConfirm={() => {
          navigate("/library/favorites");
          dispatch(libraryDeleted(library.id));
        }}
      />
    </div>
  );
};
export default Library;
