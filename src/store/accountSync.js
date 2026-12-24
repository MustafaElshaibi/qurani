import { accountsEnabled, loadAuth, loadDb } from "../services/firebase";
import { mergeLibraries } from "../lib/quran";
import { readText, writeJSON, writeText } from "../lib/storage";
import { userChanged, watchAuth } from "./authSlice";
import { librariesReplaced, toSaved } from "./librarySlice";
import { historyCleared, positionsReplaced } from "./playerSlice";

const OWNER = "librariesOwner"; // whose data is on this device
const UNSAVED = "librariesUnsaved"; // "1" while the account is behind this device
const DELAY = 5000;

let store;
let timer = null;
let syncedFor = null; // uid whose account data has been loaded

const snapshot = () => {
  const { libraries, player, settings } = store.getState();
  return { libraries: toSaved(libraries), playbackPositions: player.positions, lang: settings.lang };
};

const saveNow = async () => {
  clearTimeout(timer);
  timer = null;
  const { user } = store.getState().auth;
  if (!user || syncedFor !== user.uid) return;
  const { db, sdk } = await loadDb();
  await sdk.setDoc(
    sdk.doc(db, "users", user.uid),
    {
      ...snapshot(),
      user: {
        uid: user.uid,
        displayName: user.displayName ?? "",
        email: user.email ?? "",
        photoURL: user.photoURL ?? "",
      },
      updatedAt: new Date().toISOString(),
    },
    // Replaces these fields whole, so something removed here is removed there too.
    { mergeFields: ["libraries", "playbackPositions", "lang", "user", "updatedAt"] },
  );
  if (!timer) writeText(UNSAVED, "");
};

const loadAccount = async (uid) => {
  const { db, sdk } = await loadDb();
  const data = (await sdk.getDoc(sdk.doc(db, "users", uid))).data() ?? {};
  const local = snapshot();
  const sameOwner = readText(OWNER) === uid;
  // Up to date and the same person: the account wins, so deletions on another device hold.
  // Otherwise join both sides, so nothing saved before signing in is lost.
  const libraries =
    data.libraries && sameOwner && readText(UNSAVED) !== "1"
      ? data.libraries
      : mergeLibraries(data.libraries ?? {}, local.libraries);
  syncedFor = uid;
  writeText(OWNER, uid);
  store.dispatch(librariesReplaced(libraries));
  store.dispatch(positionsReplaced({ ...data.playbackPositions, ...local.playbackPositions }));
};

export const signOut = async () => {
  try {
    await saveNow();
    const { auth, sdk } = await loadAuth();
    await sdk.signOut(auth);
  } catch {
    return false; // still signed in, nothing removed from the device
  }
  syncedFor = null;
  writeText(OWNER, "");
  writeText(UNSAVED, "");
  store.dispatch(librariesReplaced(null));
  store.dispatch(historyCleared());
  return true;
};

export const connectAccount = (s) => {
  store = s;
  let { libraries, player, settings } = store.getState();
  store.subscribe(() => {
    const now = store.getState();
    const libsChanged = now.libraries !== libraries;
    const changed = libsChanged || now.player.positions !== player.positions || now.settings.lang !== settings.lang;
    ({ libraries, player, settings } = now);
    if (libsChanged) writeJSON("libraries", toSaved(libraries));
    if (!changed || !now.auth.user) return;
    if (libsChanged) writeText(UNSAVED, "1");
    timer ??= setTimeout(() => saveNow().catch(() => {}), DELAY);
  });

  if (!accountsEnabled) return;
  watchAuth((user) => {
    store.dispatch(userChanged(user));
    if (user && syncedFor !== user.uid) loadAccount(user.uid).catch(() => {});
  }).catch(() => store.dispatch(userChanged(null)));
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden" && timer) saveNow().catch(() => {});
  });
};

