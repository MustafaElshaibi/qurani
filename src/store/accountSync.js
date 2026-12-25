import { accountsEnabled, loadClient, mayHaveSession } from "../services/supabase";
import { TABLES, rowsOf, stateOf } from "../lib/rows";
import { changes, merge, same } from "../lib/sync";
import { readJSON, writeJSON } from "../lib/storage";
import { userChanged } from "./authSlice";
import { librariesReplaced, toSaved } from "./librarySlice";
import { historyReplaced } from "./playerSlice";
import { settingsChanged } from "./settingsSlice";
import { studyReplaced } from "./studySlice";

const BASE = "syncBase"; // { userId, rows }: what this device and the account last agreed on
const DELAY = 3000;
const STALE = 2 * 60 * 1000; // coming back after this long looks for changes from other devices
const PAGE = 1000; // the most rows one request returns

let store;
let timer = null;
let loadedAt = 0;
let queue = Promise.resolve();

const userId = () => store.getState().auth.user?.id;
const local = () => rowsOf(store.getState());
const savedBase = (id) => {
  const saved = readJSON(BASE, null);
  return saved?.userId === id ? saved.rows : null;
};
const keep = (id, rows) => writeJSON(BASE, { userId: id, rows });

const check = ({ data, error }) => {
  if (error) throw error;
  return data;
};

const pull = async (client, { table, key, id, fromRemote = (r) => r }) => {
  const rows = {};
  for (let from = 0; ; from += PAGE) {
    let request = client.from(table).select("*").range(from, from + PAGE - 1);
    for (const column of id) request = request.order(column);
    const page = check(await request);
    for (const { user_id: _, ...row } of page) rows[key(row)] = fromRemote(row);
    if (page.length < PAGE) return rows;
  }
};

// The account's own rules allow no rows but the signed-in person's, whatever is asked here.
const send = async (client, uid, work) => {
  for (const { table, push } of work) if (push.length) check(await client.from(table).upsert(push.map((r) => ({ ...r, user_id: uid }))));
  for (const { table, id, drop } of [...work].reverse()) {
    if (!drop.length) continue;
    const [column, second] = id;
    if (!column) check(await client.from(table).delete().eq("user_id", uid));
    else if (!second) check(await client.from(table).delete().in(column, drop.map((r) => r[column])));
    else
      for (const group of new Set(drop.map((r) => r[column])))
        check(await client.from(table).delete().eq(column, group).in(second, drop.filter((r) => r[column] === group).map((r) => r[second])));
  }
};

const show = (rows) => {
  const now = local();
  const next = stateOf(rows);
  const changed = (...tables) => tables.some((t) => !same(rows[t], now[t]));
  if (changed("favorites", "playlists", "playlist_tracks")) store.dispatch(librariesReplaced(next.libraries));
  if (changed("listening")) store.dispatch(historyReplaced(next.history));
  if (changed("verse_notes", "memorization", "khatmas", "reading_days")) store.dispatch(studyReplaced(next.study));
  if (changed("user_settings")) {
    // The language moves only when the account holds another choice, not because of the page that is open.
    const { lang, ...rest } = next.settings;
    store.dispatch(settingsChanged(!lang || lang === store.getState().settings.chosenLang ? rest : { ...rest, lang }));
  }
};

// Reads the account, settles it with this device, shows the result and saves what is new.
const exchange = async () => {
  const uid = userId();
  if (!uid) return;
  const client = await loadClient();
  const remote = Object.fromEntries(await Promise.all(TABLES.map(async (t) => [t.table, await pull(client, t)])));
  if (userId() !== uid) return;
  const base = savedBase(uid) ?? {};
  const mine = local();
  const rows = {};
  const work = TABLES.map((t) => {
    const result = merge({ base: base[t.table], local: mine[t.table], remote: remote[t.table], join: t.join });
    rows[t.table] = result.rows;
    return { ...t, ...result };
  });
  show(rows);
  loadedAt = Date.now();
  await send(client, uid, work);
  keep(uid, rows);
};

// Saves only what changed on this device since the last agreement.
const save = async () => {
  clearTimeout(timer);
  timer = null;
  const uid = userId();
  const base = uid && savedBase(uid);
  if (!base) return;
  const rows = local();
  await send(await loadClient(), uid, TABLES.map((t) => ({ ...t, ...changes(base[t.table], rows[t.table]) })));
  if (userId() === uid) keep(uid, rows);
};

// One at a time, and a failure never blocks the next. What didn't get through stays different
// from the last agreement, so the next exchange sends it.
const enqueue = (job) => {
  const run = queue.then(job);
  queue = run.catch(() => {});
  return run;
};

const clearDevice = () => {
  writeJSON(BASE, null);
  store.dispatch(librariesReplaced(null));
  store.dispatch(historyReplaced([]));
  store.dispatch(studyReplaced(null));
};

export const signOut = async () => {
  try {
    await enqueue(save);
    check({ error: (await (await loadClient()).auth.signOut({ scope: "local" })).error });
  } catch {
    return false; // still signed in, nothing removed from the device
  }
  store.dispatch(userChanged(null));
  clearDevice();
  return true;
};

export const deleteAccount = async () => {
  try {
    const client = await loadClient();
    check(await client.functions.invoke("delete-account", { method: "POST" }));
    await client.auth.signOut({ scope: "local" }).catch(() => {});
  } catch {
    return false;
  }
  store.dispatch(userChanged(null));
  clearDevice();
  return true;
};

const AVATAR_SECONDS = 24 * 60 * 60;

const describe = async (client, user) => {
  const [profile, roles] = await Promise.all([
    client.from("profiles").select("display_name, avatar_path").eq("id", user.id).maybeSingle(),
    client.from("user_roles").select("role").eq("user_id", user.id),
  ]);
  const path = profile.data?.avatar_path;
  const photo = path ? (await client.storage.from("avatars").createSignedUrl(path, AVATAR_SECONDS)).data?.signedUrl : null;
  return {
    id: user.id,
    email: user.email ?? "",
    displayName: profile.data?.display_name ?? "",
    avatarPath: path ?? null,
    photoURL: photo ?? null,
    createdAt: user.created_at,
    roles: (roles.data ?? []).map((r) => r.role),
  };
};

export const refreshUser = async () => {
  const client = await loadClient();
  const { data } = await client.auth.getSession();
  if (data.session) store.dispatch(userChanged(await describe(client, data.session.user)));
};

let watching;
// Starts listening for sign-in and sign-out. Safe to call again.
export const watchAccount = () =>
  (watching ??= loadClient()
    .then((client) => {
      client.auth.onAuthStateChange((event, session) => {
        // The library holds a lock while it calls this, so the work waits until it returns.
        setTimeout(async () => {
          if (!session) {
            if (!store.getState().auth.ready || userId()) store.dispatch(userChanged(null));
            return;
          }
          if (userId() === session.user.id) return;
          // Someone else was here and left without signing out: their data isn't for this account.
          const last = readJSON(BASE, null);
          if (last && last.userId !== session.user.id) clearDevice();
          store.dispatch(userChanged(await describe(client, session.user)));
          enqueue(exchange).catch(() => {});
        });
      });
    })
    .catch((e) => {
      watching = undefined;
      store.dispatch(userChanged(null));
      throw e;
    }));

export const connectAccount = (s) => {
  store = s;
  let { libraries, player, study, settings } = store.getState();
  store.subscribe(() => {
    const now = store.getState();
    const libsChanged = now.libraries !== libraries;
    const changed = libsChanged || now.player.history !== player.history || now.study !== study || now.settings !== settings;
    ({ libraries, player, study, settings } = now);
    if (libsChanged) writeJSON("libraries", toSaved(libraries));
    if (changed && now.auth.user) timer ??= setTimeout(() => enqueue(save).catch(() => {}), DELAY);
  });

  if (!accountsEnabled) return;
  if (mayHaveSession()) watchAccount().catch(() => {});
  else store.dispatch(userChanged(null));

  document.addEventListener("visibilitychange", () => {
    if (!userId()) return;
    if (document.visibilityState === "hidden") {
      if (timer) enqueue(save).catch(() => {});
    } else if (Date.now() - loadedAt > STALE) enqueue(exchange).catch(() => {});
  });
  window.addEventListener("online", () => userId() && enqueue(exchange).catch(() => {}));
};
