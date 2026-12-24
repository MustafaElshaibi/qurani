import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Navigate } from "react-router-dom";
import { PiCamera, PiShieldCheck } from "react-icons/pi";
import Avatar from "../components/ui/Avatar";
import { Button } from "../components/ui/Button";
import { Confirm } from "../components/ui/Dialog";
import { Link } from "../components/ui/Link";
import PageHead from "../components/ui/PageHead";
import { useSeo } from "../hooks/useSeo";
import { useT } from "../i18n/useT";
import { shrinkImage } from "../lib/image";
import { countVerses } from "../lib/study";
import { toast } from "../lib/toast";
import { loadClient } from "../services/supabase";
import { deleteAccount, refreshUser, signOut } from "../store/accountSync";
import { canEdit, userChanged } from "../store/authSlice";
import { selectLibraries } from "../store/librarySlice";
import { AccountLoading } from "./Account";

const Profile = () => {
  const { t, lang, num } = useT();
  const dispatch = useDispatch();
  const { user, ready } = useSelector((s) => s.auth);
  const libraries = useSelector(selectLibraries);
  const { notes, memorized } = useSelector((s) => s.study);
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);
  useSeo({ title: t("account"), noindex: true });

  if (!ready) return <AccountLoading />;
  if (!user) return <Navigate to="/login" replace />;

  // Runs one change at a time and says so when it doesn't get through.
  const run = (job, failure) => async (event) => {
    event?.preventDefault();
    const { currentTarget } = event ?? {};
    setBusy(true);
    try {
      if ((await job(currentTarget)) === false) toast(t(failure));
    } catch {
      toast(t(failure));
    }
    setBusy(false);
  };

  const rename = run(async (form) => {
    const name = new FormData(form).get("name").trim();
    if (!name || name === user.displayName) return;
    const { error } = await (await loadClient()).from("profiles").update({ display_name: name }).eq("id", user.id);
    if (error) throw error;
    dispatch(userChanged({ ...user, displayName: name }));
    toast(t("saved"));
  }, "notSaved");

  const changePhoto = run(async (input) => {
    const [file] = input.files;
    input.value = "";
    if (!file) return;
    const client = await loadClient();
    const image = await shrinkImage(file, 320);
    const path = `${user.id}/${Date.now()}.${image.type === "image/webp" ? "webp" : "jpg"}`;
    const files = client.storage.from("avatars");
    const upload = await files.upload(path, image, { contentType: image.type });
    if (upload.error) throw upload.error;
    const { error } = await client.from("profiles").update({ avatar_path: path }).eq("id", user.id);
    if (error) throw error;
    if (user.avatarPath) await files.remove([user.avatarPath]);
    await refreshUser();
    toast(t("saved"));
  }, "photoFailed");

  const joined = new Intl.DateTimeFormat(lang === "ar" ? "ar-u-ca-gregory-nu-arab" : "en", { dateStyle: "long" }).format(new Date(user.createdAt));
  const known = Object.values(memorized).reduce((n, m) => n + countVerses(m.verses), 0);
  const link = "text-accent hover:underline";
  const rows = [
    [t("email"), <span dir="ltr">{user.email}</span>],
    [t("joined"), joined],
    [t("savedCount"), <Link to="/library/favorites" className={link}>{num(libraries[0].items.length)}</Link>],
    [t("libraryCount"), num(libraries.length - 1)],
    [t("savedVerses"), <Link to="/library/verses" className={link}>{num(Object.keys(notes).length)}</Link>],
    [t("knownByHeart"), <Link to="/plan" className={link}>{t("verseCount", { n: known })}</Link>],
  ];

  return (
    <div className="shell">
      <div className="mx-auto max-w-2xl">
        <PageHead title={t("account")}>
          {canEdit(user) && (
            <Button look="quiet" to="/admin">
              <PiShieldCheck /> {t("admin")}
            </Button>
          )}
        </PageHead>
        <div className="flex flex-wrap items-center gap-6 pb-8">
          <label className="group relative cursor-pointer rounded-full has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-leaf">
            <span className="sr-only">{t("changePhoto")}</span>
            <Avatar reciter={{ id: 0, name: user.displayName || user.email || "?" }} src={user.photoURL} className="size-24" />
            <span className="absolute -end-1 -bottom-1 grid size-9 place-items-center rounded-full bg-accent text-on-accent">
              <PiCamera />
            </span>
            <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={changePhoto} className="sr-only" />
          </label>
          <form onSubmit={rename} className="flex min-w-0 flex-1 basis-64 items-end gap-2">
            <label className="min-w-0 flex-1">
              <span className="mb-1.5 block text-sm font-medium">{t("yourName")}</span>
              <input
                name="name"
                dir="auto"
                required
                maxLength={60}
                autoComplete="name"
                defaultValue={user.displayName}
                className="h-12 w-full rounded-xl border border-line bg-surface px-4 text-base"
              />
            </label>
            <Button type="submit" look="quiet" disabled={busy} className="h-12">
              {t("save")}
            </Button>
          </form>
        </div>
        <dl className="border-t border-line">
          {rows.map(([label, value]) => (
            <div key={label} className="flex min-h-14 items-center justify-between gap-6 border-b border-line">
              <dt className="text-muted">{label}</dt>
              <dd className="min-w-0 truncate font-medium">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-8 flex flex-wrap gap-2">
          <Button look="quiet" disabled={busy} onClick={run(signOut, "signOutFailed")}>
            {t("signOut")}
          </Button>
          <Button look="quiet" to="/reset-password">
            {t("changePassword")}
          </Button>
          <Button look="quiet" disabled={busy} onClick={() => setDeleting(true)} className="text-danger! sm:ms-auto">
            {t("deleteAccount")}
          </Button>
        </div>
      </div>
      <Confirm
        open={deleting}
        title={t("deleteAccountAsk")}
        body={t("deleteAccountBody")}
        action={t("deleteAccount")}
        onClose={() => setDeleting(false)}
        onConfirm={run(deleteAccount, "deleteFailed")}
      />
    </div>
  );
};
export default Profile;
