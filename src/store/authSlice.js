import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { accountsEnabled, loadAuth } from "../services/firebase";

const toUser = (u) =>
  u && {
    uid: u.uid,
    email: u.email,
    displayName: u.displayName,
    emailVerified: u.emailVerified,
    photoURL: u.photoURL,
    createdAt: u.metadata?.creationTime ?? null,
  };

// Error codes the sign-in pages have words for; anything else reads as "generic".
const KNOWN = {
  "auth/invalid-credential": "badLogin",
  "auth/user-not-found": "badLogin",
  "auth/wrong-password": "badLogin",
  "auth/invalid-email": "badEmail",
  "auth/email-already-in-use": "emailTaken",
  "auth/weak-password": "weakPassword",
  "auth/too-many-requests": "tooMany",
  "auth/network-request-failed": "offline",
  "auth/popup-blocked": "popupBlocked",
  "auth/account-exists-with-different-credential": "otherProvider",
};
const CANCELLED = ["auth/popup-closed-by-user", "auth/cancelled-popup-request"];

const thunk = (name, run) =>
  createAsyncThunk(`auth/${name}`, async (arg, { rejectWithValue }) => {
    try {
      const { auth, sdk } = await loadAuth();
      return toUser((await run(auth, sdk, arg))?.user) ?? null;
    } catch (e) {
      return rejectWithValue(CANCELLED.includes(e.code) ? null : (KNOWN[e.code] ?? "generic"));
    }
  });

export const loginWithEmail = thunk("login", (auth, sdk, { email, password }) =>
  sdk.signInWithEmailAndPassword(auth, email, password),
);
export const registerWithEmail = thunk("register", (auth, sdk, { email, password }) =>
  sdk.createUserWithEmailAndPassword(auth, email, password),
);
export const loginWithProvider = thunk("provider", (auth, sdk, provider) =>
  sdk.signInWithPopup(auth, provider === "facebook" ? new sdk.FacebookAuthProvider() : new sdk.GoogleAuthProvider()),
);
export const resetPassword = thunk("reset", (auth, sdk, email) => sdk.sendPasswordResetEmail(auth, email));

const attempts = [loginWithEmail, registerWithEmail, loginWithProvider, resetPassword];
const ended = (kind) => (action) => attempts.some((t) => t[kind].match(action));

const slice = createSlice({
  name: "auth",
  // ready: we know whether someone is signed in
  initialState: { user: null, ready: !accountsEnabled, busy: false, error: null },
  reducers: {
    userChanged(state, { payload }) {
      state.user = payload;
      state.ready = true;
    },
    errorCleared(state) {
      state.error = null;
    },
  },
  extraReducers: (b) => {
    b.addMatcher(ended("pending"), (s) => {
      s.busy = true;
      s.error = null;
    })
      .addMatcher(ended("fulfilled"), (s) => {
        s.busy = false;
      })
      .addMatcher(ended("rejected"), (s, { payload }) => {
        s.busy = false;
        s.error = payload ?? null;
      });
  },
});

export const { userChanged, errorCleared } = slice.actions;
export default slice.reducer;

export const watchAuth = async (onChange) => {
  const { auth, sdk } = await loadAuth();
  sdk.onAuthStateChanged(auth, (u) => onChange(toUser(u)));
};
