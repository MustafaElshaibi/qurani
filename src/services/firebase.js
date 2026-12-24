// Firebase is large and only accounts need it, so it is loaded on first use.
// Without the VITE_* values the app runs with accounts switched off.
const config = {
  apiKey: import.meta.env.VITE_API_KEY,
  authDomain: import.meta.env.VITE_DOMAIN_NAME,
  projectId: import.meta.env.VITE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_STOREAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_MESSAGEINSENDERID,
  appId: import.meta.env.VITE_APP_ID,
  measurementId: import.meta.env.VITE_MEASURMENT_ID,
};

export const accountsEnabled = Boolean(config.apiKey && config.projectId);

let app;
const getApp = async () => {
  if (!accountsEnabled) throw new Error("accounts-disabled");
  app ??= (await import("firebase/app")).initializeApp(config);
  return app;
};

let authPromise;
export const loadAuth = () =>
  (authPromise ??= (async () => {
    const [a, sdk] = await Promise.all([getApp(), import("firebase/auth")]);
    return { auth: sdk.getAuth(a), sdk };
  })());

let dbPromise;
export const loadDb = () =>
  (dbPromise ??= (async () => {
    const [a, sdk] = await Promise.all([getApp(), import("firebase/firestore")]);
    return { db: sdk.getFirestore(a), sdk };
  })());
