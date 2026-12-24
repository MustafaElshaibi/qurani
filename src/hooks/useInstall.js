import { useSyncExternalStore } from "react";

// Browsers that can install the site announce it with an event, often before any page mounts.
let prompt = null;
const listeners = new Set();
const set = (value) => {
  prompt = value;
  listeners.forEach((fn) => fn());
};
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  set(e);
});
window.addEventListener("appinstalled", () => set(null));

const install = async () => {
  await prompt?.prompt();
  set(null);
};

export const useInstall = () => {
  const ready = useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => prompt,
  );
  return ready ? install : null;
};
