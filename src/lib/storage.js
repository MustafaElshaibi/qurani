// localStorage can throw (private mode, full disk), so every read and write goes through here.
export const readJSON = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
};

export const writeJSON = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* The app still works without saved data. */
  }
};

export const readText = (key) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

export const writeText = (key, value) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* as above */
  }
};
