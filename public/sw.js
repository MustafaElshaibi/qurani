// Makes the app open without a connection, and keeps surahs that were already read available.
const VERSION = "v3";
const SHELL = `shell-${VERSION}`;
const DATA = `data-${VERSION}`;

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(SHELL).then((c) => c.addAll(["/", "/quranLogo.svg", "/quranLogo.png"])));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== SHELL && k !== DATA).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

const put = async (name, request, response) => {
  if (response.ok) await (await caches.open(name)).put(request, response.clone());
  return response;
};

// Pages: the newest version when online, the saved one when not. A picture opened by its address is not a page.
// The privacy pages carry their own text in the file, so they are not kept as the start page.
const TEXT_PAGES = ["/privacy", "/delete-account"];
const page = async (request) => {
  try {
    const response = await fetch(request);
    const isPage = response.headers.get("content-type")?.includes("text/html");
    const isText = TEXT_PAGES.includes(new URL(request.url).pathname.replace(/\/$/, ""));
    return isPage && !isText ? await put(SHELL, "/", response) : response;
  } catch {
    return (await caches.match("/")) ?? Response.error();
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
    if (request.mode === "navigate") event.respondWith(page(request));
    else if (url.pathname.startsWith("/assets/") || url.pathname.startsWith("/quranLogo")) event.respondWith(asset(request));
  } else if (isSite(url)) {
    event.respondWith(newest(request));
  } else if (isPhoto(url)) {
    event.respondWith(asset(request));
  } else if (isData(url)) {
    event.respondWith(data(event));
  }
});
