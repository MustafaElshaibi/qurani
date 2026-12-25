// Google's ad script is large, so it is fetched once the page is at rest or in use, whichever
// comes first. Ad places queue up in window.adsbygoogle until then.
const SCRIPT = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-4287607521320464";
const SIGNS = ["pointerdown", "keydown", "scroll"];

export const startAds = () => {
  let timer = null;
  const go = () => {
    clearTimeout(timer);
    SIGNS.forEach((s) => window.removeEventListener(s, go));
    const script = Object.assign(document.createElement("script"), { src: SCRIPT, async: true, crossOrigin: "anonymous" });
    document.head.append(script);
  };
  SIGNS.forEach((s) => window.addEventListener(s, go, { once: true, passive: true }));
  const wait = () => (timer = setTimeout(go, 4000));
  if (document.readyState === "complete") wait();
  else window.addEventListener("load", wait, { once: true });
};
