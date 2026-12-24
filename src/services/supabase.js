// Accounts, saved data and reciter photos live in Supabase. The key here is the publishable one:
// it is meant to be seen, and the database's own rules decide what it can reach.
// Without these two values the site runs with accounts switched off.
const URL_ = import.meta.env.VITE_SUPABASE_URL?.replace(/\/$/, "");
const KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export const accountsEnabled = Boolean(URL_ && KEY);
export const restUrl = accountsEnabled ? `${URL_}/rest/v1` : null;
export const publicHeaders = { apikey: KEY };

export const reciterPhoto = (path) => (path ? `${URL_}/storage/v1/object/public/reciters/${path}` : null);

const STORAGE_KEY = "qurani-session";

// The library is only fetched by people who sign in, or who already are.
export const mayHaveSession = () => {
  try {
    return Boolean(localStorage.getItem(STORAGE_KEY)) || /[#&?](access_token|error_description|code)=/.test(location.hash + location.search);
  } catch {
    return false;
  }
};

let client;
export const loadClient = () => {
  if (!accountsEnabled) return Promise.reject(new Error("accounts-disabled"));
  client ??= import("@supabase/supabase-js")
    .then(({ createClient }) => createClient(URL_, KEY, { auth: { storageKey: STORAGE_KEY } }))
    .catch((e) => {
      client = undefined; // a failed download can be tried again
      throw e;
    });
  return client;
};

// Which ways of signing in the project has switched on, so no button leads to an error page.
let options;
export const loadSignInOptions = () =>
  (options ??= fetch(`${URL_}/auth/v1/settings`, { headers: publicHeaders })
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
    .then((s) => ({ google: Boolean(s.external?.google), signUp: !s.disable_signup }))
    .catch((e) => {
      options = undefined;
      throw e;
    }));
