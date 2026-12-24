import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { PiEye, PiEyeSlash, PiImage, PiStar, PiStarFill } from "react-icons/pi";
import Avatar from "../components/ui/Avatar";
import { Button, IconButton } from "../components/ui/Button";
import { Dialog } from "../components/ui/Dialog";
import FilterInput from "../components/ui/FilterInput";
import { LoadError, Message, SkeletonRows } from "../components/ui/Message";
import PageHead from "../components/ui/PageHead";
import { useReciterProfiles, useReciters } from "../hooks/useQuran";
import { useSeo } from "../hooks/useSeo";
import { useT } from "../i18n/useT";
import { shrinkImage } from "../lib/image";
import { matches } from "../lib/quran";
import { toast } from "../lib/toast";
import { siteApi } from "../services/api";
import { loadClient } from "../services/supabase";
import { canEdit, isAdmin } from "../store/authSlice";
import { AccountLoading } from "./Account";

const input = "mt-1.5 h-12 w-full rounded-xl border border-line bg-ground px-4 text-base";

const check = ({ data, error }) => {
  if (error) throw error;
  return data;
};

const useRefresh = () => {
  const dispatch = useDispatch();
  return () => dispatch(siteApi.util.invalidateTags(["Reciters"]));
};

const FAILURES = { license: "licenseRefused", "no-file": "noSuchFile" };

// Two ways to add a photo, and both keep its author, licence and source with it.
const PhotoDialog = ({ reciter, profile, onClose }) => {
  const { t } = useT();
  const refresh = useRefresh();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [focus, setFocus] = useState(Number(profile?.photo_focus.split(" ")[1].replace("%", "") ?? 20));

  const run = (job) => async (e) => {
    e?.preventDefault();
    const form = e?.currentTarget;
    setBusy(true);
    setError(null);
    try {
      await job(await loadClient(), form);
      refresh();
      toast(t("saved"));
      onClose();
    } catch (failure) {
      const answer = await failure.context?.json?.().catch(() => null);
      setError(t(FAILURES[answer?.error] ?? "notSaved"));
    }
    setBusy(false);
  };

  const fromCommons = run(async (client, form) => {
    check(await client.functions.invoke("import-photo", { body: { reciter: reciter.id, file: new FormData(form).get("file"), focus: `50% ${focus}%` } }));
  });
  const fromFile = run(async (client, form) => {
    const { file, author, license, source } = Object.fromEntries(new FormData(form));
    const image = await shrinkImage(file, 500);
    const path = `${reciter.id}/${Date.now()}.${image.type === "image/webp" ? "webp" : "jpg"}`;
    const files = client.storage.from("reciters");
    check(await files.upload(path, image, { contentType: image.type, cacheControl: "31536000" }));
    const row = { reciter_id: reciter.id, photo_path: path, photo_author: author || null, photo_license: license, photo_license_url: null, photo_source: source, photo_focus: `50% ${focus}%`, updated_at: new Date().toISOString() };
    check(await client.from("reciter_profiles").upsert(row));
    if (profile?.photo_path) await files.remove([profile.photo_path]);
  });
  const saveFocus = run(async (client) => check(await client.from("reciter_profiles").update({ photo_focus: `50% ${focus}%` }).eq("reciter_id", reciter.id)));
  const remove = run(async (client) => {
    check(await client.from("reciter_profiles").update({ photo_path: null }).eq("reciter_id", reciter.id));
    await client.storage.from("reciters").remove([profile.photo_path]);
  });

  return (
    <Dialog open onClose={onClose} label={reciter.name} className="max-h-[85dvh] w-[min(32rem,calc(100vw-2rem))] overflow-y-auto rounded-2xl p-6">
      <h2 className="font-display text-xl font-semibold">{reciter.name}</h2>
      {profile?.photo && (
        <div className="mt-4 flex items-center gap-5">
          <img src={profile.photo} alt="" style={{ objectPosition: `50% ${focus}%` }} className="size-24 rounded-full object-cover" />
          <div className="min-w-0 flex-1">
            <label className="block">
              <span className="text-sm text-muted">{t("photoFocus")}</span>
              <input type="range" min={0} max={100} step={5} value={focus} onChange={(e) => setFocus(Number(e.target.value))} style={{ "--fill": `${focus}%` }} className="slider block w-full" />
            </label>
            <div className="mt-2 flex gap-2">
              <Button look="quiet" disabled={busy} onClick={() => saveFocus()}>
                {t("save")}
              </Button>
              <Button look="quiet" disabled={busy} onClick={() => remove()}>
                {t("removePhoto")}
              </Button>
            </div>
          </div>
        </div>
      )}
      <p role="alert" className="mt-4 text-sm text-danger empty:hidden">
        {error}
      </p>
      <form onSubmit={fromCommons} className="mt-5 border-t border-line pt-5">
        <label className="block">
          <span className="font-medium">{t("fromCommons")}</span>
          <span className="mt-1 block text-sm text-muted">{t("fromCommonsHint")}</span>
          <input name="file" required dir="ltr" placeholder="Name of the file.jpg" className={input} />
        </label>
        <Button type="submit" disabled={busy} className="mt-3">
          {t("bringIn")}
        </Button>
      </form>
      <form onSubmit={fromFile} className="mt-6 space-y-3 border-t border-line pt-5">
        <p className="font-medium">{t("fromFile")}</p>
        <input name="file" type="file" required accept="image/jpeg,image/png,image/webp" aria-label={t("fromFile")} className="block w-full text-sm file:me-3 file:min-h-11 file:rounded-full file:border-0 file:bg-sunken file:px-5 file:font-semibold" />
        {[
          ["author", "photoAuthor", 200, {}],
          ["license", "photoLicense", 60, { required: true }],
          ["source", "photoSource", 500, { required: true, type: "url", pattern: "https://.*", dir: "ltr" }],
        ].map(([name, label, maxLength, more]) => (
          <label key={name} className="block">
            <span className="text-sm text-muted">{t(label)}</span>
            <input name={name} maxLength={maxLength} {...more} className={input} />
          </label>
        ))}
        <Button type="submit" look="quiet" disabled={busy}>
          {t("upload")}
        </Button>
      </form>
    </Dialog>
  );
};

const ReciterTools = () => {
  const { t } = useT();
  const refresh = useRefresh();
  const { reciters, isLoading, isError, refetch } = useReciters({ withHidden: true });
  const profiles = useReciterProfiles();
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState(null);
  const shown = useMemo(() => reciters.filter((r) => matches(query, r.name, r.id)).sort((a, b) => a.name.localeCompare(b.name)), [reciters, query]);

  const change = async (id, row) => {
    try {
      check(await (await loadClient()).from("reciter_profiles").upsert({ reciter_id: id, ...row, updated_at: new Date().toISOString() }));
      refresh();
    } catch {
      toast(t("notSaved"));
    }
  };
  const nextPlace = Math.max(0, ...Object.values(profiles).map((p) => p.featured ?? 0)) + 1;

  if (isError) return <LoadError onRetry={refetch} />;
  if (isLoading) return <SkeletonRows />;
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4 py-5">
        <FilterInput label={t("filterReciters")} value={query} onChange={setQuery} />
        <p className="text-sm text-muted">{t("photoTotal", { n: Object.values(profiles).filter((p) => p.photo).length, all: reciters.length })}</p>
      </div>
      <ul className="border-t border-line">
        {shown.map((r) => {
          const p = profiles[r.id];
          const featured = (p?.featured ?? null) !== null;
          return (
            <li key={r.id} className={`lazy-row flex items-center gap-3 border-b border-line py-3 ${p?.hidden ? "opacity-60" : ""}`}>
              <Avatar reciter={r} />
              <span className="min-w-0 flex-1 truncate font-medium">{r.name}</span>
              <IconButton label={t("editPhoto", { name: r.name })} onClick={() => setEditing(r)} className="text-muted">
                <PiImage />
              </IconButton>
              <IconButton
                label={t(featured ? "unfeature" : "feature", { name: r.name })}
                aria-pressed={featured}
                onClick={() => change(r.id, { featured: featured ? null : nextPlace })}
                className={featured ? "text-gold" : "text-muted"}
              >
                {featured ? <PiStarFill /> : <PiStar />}
              </IconButton>
              <IconButton label={t(p?.hidden ? "unhide" : "hide", { name: r.name })} aria-pressed={Boolean(p?.hidden)} onClick={() => change(r.id, { hidden: !p?.hidden })} className="text-muted">
                {p?.hidden ? <PiEyeSlash /> : <PiEye />}
              </IconButton>
            </li>
          );
        })}
      </ul>
      {editing && <PhotoDialog reciter={editing} profile={profiles[editing.id]} onClose={() => setEditing(null)} />}
    </>
  );
};

const PEOPLE = 50;

const People = ({ me }) => {
  const { t } = useT();
  const [query, setQuery] = useState("");
  const [people, setPeople] = useState(null);
  const [failed, setFailed] = useState(false);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let gone = false;
    const timer = setTimeout(async () => {
      try {
        const client = await loadClient();
        let request = client.from("profiles").select("id, email, display_name, created_at, user_roles!user_roles_user_id_fkey(role)").order("created_at", { ascending: false }).limit(PEOPLE);
        const q = query.trim().replace(/[\\%_]/g, "\\$&");
        if (q) request = request.ilike("email", `%${q}%`);
        const rows = check(await request);
        if (!gone) setPeople(rows.map((r) => ({ ...r, roles: r.user_roles.map((x) => x.role) })));
        if (!gone) setFailed(false);
      } catch {
        if (!gone) setFailed(true);
      }
    }, 250);
    return () => {
      gone = true;
      clearTimeout(timer);
    };
  }, [query, version]);

  const toggle = async (person, role) => {
    try {
      const table = (await loadClient()).from("user_roles");
      check(await (person.roles.includes(role) ? table.delete().eq("user_id", person.id).eq("role", role) : table.insert({ user_id: person.id, role })));
      setVersion((v) => v + 1);
    } catch {
      toast(t("notSaved"));
    }
  };

  return (
    <>
      <div className="py-5">
        <FilterInput label={t("findPerson")} value={query} onChange={setQuery} />
      </div>
      {failed ? (
        <LoadError onRetry={() => setVersion((v) => v + 1)} />
      ) : !people ? (
        <SkeletonRows count={4} />
      ) : people.length ? (
        <ul className="border-t border-line">
          {people.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-line py-4">
              <span className="min-w-0">
                <span className="block truncate font-medium">{p.display_name || p.email}</span>
                <span dir="ltr" className="block truncate text-sm text-muted">
                  {p.email}
                </span>
              </span>
              <span className="flex gap-2">
                {["editor", "admin"].map((role) => (
                  <Button key={role} look={p.roles.includes(role) ? "primary" : "quiet"} aria-pressed={p.roles.includes(role)} disabled={p.id === me} onClick={() => toggle(p, role)}>
                    {t(role === "admin" ? "administrator" : role)}
                  </Button>
                ))}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <Message>{t("noPerson")}</Message>
      )}
    </>
  );
};

// What is shown here follows the person's roles, and the database checks them again on every change.
const Admin = () => {
  const { t } = useT();
  const { user, ready } = useSelector((s) => s.auth);
  const [tab, setTab] = useState("reciters");
  useSeo({ title: t("admin"), noindex: true });
  if (!ready) return <AccountLoading />;
  if (!canEdit(user)) return <Message title={t("notForYou")} action={<Button to="/">{t("goHome")}</Button>}>{t("notForYouBody")}</Message>;
  const tabs = ["reciters", ...(isAdmin(user) ? ["people"] : [])];
  return (
    <div className="shell">
      <div className="mx-auto max-w-4xl">
        <PageHead title={t("admin")} intro={t("adminIntro")} />
        <div role="group" aria-label={t("admin")} className="flex gap-2 border-b border-line pb-4">
          {tabs.map((id) => (
            <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)} className={`min-h-11 rounded-full px-5 text-sm font-medium ${tab === id ? "bg-accent text-on-accent" : "bg-sunken hover:bg-line"}`}>
              {t(id)}
            </button>
          ))}
        </div>
        {tab === "people" && isAdmin(user) ? <People me={user.id} /> : <ReciterTools />}
      </div>
    </div>
  );
};
export default Admin;
