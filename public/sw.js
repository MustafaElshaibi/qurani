// Makes the app open without a connection, and keeps surahs that were already read available.
const SHELL = "shell-v4";
const PAGES = "pages-v4";
const DATA = "data-v3"; // kept through updates, so that surahs saved earlier stay
const EMPTY = "/app.html"; // the app without a page in it, for addresses that were never opened

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(SHELL).then((c) => c.addAll([EMPTY, "/quranLogo.svg", "/quranLogo.png"])));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => ![SHELL, PAGES, DATA].includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

const put = async (name, request, response) => {
  if (response.ok) await (await caches.open(name)).put(request, response.clone());
  return response;
};

// Pages: the newest version when online. Without a connection, the page as it was last opened, or
// the app itself, which shows whatever it has saved. A picture opened by its address is not a page.
const MOST = 60;
const keep = async (path, response) => {
  const pages = await caches.open(PAGES);
  await pages.delete(path); // so that the page opened longest ago is always first
  await pages.put(path, response);
  const [oldest, ...rest] = await pages.keys();
  if (rest.length >= MOST) await pages.delete(oldest);
};
const page = async (event) => {
  const path = new URL(event.request.url).pathname;
  try {
    const response = await fetch(event.request);
    if (response.ok && !response.redirected && response.headers.get("content-type")?.includes("text/html")) event.waitUntil(keep(path, response.clone()));
    return response;
  } catch {
    return (await caches.match(path)) ?? (await caches.match(EMPTY)) ?? Response.error();
  }
};

// Built files have a new name for every change, so a saved copy is always right.
const asset = async (request) => (await caches.match(request)) ?? put(SHELL, request, await fetch(request));

// Qur'an text, names and reciters: the saved copy at once, refreshed in the background.
const data = async (event) => {
  const saved = await caches.match(event.request);
  const fresh = fetch(event.request).then((r) => put(DATA, event.request, r));
  if (!saved) return fresh;
  event.waitUntil(fresh.catch(() => {}));
  return saved;
};

// Reciter photos and credits, and which translations are hidden: the newest version when online, so an editor sees a change at once.
const newest = async (request) => {
  try {
    return await put(DATA, request, await fetch(request));
  } catch {
    return (await caches.match(request)) ?? Response.error();
  }
};
// Only what anyone may see. Nothing from a person's account is ever kept here.
const SITE_LISTS = ["/rest/v1/reciter_profiles", "/rest/v1/translation_settings"];
const isSite = ({ hostname, pathname }) => hostname.endsWith(".supabase.co") && SITE_LISTS.includes(pathname);
const isPhoto = ({ hostname, pathname }) => hostname.endsWith(".supabase.co") && pathname.startsWith("/storage/v1/object/public/reciters/");

// Searches are left out: each one is different, and they would only pile up.
const isData = ({ hostname, pathname }) =>
  hostname === "api.mp3quran.net" ||
  (hostname === "mp3quran.net" && pathname.startsWith("/api/")) ||
  (hostname === "api.quranpedia.net" && !pathname.endsWith("/search"));

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin === location.origin) {
    if (request.mode === "navigate") event.respondWith(page(event));
    else if (url.pathname.startsWith("/data/")) event.respondWith(data(event));
    else if (url.pathname.startsWith("/assets/") || url.pathname.startsWith("/quranLogo")) event.respondWith(asset(request));
  } else if (isSite(url)) {
    event.respondWith(newest(request));
  } else if (isPhoto(url)) {
    event.respondWith(asset(request));
  } else if (isData(url)) {
    event.respondWith(data(event));
  }
});
