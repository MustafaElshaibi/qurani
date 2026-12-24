import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { accountsEnabled, loadClient } from "../services/supabase";

// Error codes the account pages have words for; anything else reads as "generic".
const KNOWN = {
  invalid_credentials: "badLogin",
  email_not_confirmed: "notConfirmed",
  email_exists: "emailTaken",
  user_already_exists: "emailTaken",
  email_address_invalid: "badEmail",
  email_address_not_authorized: "mailOff",
  weak_password: "weakPassword",
  same_password: "samePassword",
  over_request_rate_limit: "tooMany",
  over_email_send_rate_limit: "tooMany",
  otp_expired: "linkExpired",
  signup_disabled: "signUpOff",
  provider_disabled: "generic",
};
const reason = (e) => {
  if (e.name === "AuthRetryableFetchError" || e instanceof TypeError) return "offline";
  if (/not authorized/i.test(e.message ?? "")) return "mailOff";
  return KNOWN[e.code] ?? "generic";
};

const thunk = (name, run) =>
  createAsyncThunk(`auth/${name}`, async (arg, { rejectWithValue }) => {
    try {
      const { data, error } = await run((await loadClient()).auth, arg);
      if (error) throw error;
      return data;
    } catch (e) {
      return rejectWithValue(reason(e));
    }
  });

const here = (path) => location.origin + path;

export const loginWithEmail = thunk("login", (auth, { email, password }) => auth.signInWithPassword({ email, password }));
export const registerWithEmail = thunk("register", async (auth, { name, email, password }) => {
  const { data, error } = await auth.signUp({ email, password, options: { data: { full_name: name }, emailRedirectTo: here("/") } });
  return { data: { signedIn: Boolean(data?.session) }, error };
});
export const loginWithGoogle = thunk("google", (auth) => auth.signInWithOAuth({ provider: "google", options: { redirectTo: here("/") } }));
// The answer is the same whether or not the address has an account.
export const resetPassword = thunk("reset", (auth, email) => auth.resetPasswordForEmail(email, { redirectTo: here("/reset-password") }));
export const choosePassword = thunk("password", async (auth, password) => {
  const { error } = await auth.updateUser({ password });
  return { data: null, error };
});
export const confirmLink = thunk("confirm", async (auth, { token_hash, type }) => {
  const { error } = await auth.verifyOtp({ token_hash, type });
  return { data: null, error };
});

const attempts = [loginWithEmail, registerWithEmail, loginWithGoogle, resetPassword, choosePassword, confirmLink];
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
        s.error = payload ?? "generic";
      });
  },
});

export const { userChanged, errorCleared } = slice.actions;
export default slice.reducer;

// What the interface shows. The database checks roles again on every request.
export const canEdit = (user) => Boolean(user?.roles.length);
export const isAdmin = (user) => Boolean(user?.roles.includes("admin"));
